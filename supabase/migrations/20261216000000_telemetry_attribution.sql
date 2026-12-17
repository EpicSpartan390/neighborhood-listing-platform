-- Telemetry audit: privacy-restrained sponsor CTR attribution.
-- Existing coarse impression rows remain valid but are excluded from CTR.

begin;

alter table public.sponsor_impressions
  add column property_id uuid references public.properties(id) on delete set null,
  add column event_id uuid,
  add constraint sponsor_impressions_attribution_pair_check
    check (
      (property_id is null and event_id is null)
      or (property_id is not null and event_id is not null)
    ),
  add constraint sponsor_impressions_event_id_unique unique (event_id);

create index sponsor_impressions_property_window_idx
  on public.sponsor_impressions(property_id, occurred_at)
  where property_id is not null and event_id is not null;

-- New public impressions must be attributable to an approved property and an
-- eligible sponsor. Older unattributed rows remain available for historical
-- impression audits but cannot enter the CTR denominator.
drop policy if exists "sponsor_impressions_public_insert"
on public.sponsor_impressions;

create policy "sponsor_impressions_public_insert_attributed"
on public.sponsor_impressions for insert
to anon, authenticated
with check (
  property_id is not null
  and event_id is not null
  and exists (
    select 1
    from public.properties
    where properties.id = sponsor_impressions.property_id
      and properties.status = 'approved'
  )
  and exists (
    select 1
    from public.sponsors
    where sponsors.id = sponsor_impressions.sponsor_id
      and sponsors.active_status = true
      and sponsors.status = 'APPROVED'
      and sponsors.placement = sponsor_impressions.placement
      and current_date >= sponsors.start_date
      and (sponsors.end_date is null or current_date <= sponsors.end_date)
  )
);

create table public.sponsor_clicks (
  id bigint generated always as identity primary key,
  sponsor_id uuid not null references public.sponsors(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  placement text not null
    check (placement in ('PROPERTY_DETAIL', 'PROPERTY_LIST')),
  impression_event_id uuid not null
    references public.sponsor_impressions(event_id) on delete cascade,
  occurred_at timestamptz not null default timezone('utc'::text, now()),
  unique (impression_event_id)
);

create index sponsor_clicks_window_idx
  on public.sponsor_clicks(sponsor_id, property_id, occurred_at);

alter table public.sponsor_clicks enable row level security;

create policy "sponsor_clicks_admin_select"
on public.sponsor_clicks for select
to authenticated
using (public.is_exam_admin());

grant select on public.sponsor_clicks to authenticated;

-- The client never receives direct INSERT permission. This function verifies
-- the opaque event against the exact impression, property, placement, and
-- currently eligible sponsor before inserting one idempotent click.
create or replace function public.record_sponsor_click(
  p_sponsor_id uuid,
  p_property_id uuid,
  p_placement text,
  p_impression_event_id uuid
)
returns boolean
language sql
volatile
security definer
set search_path = public, pg_temp
as $$
  with eligible as materialized (
    select
      impression.sponsor_id,
      impression.property_id,
      impression.placement,
      impression.event_id
    from public.sponsor_impressions as impression
    join public.sponsors as sponsor
      on sponsor.id = impression.sponsor_id
    join public.properties as property
      on property.id = impression.property_id
    where impression.event_id = p_impression_event_id
      and impression.sponsor_id = p_sponsor_id
      and impression.property_id = p_property_id
      and impression.placement = p_placement
      and property.status = 'approved'
      and sponsor.status = 'APPROVED'
      and sponsor.active_status = true
      and sponsor.placement = p_placement
      and current_date >= sponsor.start_date
      and (sponsor.end_date is null or current_date <= sponsor.end_date)
  ),
  inserted as (
    insert into public.sponsor_clicks(
      sponsor_id,
      property_id,
      placement,
      impression_event_id
    )
    select sponsor_id, property_id, placement, event_id
    from eligible
    on conflict (impression_event_id) do nothing
    returning 1
  )
  select exists(select 1 from eligible);
$$;

revoke all
on function public.record_sponsor_click(uuid, uuid, text, uuid)
from public;

grant execute
on function public.record_sponsor_click(uuid, uuid, text, uuid)
to anon, authenticated;

create or replace function public.get_sponsor_ctr(
  p_start timestamptz,
  p_end timestamptz
)
returns table (
  sponsor_id uuid,
  neighborhood text,
  placement text,
  qualified_impressions bigint,
  attributed_clicks bigint,
  ctr numeric
)
language sql
stable
security invoker
set search_path = public, pg_temp
as $$
  with impression_window as (
    select distinct
      impression.event_id,
      impression.sponsor_id,
      impression.property_id,
      impression.placement
    from public.sponsor_impressions as impression
    where impression.event_id is not null
      and impression.property_id is not null
      and impression.occurred_at >= p_start
      and impression.occurred_at < p_end
      and p_end > p_start
      and p_end <= p_start + interval '31 days'
  ),
  click_window as (
    select distinct
      click.impression_event_id,
      click.sponsor_id,
      click.property_id,
      click.placement
    from public.sponsor_clicks as click
    where click.occurred_at >= p_start
      and click.occurred_at < p_end
      and p_end > p_start
      and p_end <= p_start + interval '31 days'
  )
  select
    impression.sponsor_id,
    property.postal_code as neighborhood,
    impression.placement,
    count(distinct impression.event_id)::bigint as qualified_impressions,
    count(distinct click.impression_event_id)::bigint as attributed_clicks,
    round(
      count(distinct click.impression_event_id)::numeric
      / nullif(count(distinct impression.event_id), 0)::numeric,
      4
    ) as ctr
  from impression_window as impression
  join public.properties as property
    on property.id = impression.property_id
  left join click_window as click
    on click.impression_event_id = impression.event_id
    and click.sponsor_id = impression.sponsor_id
    and click.property_id = impression.property_id
    and click.placement = impression.placement
  where property.status = 'approved'
    and property.postal_code is not null
  group by
    impression.sponsor_id,
    property.postal_code,
    impression.placement
  order by property.postal_code, impression.sponsor_id, impression.placement;
$$;

revoke all
on function public.get_sponsor_ctr(timestamptz, timestamptz)
from public;

grant execute
on function public.get_sponsor_ctr(timestamptz, timestamptz)
to authenticated;

commit;
