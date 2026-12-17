# Template: types

Path: `backend/src/features/<feature>/<feature>.types.ts`

Keep module types explicit and shared between controller/service/model/tests. Use unions or Prisma enums; no `any`. Request/response shapes must align with `skills/api-spec-writer/API.md`; database fields must align with `skills/backend-writer/DATABASE.md`.

```ts
export type TruckStatus = 'AVAILABLE' | 'IN_TRANSIT' | 'OUT_OF_SERVICE' | 'MAINTENANCE'

export interface TemperatureZoneInput {
  minTemp: number
  maxTemp: number
}

export interface CreateTruckInput {
  truckNumber: string
  totalCapacity: number
  status?: TruckStatus
  origin?: string
  destination?: string
  latitude?: number
  longitude?: number
  temperatureZones: TemperatureZoneInput[]
}

export interface UpdateTruckInput {
  truckNumber?: string
  totalCapacity?: number
  status?: TruckStatus
  origin?: string
  destination?: string
  latitude?: number
  longitude?: number
  temperatureZones?: TemperatureZoneInput[]
}

export interface TruckListFilters {
  status?: TruckStatus
  search?: string
  page: number
  limit: number
}
```

## Rules

- Types for input are derived from Zod schemas or match them exactly; don't duplicate incompatible shapes.
- API response DTOs use contract field names (e.g., `allocatedPallets`, `availablePallets`, `rescuePlanId`) and documented enums.
- Status unions stay aligned with Prisma enums and `skills/prd-writer/PRD.md` — `8. Data Requirements` (State models).
- Keep feature-specific types here; only truly shared API types belong in shared modules.
- Do not import React/frontend types into backend; no `any`; prefer `unknown` + validation at boundaries.
- Type Decimal conversions explicitly if mapping Prisma Decimal to number for JSON responses.
- Update tests/types together when contract changes; `skills/api-spec-writer/API.md` remains source of truth.
