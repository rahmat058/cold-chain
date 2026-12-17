# Template: model

Path: `backend/src/features/<feature>/<feature>.model.ts`

Models are the Prisma data-access boundary. Keep reusable queries here and avoid over-abstraction. Business invariants stay in services.

```ts
import { prisma } from "../../bootstrap/database.js";
import type { CreateInput, ListFilters, UpdateInput } from "./<feature>.types.js";

export const findById = (id: string) =>
  prisma.<model>.findUnique({
    where: { id },
    include: { temperatureZones: true },
  });

export const listRecords = (filters: ListFilters) =>
  prisma.<model>.findMany({
    where: {
      ...(filters.status ? { status: filters.status } : {}),
    },
    skip: (filters.page - 1) * filters.limit,
    take: filters.limit,
    orderBy: { createdAt: "asc" },
  });

export const countRecords = (filters: ListFilters) =>
  prisma.<model>.count({ where: filters.status ? { status: filters.status } : {} });
```

## Rules

- Use `prisma` from `bootstrap/database.ts`; no global raw SQL unless explicit lock query (`SELECT ... FOR UPDATE`) required by transaction rules.
- Include `temperatureZones` and active `allocations` where truck capacity is computed; always filter active allocation states (for example `status: "ACTIVE"`), never read stale availableCapacity.
- All writes that affect capacity/allocation/rescue state run inside one service transaction; pass transaction client `tx` into model helpers for that transaction; lock truck IDs in sorted order.
- Parameterize everything (Prisma queries); never interpolate user input into SQL.
- Keep pagination/deterministic sort in model; business eligibility/deterministic split/scoring stays in service/planner.
- Include `AuditLog` writes via model/service inside same transaction where required.
- No `any`; map Prisma result to typed DTO at service boundary if Decimal conversion is needed (convert to validated number safely).
- Add indexes per `skills/backend-writer/DATABASE.md` — `7. Indexing and Performance`; verify migrations when schema changes.
