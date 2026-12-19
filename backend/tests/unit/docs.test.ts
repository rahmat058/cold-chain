import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { buildApp } from '../../src/app.js'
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

describe('Swagger API documentation', () => {
  it('serves the OpenAPI JSON document', async () => {
    const res = await request(buildApp()).get('/api-docs.json')
    expect(res.status).toBe(200)
    expect(res.body.openapi).toBe('3.0.3')
    expect(res.body.info.title).toBe('ColdChain Pro API')
    expect(res.body.paths['/api/bookings'].post).toBeDefined()
    expect(res.body.paths['/api/emergencies/{emergencyId}'].patch).toBeDefined()
    expect(res.body.paths['/api/rescue-plans/{rescuePlanId}/approve'].post).toBeDefined()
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
})
