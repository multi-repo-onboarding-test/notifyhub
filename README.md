# NotifyHub

NotifyHub routes internal product events to email, SMS, and push providers. Events are ingested over HTTP, deduplicated by event key, and delivered through per-channel provider adapters with retry and exponential backoff. A scheduled digest job batches low-priority items into a single daily summary per recipient. Delivery state is tracked in an event store and updated by inbound provider callbacks.

Run `npm run typecheck` to type-check the codebase and `npm test` to run the unit tests.
