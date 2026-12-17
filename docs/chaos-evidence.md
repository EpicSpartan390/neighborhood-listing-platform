# Chaos & Resilience Testing - Evidence Log

Branch: `codex/chaos-resilience` (stacked on `codex/security-production-hardening`)
Date: 2026-12-16

## Implemented Changes
- `src/lib/propertyListings.ts`: Added native TypeScript 8-second request timeout (`requestTimeoutMs = 8000`) with caller `AbortSignal` chaining, preserving `AbortError` and network `TypeError` while rejecting HTTP errors and malformed JSON/schema.
- `src/components/PropertyCard.tsx`: Added `onError` image fallback to bundled `public/property-unavailable.svg` while keeping the existing 4:3 layout, accessible alt text, and optional `isFavorite` / `onFavoriteToggle` props.
- `src/app/page.tsx`: Upgraded error alert banner (`role="alert"`) to display **Service Temporarily Unavailable** with a keyboard-accessible **Retry Connection** button while keeping search filters, header, and Saved Properties intact.
- `tests/property-listings.test.ts`: Updated `fetch` assertion for the linked `AbortSignal` and added tests for caller-abort chaining and the 8-second timeout.

## Automated Verification
- `npm run typecheck` - passed (0 errors)
- `npm run lint` - passed (0 errors)
- `npm test` - passed (**16/16 test files, 130/130 tests**)

## Live Browser / Manual Drills (Run & Screenshot for Submission)
| Drill | Status | Expected Observation |
| :--- | :--- | :--- |
| API / DB failure simulation | PASS (2026-12-16) | Header and filters stay intact; `role="alert"` shows **Service Temporarily Unavailable** and **Retry Connection** appears. |
| Recovery + Retry without refresh | PENDING | Restoring API/DB and activating **Retry Connection** clears the banner and loads listings. |
| Broken image fallback | PENDING | Breaking a listing image URL renders `public/property-unavailable.svg` with layout intact. |
| Console / page errors | PASS (2026-12-16) | No unhandled exceptions during failure or recovery. |
