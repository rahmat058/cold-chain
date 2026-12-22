# Shared security and persistence rules

- Secrets and connection strings live in environment variables only. Keep `.env.example` updated with safe placeholders; never commit a real `.env`.
- Database writes that affect capacity, allocation or rescue state must run inside one PostgreSQL transaction with locks acquired in a stable sorted ID order.
- Capacity is derived from active allocation rows, never stored as a mutable `availableCapacity` source of truth.
- Idempotency must be durable in the database (scoped unique `(scope, key)` + canonical request hash), never an in-memory map. Bookings and emergency/IoT alert creation are both idempotent.
- Redis 7 caches read-only `/api` GET responses only (TTL + shared version invalidation on successful mutations, `X-Cache: HIT/MISS/BYPASS`); never use a local/in-memory cache or a Redis cache for authoritative capacity/idempotency/rescue state, which must be read inside PostgreSQL locking transactions. `/api` responses send `Cache-Control: no-store`; TanStack Query is the UI cache only. Redis outage degrades to cache bypass. No message queue for the synchronous core; known transient PostgreSQL conflicts may use a bounded retry helper, but business errors are never retried.
- Audit entries are append-only through application code and must not contain secrets or unnecessary personal data.
- Do not add authentication to this prototype; it is explicitly out of scope.
- External side effects are not retried unless the operation is safe and idempotent. This prototype has no real dispatch side effect.
