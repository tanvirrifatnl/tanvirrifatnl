# DDF → Neon listing mirror

## Current design

- Listing data is scoped to Newfoundland & Labrador.
- The DDF destination feed is configured with a Province filter selecting only
  Newfoundland & Labrador; the sync also filters property-detail and photo
  queries to that province.
- `LISTINGS_SOURCE=db` serves listing searches from the Neon mirror, including city searches.
- Initial loads use paginated `/Property` details. Incremental updates use
  `/Property/PropertyReplication()` for modification keys, fetch full details
  in bounded `ListingKey in (...)` batches, and separately collect
  `PhotosChangeTimestamp` keys so photo-only updates are retained.
- Property and photo watermarks advance only after all key/detail requests and
  database writes succeed, with a two-minute overlap to avoid boundary misses.
- The daily active-listing reconciliation uses the replication master list and
  removes local keys no longer available to the destination feed.
- The sync runs hourly for property changes, with a daily master-list
  reconciliation.
  Open houses are checked every six hours, queried in batches of mirrored
  listing keys, and only changed database values are written.
- Database listing queries are cached for 30 minutes and the `listings` cache
  tag is invalidated after successful data changes.

## Operational notes

- The first run after deployment performs a full paginated baseline because
  the new `replication_wm` state is not present. `--full` forces the same
  baseline again when needed.
- Do not run the sync with credentials for a different DDF destination: the
  replication feed itself has no province field, so its scope comes from the
  destination's DDF feed configuration.
- Replication and master-list responses above 10,000 keys fail closed; verify
  the destination's Province filter rather than processing a broad feed.
- Set `LISTINGS_SOURCE=db` in the deployment environment to use the local mirror.
- Monitor Neon compute usage in the Neon console; storage estimates do not
  predict the Free plan's compute allowance.

The API probe observations and constraints are recorded in
[`ddf-probe-results.md`](./ddf-probe-results.md).
