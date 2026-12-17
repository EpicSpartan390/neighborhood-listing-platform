# Telemetry Pipeline and Decision-Support Metrics Audit

## Current architecture finding

The application currently stores coarse sponsor impressions containing a
sponsor ID, placement, database timestamp, and page context. The sponsor-click
route safely redirects to an approved stored URL, but it does not store a click
or link that click to an impression or property. The application also has no
property-view session event, voice-call model, telephony webhook model, or
pipeline-latency sample.

At the start of this audit, none of the five requested ratios could be reported
truthfully from the production schema. This branch adds the database and API
capability required to calculate Sponsor CTR from future attributed events.
Production Sponsor CTR remains `unavailable` until the reviewed migration is
applied and the client records qualified impression and click events. The other
four metrics remain unavailable because their required event models do not yet
exist. Missing measurements must be reported as `unavailable`, not as zero.

## Metric contracts

| Metric | Trigger | Numerator / denominator | Grain | Deduplication | Access and retention | Operational decision | Current status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Sponsor CTR by neighborhood | Qualified sponsor impression followed by the safe sponsor-click redirect | Distinct attributed impression event IDs clicked / distinct qualified impression event IDs | Sponsor + placement + property postal-code proxy + UTC reporting window | One client-generated opaque UUID per rendered qualified impression; at most one click per impression UUID | Administrator sees global aggregate; sponsor access would be limited to its own aggregate. Proposed raw retention: 30 days; proposed aggregate retention: 365 days, pending approval | Pause or revise a placement/creative when it receives enough impressions but persistently low CTR | **Proposed:** impressions exist, but click and property attribution do not |
| Successful inquiry / first-call resolution | Inquiry is submitted successfully or a future call session completes with a resolution outcome | Distinct resolved inquiry/call session IDs / distinct completed inquiry/call session IDs | Property or call session + UTC day | One terminal resolution event per opaque inquiry/call session ID | Property owner sees its own aggregate; administrator sees global aggregate. Do not retain phone number, transcript, or message body in analytics | Improve the inquiry flow or routing when completion/resolution falls | **Unavailable:** inquiries exist, but no qualified-start/session attribution or voice model exists |
| Webhook timeout / fallback-transfer rate | Future provider webhook attempt reaches a terminal success, timeout, failure, or fallback-transfer result | Distinct timed-out or fallback event IDs / distinct webhook-attempt event IDs | Provider/service + UTC hour or day | Unique provider event ID enforced idempotently | Authorized operator/administrator only; short raw retention; never store webhook secrets or complete provider payloads | Tune timeouts, fallback routing, and escalation policy | **Unavailable:** no telephony webhook event model exists |
| Property-inquiry conversion | Qualified property-detail view followed by a successful inquiry | Distinct property/session pairs producing an inquiry / distinct qualified property-view session pairs | Property + opaque session + UTC reporting window | One view and one conversion per opaque session/property/window | Property owner sees its own aggregate; administrator sees global aggregate. Rotate opaque keys and minimize raw retention | Improve listing content or inquiry CTA when conversion is low | **Unavailable:** inquiries exist, but property views and session attribution do not |
| Voice-pipeline latency SLA under 1000 ms | Future voice pipeline reaches a terminal response for a stage/session | Distinct complete stage samples below 1000 ms / distinct complete stage samples | Pipeline stage + opaque call/session + UTC hour or day | One terminal latency sample per stage/session | Authorized operator/administrator only; aggregate-first retention; no audio, transcript, or phone number in metric rows | Investigate the slow stage/provider when SLA adherence declines | **Unavailable:** no voice pipeline or latency samples exist |

## Proposed sponsor CTR event contract

The proposed implementation adds only:

- `property_id` and an opaque `event_id` to new sponsor impression rows;
- one `sponsor_clicks` row keyed uniquely to an eligible impression event;
- a maximum 31-day administrator-only aggregate query;
- counts and CTR grouped by sponsor, placement, and property postal code.

The event contract must reject unknown fields and must not accept or derive raw
IP addresses, user-agent strings, account IDs, email addresses, phone numbers,
device identifiers, destination URLs, or sensitive/protected traits.

## Required query behavior

The executable sponsor CTR query must:

1. use an inclusive UTC start and exclusive UTC end;
2. reject reversed windows and windows longer than 31 days;
3. count distinct impression event IDs;
4. count distinct clicked impression event IDs;
5. join clicks to the exact sponsor, property, placement, and impression event;
6. group only approved properties by postal code as the neighborhood proxy;
7. return `null`, never a fabricated zero rate, when a denominator is absent;
8. return aggregate rows only to an authenticated administrator.

## Exact executable Sponsor CTR query

`GET /api/analytics/sponsor-ctr?start=<UTC>&end=<UTC>` validates the two
timestamps, rejects reversed or longer-than-31-day windows, verifies an
authenticated `admin` profile, and invokes the `get_sponsor_ctr` Supabase RPC.
The migration defines that RPC with the following exact SQL query:

```sql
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
```

Deduplication is enforced in three layers: attributed impressions require a
unique non-null `event_id`; the click table permits only one row per
`impression_event_id`; and the reporting query uses `count(distinct ...)` over
both event sets. The `where` clauses exclude unattributed historical rows and
apply an inclusive-start/exclusive-end timestamp window.

## Evidence boundary

This document is a reviewed metric specification and gap analysis. It is not
evidence that the proposed migration has been applied, that live clicks have
been recorded, or that a production CTR has been measured. Those claims remain
pending implementation, tests, authorized migration, and live verification.
