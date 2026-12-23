import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { buildApp } from '../../src/app.js'
import type { BookingDto } from '../../src/features/bookings/bookings.types.js'
import type { RescuePlanSummaryDto } from '../../src/features/emergencies/emergencies.types.js'
import type { RejectRescuePlanV1Dto, RescuePlanDetailDto } from '../../src/features/rescue/rescue.types.js'
import { openApiDocument } from '../../src/docs/openapi.js'

const resolvePointer = (document: unknown, pointer: string): unknown => {
  return pointer
    .replace(/^#\//, '')
    .split('/')
    .reduce<unknown>((current, part) => {
      if (current === null || typeof current !== 'object') return undefined
      return (current as Record<string, unknown>)[part.replace(/~1/g, '/').replace(/~0/g, '~')]
    }, document)
}

const collectValues = (value: unknown, visit: (entry: unknown) => void): void => {
  visit(value)
  if (Array.isArray(value)) {
    for (const item of value) collectValues(item, visit)
  } else if (value !== null && typeof value === 'object') {
    for (const entry of Object.values(value)) collectValues(entry, visit)
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const schemaFor = (name: string): Record<string, unknown> => {
  const schema = resolvePointer(openApiDocument, `#/components/schemas/${name}`)
  if (!isRecord(schema)) throw new Error(`Missing OpenAPI schema: ${name}`)
  return schema
}

const validateFixture = (
  schema: Record<string, unknown>,
  value: unknown,
  path: string,
  options: { requireAllProperties?: boolean; requireEveryPropertyRequired?: boolean } = {},
): string[] => {
  const errors: string[] = []
  const ref = schema.$ref
  if (typeof ref === 'string') {
    const resolved = resolvePointer(openApiDocument, ref)
    if (!isRecord(resolved)) return [`${path}: unresolved $ref ${ref}`]
    return validateFixture(resolved, value, path, options)
  }
  if (value === null) {
    return schema.nullable === true ? [] : [`${path}: expected a non-null value`]
  }
  const allOf = Array.isArray(schema.allOf) ? (schema.allOf as unknown[]) : null
  if (allOf) {
    allOf.forEach((branch, index) => {
      if (isRecord(branch)) {
        errors.push(...validateFixture(branch, value, `${path}<allOf:${index}>`, options))
      } else {
        errors.push(`${path}: invalid allOf branch ${index}`)
      }
    })
  }
  const type = typeof schema.type === 'string' ? schema.type : isRecord(schema.properties) ? 'object' : null
  if (type === 'object') {
    if (!isRecord(value)) {
      errors.push(`${path}: expected an object`)
    } else {
      const properties = isRecord(schema.properties) ? schema.properties : {}
      const required = Array.isArray(schema.required) ? (schema.required as unknown[]) : []
      const requiredKeys = new Set<string>()
      for (const key of required) {
        if (typeof key !== 'string') continue
        requiredKeys.add(key)
        if (!Object.prototype.hasOwnProperty.call(value, key)) {
          errors.push(`${path}.${key}: required property is missing`)
        }
      }
      if (options.requireAllProperties) {
        for (const key of Object.keys(properties)) {
          if (!Object.prototype.hasOwnProperty.call(value, key)) {
            errors.push(`${path}.${key}: schema property is missing from the fixture`)
          }
        }
      }
      if (options.requireEveryPropertyRequired) {
        for (const key of Object.keys(properties)) {
          if (!requiredKeys.has(key)) {
            errors.push(`${path}.${key}: schema property is not listed as required`)
          }
        }
      }
      const additionalProperties = schema.additionalProperties
      for (const [key, entry] of Object.entries(value)) {
        const propertySchema = properties[key]
        if (isRecord(propertySchema)) {
          errors.push(...validateFixture(propertySchema, entry, `${path}.${key}`, options))
        } else if (additionalProperties === true) {
          // Open object: undeclared properties are allowed.
        } else if (isRecord(additionalProperties)) {
          errors.push(...validateFixture(additionalProperties, entry, `${path}.${key}`, options))
        } else if (additionalProperties === false || Object.keys(properties).length > 0) {
          errors.push(`${path}.${key}: unexpected property`)
        }
      }
    }
  } else if (type === 'array') {
    if (!Array.isArray(value)) {
      errors.push(`${path}: expected an array`)
    } else {
      const items = schema.items
      if (isRecord(items)) {
        value.forEach((entry, index) => {
          errors.push(...validateFixture(items, entry, `${path}[${index}]`, options))
        })
      }
    }
  } else if (type === 'string') {
    if (typeof value !== 'string') errors.push(`${path}: expected a string`)
  } else if (type === 'integer') {
    if (typeof value !== 'number' || !Number.isInteger(value)) errors.push(`${path}: expected an integer`)
  } else if (type === 'number') {
    if (typeof value !== 'number' || !Number.isFinite(value)) errors.push(`${path}: expected a number`)
  } else if (type === 'boolean') {
    if (typeof value !== 'boolean') errors.push(`${path}: expected a boolean`)
  }
  const enumValues = Array.isArray(schema.enum) ? (schema.enum as unknown[]) : null
  if (enumValues && !enumValues.includes(value)) {
    errors.push(`${path}: value ${JSON.stringify(value)} is not in the documented enum`)
  }
  return errors
}

const bookingRecordFixture: BookingDto = {
  bookingId: '9a1c7f9e-2b1f-4a9d-8b6c-222222222222',
  shipmentId: '8b1c7f9e-2b1f-4a9d-8b6c-333333333333',
  status: 'CONFIRMED',
  createdAt: '2026-12-17T10:00:00.000Z',
  updatedAt: '2026-12-17T10:00:00.000Z',
  shipment: {
    id: '8b1c7f9e-2b1f-4a9d-8b6c-333333333333',
    reference: 'SHIP-1001',
    palletCount: 6,
    requiredMinTemp: -22,
    requiredMaxTemp: -18,
    origin: 'Dhaka',
    destination: 'Chattogram',
    originHub: null,
    destinationHub: null,
    urgency: 'HIGH',
    status: 'BOOKED',
    deliveryBy: null,
    spoilageDeadline: null,
  },
  allocations: [
    {
      id: '6f8f7d0e-4a1a-4d4c-9d0e-111111111111',
      truckId: '6f8f7d0e-4a1a-4d4c-9d0e-111111111111',
      truckNumber: 'TRUCK-001',
      palletCount: 4,
      status: 'ACTIVE',
    },
    {
      id: '7f8f7d0e-4a1a-4d4c-9d0e-444444444444',
      truckId: '7f8f7d0e-4a1a-4d4c-9d0e-444444444444',
      truckNumber: 'TRUCK-003',
      palletCount: 2,
      status: 'ACTIVE',
    },
  ],
  totalAllocated: 6,
}

const rescuePlanDetailFixture: RescuePlanDetailDto = {
  rescuePlanId: '2b1c7f9e-2b1f-4a9d-8b6c-666666666666',
  disruptionId: '1b1c7f9e-2b1f-4a9d-8b6c-555555555555',
  revision: 1,
  status: 'PENDING_APPROVAL',
  plannerVersion: 'heuristic-v1',
  createdAt: '2026-12-17T10:00:00.000Z',
  updatedAt: '2026-12-17T10:00:00.000Z',
  approvedBy: null,
  decisionReason: null,
  complete: true,
  totalAffectedPallets: 4,
  coveredPallets: 4,
  candidates: [
    {
      truckId: '7f8f7d0e-4a1a-4d4c-9d0e-444444444444',
      truckNumber: 'TRUCK-003',
      eligible: true,
      proposedPallets: 4,
      score: 91.5,
      scoreBreakdown: {
        distance: 95,
        eta: 90,
        capacityFit: 85,
        routeCompatibility: 100,
      },
      reasons: ['Temperature range is compatible with the affected cargo.'],
    },
  ],
  rejectedCandidates: [
    {
      truckId: '8f8f7d0e-4a1a-4d4c-9d0e-777777777777',
      truckNumber: 'TRUCK-004',
      reasons: ['Temperature range is incompatible with the affected cargo.'],
    },
  ],
  limitations: ['ETA scoring uses deterministic straight-line distance at 60 km/h.'],
  affectedShipments: [
    {
      shipmentId: '8b1c7f9e-2b1f-4a9d-8b6c-333333333333',
      shipmentReference: 'SHIP-1001',
      affectedPallets: 4,
      requiredMinTemp: -22,
      requiredMaxTemp: -18,
    },
  ],
  assistant: {
    provider: 'local-heuristic',
    version: 'local-triage-v1',
    summary: 'All 4 pallets can be covered by 1 eligible truck; dispatcher review is required.',
    recommendation: 'READY_FOR_REVIEW',
    riskFlags: ['Emergency severity is CRITICAL; prioritize dispatcher review.'],
    candidateNotes: [
      {
        truckId: '7f8f7d0e-4a1a-4d4c-9d0e-444444444444',
        truckNumber: 'TRUCK-003',
        note: '4 pallets proposed at score 91.5.',
      },
    ],
  },
  allocations: [
    {
      id: '5f8f7d0e-4a1a-4d4c-9d0e-555555555555',
      truckId: '7f8f7d0e-4a1a-4d4c-9d0e-444444444444',
      truckNumber: 'TRUCK-003',
      shipmentId: '8b1c7f9e-2b1f-4a9d-8b6c-333333333333',
      shipmentReference: 'SHIP-1001',
      palletCount: 4,
      status: 'PROPOSED',
      sourceAllocationId: '6f8f7d0e-4a1a-4d4c-9d0e-111111111111',
    },
  ],
}

const rescuePlanSummaryFixture: RescuePlanSummaryDto = {
  rescuePlanId: '2b1c7f9e-2b1f-4a9d-8b6c-666666666666',
  disruptionId: '1b1c7f9e-2b1f-4a9d-8b6c-555555555555',
  status: 'PENDING_APPROVAL',
  revision: 1,
  plannerVersion: 'heuristic-v1',
  complete: true,
  createdAt: '2026-12-17T10:00:00.000Z',
}

const rejectPlanFixture: RejectRescuePlanV1Dto = {
  rescuePlanId: '2b1c7f9e-2b1f-4a9d-8b6c-666666666666',
  disruptionId: '1b1c7f9e-2b1f-4a9d-8b6c-555555555555',
  revision: 2,
  status: 'REJECTED',
  dispatcher: 'dispatcher-2',
  reason: 'Alternative transport arranged.',
  rejectedAt: '2026-12-17T10:05:00.000Z',
}

describe('Swagger API documentation', () => {
  it('serves the OpenAPI JSON document', async () => {
    const res = await request(buildApp()).get('/api-docs.json')
    expect(res.status).toBe(200)
    expect(res.body.openapi).toBe('3.0.3')
    expect(res.body.info.title).toBe('ColdChain Pro API')
    const documentedPaths = Object.keys(res.body.paths as Record<string, unknown>)
    const nonVersionedPaths = documentedPaths.filter((path) => path !== '/health' && path !== '/health/ready')
    expect(nonVersionedPaths.every((path) => path.startsWith('/api/v1/'))).toBe(true)
    expect(res.body.paths['/api/v1/dashboard/overview'].get).toBeDefined()
    expect(res.body.paths['/api/v1/search'].get).toBeDefined()
    expect(res.body.paths['/api/v1/trucks'].get).toBeDefined()
    expect(res.body.paths['/api/v1/trucks'].post).toBeDefined()
    expect(res.body.paths['/api/v1/trucks/{truckId}/slots'].get).toBeDefined()
    expect(res.body.paths['/api/v1/trucks/{truckId}/telemetry'].post).toBeDefined()
    expect(res.body.paths['/api/v1/bookings'].post).toBeDefined()
    expect(res.body.paths['/api/v1/bookings/{bookingId}'].get).toBeDefined()
    expect(res.body.paths['/api/v1/bookings/{bookingId}/cancel'].post).toBeDefined()
    expect(res.body.paths['/api/v1/disruptions'].get).toBeDefined()
    expect(res.body.paths['/api/v1/disruptions'].post).toBeDefined()
    expect(res.body.paths['/api/v1/disruptions/{disruptionId}/rescue-plans/generate'].post).toBeDefined()
    expect(res.body.paths['/api/v1/disruptions/{disruptionId}/rescue-plans'].get).toBeDefined()
    expect(res.body.paths['/api/v1/rescue-plans/{rescuePlanId}/approve'].post).toBeDefined()
    expect(res.body.paths['/api/v1/rescue-plans/{rescuePlanId}/execute'].post).toBeDefined()
    expect(res.body.paths['/api/v1/audit-logs'].get).toBeDefined()
    expect(res.body.paths['/api/v1/simulations/flash-surge'].post).toBeDefined()
    expect(res.body.paths['/api/v1/simulations/retry-storm'].post).toBeDefined()
  })

  it('serves the Swagger UI page', async () => {
    const res = await request(buildApp()).get('/api-docs/')
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toContain('text/html')
    expect(res.text).toContain('ColdChain Pro API Docs')
    expect(res.text).toContain('swagger-ui')
  })

  it('serves the Swagger UI initialization script', async () => {
    const res = await request(buildApp()).get('/api-docs/swagger-ui-init.js')
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toContain('application/javascript')
    expect(res.text).toContain('ColdChain Pro API')
  })

  it('does not expose a stray title from another product', async () => {
    const res = await request(buildApp()).get('/api-docs.json')
    expect(res.body.info.title).not.toContain('Instagram')
  })

  it('has resolvable references and unique operation ids', () => {
    const operationIds = new Set<string>()
    collectValues(openApiDocument, (entry) => {
      if (entry === null || typeof entry !== 'object') return
      const record = entry as Record<string, unknown>
      const ref = record.$ref
      if (typeof ref === 'string') {
        expect(resolvePointer(openApiDocument, ref), `Unresolved $ref ${ref}`).toBeDefined()
      }
      const operationId = record.operationId
      if (typeof operationId === 'string') {
        expect(operationIds.has(operationId), `Duplicate operationId ${operationId}`).toBe(false)
        operationIds.add(operationId)
      }
    })
    expect(operationIds.size).toBeGreaterThan(0)
  })

  it('keeps the documented response schemas aligned with the real DTO fixtures', () => {
    const fixtures: Array<[string, unknown]> = [
      ['BookingRecord', bookingRecordFixture],
      ['V1RescuePlanDetail', rescuePlanDetailFixture],
      ['V1RescuePlanSummary', rescuePlanSummaryFixture],
      ['V1RejectRescuePlanResponse', rejectPlanFixture],
    ]
    for (const [name, fixture] of fixtures) {
      const errors = validateFixture(schemaFor(name), fixture, name, {
        requireAllProperties: true,
        requireEveryPropertyRequired: true,
      })
      expect(errors, `${name} fixture does not match the OpenAPI schema`).toEqual([])
    }
  })
})
