# Shared security and persistence rules

- Secrets and connection strings live in environment variables only. Keep `.env.example` updated with safe placeholders; never commit a real `.env`.
- Database writes that affect capacity, allocation or rescue state must run inside one PostgreSQL transaction with locks acquired in a stable sorted ID order.
- Capacity is derived from active allocation rows, never stored as a mutable `availableCapacity` source of truth.
- Idempotency must be durable in the database (unique key + canonical request hash), never an in-memory map.
- Audit entries are append-only through application code and must not contain secrets or unnecessary personal data.
- Do not add authentication to this prototype; it is explicitly out of scope.
- External side effects are not retried unless the operation is safe and idempotent. This prototype has no real dispatch side effect.
