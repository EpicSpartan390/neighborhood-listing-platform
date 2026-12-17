import { readFile } from "node:fs/promises";

import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const db = new PGlite();

const ownerId = "00000000-0000-4000-8000-000000000201";
const propertyId = "10000000-0000-4000-8000-000000000201";
const sponsorId = "20000000-0000-4000-8000-000000000201";
const firstEventId = "30000000-0000-4000-8000-000000000201";
const secondEventId = "30000000-0000-4000-8000-000000000202";

beforeAll(async () => {
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key, email text unique);
    create function auth.uid()
    returns uuid
    language sql
    stable
    as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
    $$;
    grant usage on schema auth to anon, authenticated, service_role;
  `);

  const migrationNames = [
    "20261029140000_exam_schema_persistence.sql",
    "20261029150000_exam_security_hardening.sql",
    "20261103000000_lab5_owner_delete_unapproved.sql",
    "20261112000000_lab6_sponsor_matching.sql",
    "20261116000000_lab6_adversarial_hardening.sql",
    "20261216000000_telemetry_attribution.sql",
  ];

  for (const migrationName of migrationNames) {
    const migration = await readFile(
      new URL(`../supabase/migrations/${migrationName}`, import.meta.url),
      "utf8",
    );
    await db.exec(migration.replace("create extension if not exists pgcrypto;", ""));
  }

  await db.exec(`
    insert into auth.users(id, email)
    values ('${ownerId}', 'telemetry.owner@example.com');

    insert into public.profiles(id, role)
    values ('${ownerId}', 'property_owner');

    insert into public.properties(
      id, owner_id, address, price, bedrooms, bathrooms,
      square_feet, status, postal_code
    ) values (
      '${propertyId}', '${ownerId}', 'Fictional Telemetry Property',
      450000, 3, 2, 1500, 'approved', '90032'
    );

    insert into public.sponsors(
      id, name, tier, active_status, status, placement,
      start_date, end_date, home_postal_code, radius_miles,
      priority, daily_impression_cap, destination_url, image_alt
    ) values (
      '${sponsorId}', 'Fictional Telemetry Sponsor', 'gold', true,
      'APPROVED', 'PROPERTY_DETAIL', '2026-01-01', '2027-12-31',
      '90032', 5, 10, 100, 'https://example.com/sponsor',
      'Illustration for a fictional telemetry sponsor'
    );

    insert into public.sponsor_impressions(
      sponsor_id, property_id, placement, page_context, event_id, occurred_at
    ) values
      ('${sponsorId}', '${propertyId}', 'PROPERTY_DETAIL',
       'property_detail', '${firstEventId}', '2026-12-10T12:00:00Z'),
      ('${sponsorId}', '${propertyId}', 'PROPERTY_DETAIL',
       'property_detail', '${secondEventId}', '2026-12-10T12:05:00Z');

    -- Historical coarse rows remain valid but cannot enter the CTR denominator.
    insert into public.sponsor_impressions(
      sponsor_id, placement, page_context, occurred_at
    ) values (
      '${sponsorId}', 'PROPERTY_DETAIL', 'property_detail',
      '2026-12-10T12:10:00Z'
    );
  `);
});

afterAll(async () => db.close());

describe("telemetry attribution migration", () => {
  it("enables RLS and withholds direct public click insertion", async () => {
    const result = await db.query<{
      relrowsecurity: boolean;
      anon_can_insert: boolean;
      anon_can_execute: boolean;
    }>(`
      select
        c.relrowsecurity,
        has_table_privilege('anon', 'public.sponsor_clicks', 'INSERT')
          as anon_can_insert,
        has_function_privilege(
          'anon',
          'public.record_sponsor_click(uuid,uuid,text,uuid)',
          'EXECUTE'
        ) as anon_can_execute
      from pg_class as c
      where c.oid = 'public.sponsor_clicks'::regclass;
    `);

    expect(result.rows).toEqual([{
      relrowsecurity: true,
      anon_can_insert: false,
      anon_can_execute: true,
    }]);
  });

  it("records one idempotent click only for the exact eligible impression", async () => {
    const first = await db.query<{ recorded: boolean }>(`
      select public.record_sponsor_click(
        '${sponsorId}', '${propertyId}', 'PROPERTY_DETAIL', '${firstEventId}'
      ) as recorded;
    `);
    const duplicate = await db.query<{ recorded: boolean }>(`
      select public.record_sponsor_click(
        '${sponsorId}', '${propertyId}', 'PROPERTY_DETAIL', '${firstEventId}'
      ) as recorded;
    `);
    const mismatch = await db.query<{ recorded: boolean }>(`
      select public.record_sponsor_click(
        '${sponsorId}', '${propertyId}', 'PROPERTY_LIST', '${secondEventId}'
      ) as recorded;
    `);
    const count = await db.query<{ count: number }>(`
      select count(*)::integer as count from public.sponsor_clicks;
    `);

    expect(first.rows[0].recorded).toBe(true);
    expect(duplicate.rows[0].recorded).toBe(true);
    expect(mismatch.rows[0].recorded).toBe(false);
    expect(count.rows[0].count).toBe(1);
  });

  it("calculates CTR from distinct attributed events and excludes coarse rows", async () => {
    await db.exec(`
      update public.sponsor_clicks
      set occurred_at = '2026-12-10T12:01:00Z';
    `);

    const result = await db.query<{
      sponsor_id: string;
      neighborhood: string;
      placement: string;
      qualified_impressions: number;
      attributed_clicks: number;
      ctr: string;
    }>(`
      select *
      from public.get_sponsor_ctr(
        '2026-12-01T00:00:00Z',
        '2026-12-17T00:00:00Z'
      );
    `);

    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({
      sponsor_id: sponsorId,
      neighborhood: "90032",
      placement: "PROPERTY_DETAIL",
      qualified_impressions: 2,
      attributed_clicks: 1,
    });
    expect(Number(result.rows[0].ctr)).toBe(0.5);
  });
});
