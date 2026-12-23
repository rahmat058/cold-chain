export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'ColdChain Pro API',
    version: '1.0.0',
    description:
      'REST API for the ColdChain Pro cold-chain cargo capacity and emergency re-allocation platform. Prototype scope: no authentication, deterministic local rescue planning, PostgreSQL-backed capacity and durable booking/emergency idempotency, and Redis-backed read response caching with PostgreSQL as the authoritative store.',
  },
  servers: [
    {
      url: '/',
      description: 'Current host',
    },
  ],
  tags: [
    { name: 'Health', description: 'Process health and database readiness.' },
    { name: 'Trucks', description: 'Truck fleet, temperature zones and derived pallet capacity.' },
    { name: 'Bookings', description: 'Atomic split allocation and durable booking idempotency.' },
    { name: 'Emergencies', description: 'Disruption reporting and affected cargo discovery.' },
    { name: 'Disruptions', description: 'PRD v1 disruption facade mapped to emergencies and rescue plans.' },
    { name: 'Telemetry', description: 'Truck telemetry ingestion, breach detection and disruption creation.' },
    { name: 'Rescue', description: 'Deterministic rescue planning and dispatcher decisions.' },
    { name: 'Simulations', description: 'Bounded isolated concurrency scenarios for bookings and idempotency.' },
    { name: 'Audit', description: 'Append-only audit trail.' },
    { name: 'Dashboard', description: 'Database-derived KPI overview.' },
    { name: 'Search', description: 'Cross-entity global search for the operations console.' },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Process health',
        operationId: 'getHealth',
        responses: {
          '200': {
            description: 'Service is running.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: {
                      type: 'object',
                      required: ['status', 'service'],
                      properties: {
                        status: { type: 'string', example: 'ok' },
                        service: { type: 'string', example: 'rajtech-api' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'API-prefixed process health alias',
        operationId: 'getApiHealth',
        responses: {
          '200': {
            description: 'Service is running.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: {
                      type: 'object',
                      required: ['status', 'service'],
                      properties: {
                        status: { type: 'string', example: 'ok' },
                        service: { type: 'string', example: 'rajtech-api' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/health/ready': {
      get: {
        tags: ['Health'],
        summary: 'Database readiness',
        operationId: 'getHealthReady',
        responses: {
          '200': {
            description: 'Database is reachable; Redis cache availability is reported separately.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: {
                      type: 'object',
                      required: ['status', 'database', 'redis'],
                      properties: {
                        status: { type: 'string', example: 'ready' },
                        database: { type: 'string', example: 'up' },
                        redis: { type: 'string', enum: ['up', 'down'], example: 'up' },
                      },
                    },
                  },
                },
              },
            },
          },
          '503': { $ref: '#/components/responses/DatabaseUnavailable' },
        },
      },
    },
    '/api/trucks': {
      get: {
        tags: ['Trucks'],
        summary: 'List trucks with derived capacity',
        operationId: 'listTrucks',
        parameters: [
          { $ref: '#/components/parameters/TruckStatusQuery' },
          { $ref: '#/components/parameters/SearchQuery' },
          { $ref: '#/components/parameters/PageQuery' },
          { $ref: '#/components/parameters/LimitQuery' },
        ],
        responses: {
          '200': {
            description: 'Paginated truck list.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data', 'meta'],
                  properties: {
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/Truck' },
                    },
                    meta: { $ref: '#/components/schemas/PaginationMeta' },
                  },
                },
                example: {
                  data: [
                    {
                      id: '6f8f7d0e-4a1a-4d4c-9d0e-111111111111',
                      truckNumber: 'TRUCK-001',
                      status: 'AVAILABLE',
                      totalCapacity: 10,
                      allocatedPallets: 8,
                      availablePallets: 2,
                      temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
                      origin: 'Dhaka',
                      destination: 'Chattogram',
                      latitude: null,
                      longitude: null,
                    },
                  ],
                  meta: { page: 1, limit: 20, total: 1 },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      post: {
        tags: ['Trucks'],
        summary: 'Create a truck',
        operationId: 'createTruck',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateTruckRequest' },
              example: {
                truckNumber: 'TRUCK-006',
                totalCapacity: 10,
                status: 'AVAILABLE',
                origin: 'Dhaka',
                destination: 'Chattogram',
                latitude: 23.8103,
                longitude: 90.4125,
                temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Truck created.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: { $ref: '#/components/schemas/Truck' },
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '409': { $ref: '#/components/responses/Conflict' },
          '422': { $ref: '#/components/responses/BusinessRule' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/trucks/{truckId}': {
      get: {
        tags: ['Trucks'],
        summary: 'Get truck details with capacity breakdown',
        operationId: 'getTruckById',
        parameters: [{ $ref: '#/components/parameters/TruckIdPath' }],
        responses: {
          '200': {
            description: 'Truck details.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: { $ref: '#/components/schemas/Truck' },
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      patch: {
        tags: ['Trucks'],
        summary: 'Update an existing truck',
        operationId: 'updateTruck',
        parameters: [{ $ref: '#/components/parameters/TruckIdPath' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/UpdateTruckRequest' },
              example: {
                status: 'IN_TRANSIT',
                destination: 'Sylhet',
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Truck updated.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: { $ref: '#/components/schemas/Truck' },
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/Conflict' },
          '422': { $ref: '#/components/responses/BusinessRule' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      delete: {
        tags: ['Trucks'],
        summary: 'Delete a truck with full transactional cascade',
        description:
          'Deletes the truck and its temperature zones, booking allocations, affected bookings and orphaned shipments, emergencies, rescue plans and rescue allocations in one transaction. Audit logs are never deleted.',
        operationId: 'deleteTruck',
        parameters: [{ $ref: '#/components/parameters/TruckIdPath' }],
        responses: {
          '200': {
            description: 'Truck and dependent records deleted.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/DeleteResultEnvelope' },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/bookings': {
      get: {
        tags: ['Bookings'],
        summary: 'List bookings',
        operationId: 'listBookings',
        parameters: [
          { $ref: '#/components/parameters/BookingStatusQuery' },
          { $ref: '#/components/parameters/ShipmentReferenceQuery' },
          { $ref: '#/components/parameters/PageQuery' },
          { $ref: '#/components/parameters/LimitQuery' },
        ],
        responses: {
          '200': {
            description: 'Paginated booking list.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data', 'meta'],
                  properties: {
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/BookingRecord' },
                    },
                    meta: { $ref: '#/components/schemas/PaginationMeta' },
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      post: {
        tags: ['Bookings'],
        summary: 'Create an atomic booking with durable idempotency',
        description:
          'Requires the Idempotency-Key header. Allocation is all-or-nothing across one or more trucks. Same key and canonical payload replays the stored response; same key with a different payload returns 409 IDEMPOTENCY_KEY_REUSED. A booking confirmation email is sent through local MailHog after a newly created CONFIRMED booking commits; delivery is best-effort and never fails or retries the request.',
        operationId: 'createBooking',
        parameters: [{ $ref: '#/components/parameters/IdempotencyKeyHeader' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateBookingRequest' },
              example: {
                shipment: {
                  reference: 'SHIP-1001',
                  palletCount: 6,
                  requiredMinTemp: -22,
                  requiredMaxTemp: -18,
                  origin: 'Dhaka',
                  destination: 'Chattogram',
                  urgency: 'HIGH',
                  deliveryBy: '2026-12-26T12:00:00.000Z',
                },
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Booking confirmed with full allocation.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: { $ref: '#/components/schemas/BookingCreated' },
                  },
                },
                example: {
                  data: {
                    bookingId: '9a1c7f9e-2b1f-4a9d-8b6c-222222222222',
                    shipmentId: '8b1c7f9e-2b1f-4a9d-8b6c-333333333333',
                    status: 'CONFIRMED',
                    allocations: [
                      {
                        truckId: '6f8f7d0e-4a1a-4d4c-9d0e-111111111111',
                        truckNumber: 'TRUCK-001',
                        palletCount: 4,
                      },
                      {
                        truckId: '7f8f7d0e-4a1a-4d4c-9d0e-444444444444',
                        truckNumber: 'TRUCK-003',
                        palletCount: 2,
                      },
                    ],
                    totalAllocated: 6,
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '409': { $ref: '#/components/responses/BookingConflict' },
          '422': { $ref: '#/components/responses/BusinessRule' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/bookings/{bookingId}': {
      get: {
        tags: ['Bookings'],
        summary: 'Get booking details',
        operationId: 'getBookingById',
        parameters: [{ $ref: '#/components/parameters/BookingIdPath' }],
        responses: {
          '200': {
            description: 'Booking details with shipment and allocations.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: { $ref: '#/components/schemas/BookingRecord' },
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      patch: {
        tags: ['Bookings'],
        summary: 'Edit a booking and deterministically reallocate pallets',
        description:
          'Only active bookings (CONFIRMED or DISRUPTED) can be edited. Replaces the shipment fields and reallocates pallets across eligible AVAILABLE trucks inside one locked transaction. On insufficient capacity the transaction rolls back and the original allocations remain.',
        operationId: 'updateBooking',
        parameters: [{ $ref: '#/components/parameters/BookingIdPath' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/UpdateBookingRequest' },
              example: {
                shipment: {
                  reference: 'SHIP-1001',
                  palletCount: 8,
                  requiredMinTemp: -22,
                  requiredMaxTemp: -18,
                  origin: 'Dhaka',
                  destination: 'Chattogram',
                  urgency: 'HIGH',
                  deliveryBy: '2026-12-26T12:00:00.000Z',
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Booking updated and reallocated.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: { $ref: '#/components/schemas/BookingRecord' },
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/BookingConflict' },
          '422': { $ref: '#/components/responses/BusinessRule' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/bookings/{bookingId}/cancel': {
      post: {
        tags: ['Bookings'],
        summary: 'Cancel a booking and release active allocations',
        operationId: 'cancelBooking',
        parameters: [{ $ref: '#/components/parameters/BookingIdPath' }],
        responses: {
          '200': {
            description:
              'Booking cancelled; active allocations released. Repeating cancellation is idempotent or returns a clear already-cancelled result.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: { $ref: '#/components/schemas/BookingRecord' },
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/emergencies': {
      get: {
        tags: ['Emergencies'],
        summary: 'List emergencies',
        operationId: 'listEmergencies',
        parameters: [
          { $ref: '#/components/parameters/EmergencyStatusQuery' },
          { $ref: '#/components/parameters/SeverityQuery' },
          { $ref: '#/components/parameters/EmergencyTypeQuery' },
          { $ref: '#/components/parameters/PageQuery' },
          { $ref: '#/components/parameters/LimitQuery' },
        ],
        responses: {
          '200': {
            description: 'Paginated emergency list.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data', 'meta'],
                  properties: {
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/EmergencySummary' },
                    },
                    meta: { $ref: '#/components/schemas/PaginationMeta' },
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      post: {
        tags: ['Emergencies'],
        summary: 'Create an emergency',
        description:
          'Atomically persists the emergency, applies the truck status policy (COOLING_FAILURE sets OUT_OF_SERVICE; TEMPERATURE_BREACH has an explicit documented policy), finds affected active cargo and writes audit events. Requires Idempotency-Key: same key + same payload replays the stored emergency; same key + different payload returns 409 IDEMPOTENCY_KEY_REUSED.',
        operationId: 'createEmergency',
        parameters: [{ $ref: '#/components/parameters/IdempotencyKeyHeader' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateEmergencyRequest' },
              example: {
                truckId: '6f8f7d0e-4a1a-4d4c-9d0e-111111111111',
                type: 'COOLING_FAILURE',
                severity: 'CRITICAL',
                description: 'Cooling unit stopped responding.',
                observedTemp: -5,
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Emergency created with affected cargo.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: { $ref: '#/components/schemas/EmergencyCreated' },
                  },
                },
                example: {
                  data: {
                    id: '1b1c7f9e-2b1f-4a9d-8b6c-555555555555',
                    truckId: '6f8f7d0e-4a1a-4d4c-9d0e-111111111111',
                    type: 'COOLING_FAILURE',
                    severity: 'CRITICAL',
                    status: 'DETECTED',
                    affectedShipments: [
                      {
                        shipmentId: '8b1c7f9e-2b1f-4a9d-8b6c-333333333333',
                        shipmentReference: 'SHIP-1001',
                        affectedPallets: 4,
                        requiredMinTemp: -22,
                        requiredMaxTemp: -18,
                      },
                    ],
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/Conflict' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/emergencies/{emergencyId}': {
      get: {
        tags: ['Emergencies'],
        summary: 'Get emergency details',
        operationId: 'getEmergencyById',
        parameters: [{ $ref: '#/components/parameters/EmergencyIdPath' }],
        responses: {
          '200': {
            description: 'Emergency details with affected cargo and associated rescue plans.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: { $ref: '#/components/schemas/EmergencyDetail' },
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      patch: {
        tags: ['Emergencies'],
        summary: 'Update an emergency report',
        description:
          'Updates the editable report fields (severity, description, observedTemp) under a row lock and records an audit event. Truck, type and status cannot be changed.',
        operationId: 'updateEmergency',
        parameters: [{ $ref: '#/components/parameters/EmergencyIdPath' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/UpdateEmergencyRequest' },
              example: {
                severity: 'HIGH',
                description: 'Cooling unit stopped responding; temperature rising.',
                observedTemp: -4.5,
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Emergency updated with affected cargo and associated rescue plans.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: { $ref: '#/components/schemas/EmergencyDetail' },
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      delete: {
        tags: ['Emergencies'],
        summary: 'Delete an emergency with its rescue plans',
        description:
          'Deletes the emergency and all its rescue plans and rescue allocations in one transaction. Audit logs are preserved.',
        operationId: 'deleteEmergency',
        parameters: [{ $ref: '#/components/parameters/EmergencyIdPath' }],
        responses: {
          '200': {
            description: 'Emergency and dependent records deleted.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/DeleteResultEnvelope' },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/emergencies/{emergencyId}/plan': {
      post: {
        tags: ['Rescue'],
        summary: 'Generate a deterministic rescue plan',
        description:
          'Runs deterministic eligibility filters before scoring eligible candidates. Advisory only: does not reserve capacity or dispatch. Same input produces the same ordering and scores. Generation is only allowed while the emergency status is DETECTED, PLANNING, PENDING_APPROVAL or REJECTED; any other status returns 409 RESCUE_PLAN_ALREADY_PROCESSED.',
        operationId: 'generateRescuePlan',
        parameters: [{ $ref: '#/components/parameters/EmergencyIdPath' }],
        requestBody: {
          required: false,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/GenerateRescuePlanRequest' },
              example: { strategy: 'BALANCED' },
            },
          },
        },
        responses: {
          '201': {
            description: 'Rescue plan generated with candidates, rejections, scores and limitations.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: { $ref: '#/components/schemas/RescuePlanGeneration' },
                  },
                },
                example: {
                  data: {
                    rescuePlanId: '2b1c7f9e-2b1f-4a9d-8b6c-666666666666',
                    version: 1,
                    status: 'PENDING_APPROVAL',
                    plannerVersion: 'heuristic-v1',
                    complete: true,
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
                        reasons: ['Temperature range is compatible.', 'Four pallet slots are available.'],
                      },
                    ],
                    rejectedCandidates: [
                      {
                        truckId: '8f8f7d0e-4a1a-4d4c-9d0e-777777777777',
                        truckNumber: 'TRUCK-004',
                        reasons: ['Temperature range is incompatible.'],
                      },
                    ],
                    limitations: [],
                    createdAt: '2026-12-17T10:00:00.000Z',
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/Conflict' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/emergencies/{emergencyId}/plans': {
      get: {
        tags: ['Rescue'],
        summary: 'List rescue plan history for an emergency',
        operationId: 'listRescuePlans',
        parameters: [{ $ref: '#/components/parameters/EmergencyIdPath' }],
        responses: {
          '200': {
            description: 'Rescue plans for the emergency.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/RescuePlanDetail' },
                    },
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/rescue-plans/{rescuePlanId}': {
      get: {
        tags: ['Rescue'],
        summary: 'Get rescue plan details',
        operationId: 'getRescuePlanById',
        parameters: [{ $ref: '#/components/parameters/RescuePlanIdPath' }],
        responses: {
          '200': {
            description: 'Rescue plan details with candidates, explanations and status.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: { $ref: '#/components/schemas/RescuePlanDetail' },
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      delete: {
        tags: ['Rescue'],
        summary: 'Delete a rescue plan and its allocations',
        operationId: 'deleteRescuePlan',
        parameters: [{ $ref: '#/components/parameters/RescuePlanIdPath' }],
        responses: {
          '200': {
            description: 'Rescue plan and allocations deleted.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/DeleteResultEnvelope' },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/rescue-plans/{rescuePlanId}/approve': {
      post: {
        tags: ['Rescue'],
        summary: 'Approve a pending rescue plan',
        description:
          'Conditional transition where status is PENDING_APPROVAL and version equals expectedVersion. Revalidates candidate trucks, atomically transfers/releases source allocations and creates destination reservations. Only one concurrent approval can win; retries do not duplicate dispatch. A rescue dispatch email is sent through local MailHog after a complete plan transitions to DISPATCHED and commits; delivery is best-effort and never fails or retries the request.',
        operationId: 'approveRescuePlan',
        parameters: [{ $ref: '#/components/parameters/RescuePlanIdPath' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ApproveRescuePlanRequest' },
              example: { expectedVersion: 1, dispatcher: 'dispatcher-1' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Rescue plan approved and dispatched.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: { $ref: '#/components/schemas/ApproveRescuePlanResponse' },
                  },
                },
                example: {
                  data: {
                    rescuePlanId: '2b1c7f9e-2b1f-4a9d-8b6c-666666666666',
                    status: 'DISPATCHED',
                    approvedBy: 'dispatcher-1',
                    allocations: [
                      {
                        truckId: '7f8f7d0e-4a1a-4d4c-9d0e-444444444444',
                        truckNumber: 'TRUCK-003',
                        shipmentId: '8b1c7f9e-2b1f-4a9d-8b6c-333333333333',
                        palletCount: 4,
                      },
                    ],
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/RescueDecisionConflict' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/rescue-plans/{rescuePlanId}/reject': {
      post: {
        tags: ['Rescue'],
        summary: 'Reject a pending rescue plan',
        operationId: 'rejectRescuePlan',
        parameters: [{ $ref: '#/components/parameters/RescuePlanIdPath' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/RejectRescuePlanRequest' },
              example: {
                expectedVersion: 1,
                dispatcher: 'dispatcher-2',
                reason: 'Alternative transport arranged.',
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Rescue plan rejected. Rejected plans cannot be approved later.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: { $ref: '#/components/schemas/RejectRescuePlanResponse' },
                  },
                },
                example: {
                  data: {
                    rescuePlanId: '2b1c7f9e-2b1f-4a9d-8b6c-666666666666',
                    status: 'REJECTED',
                    dispatcher: 'dispatcher-2',
                    reason: 'Alternative transport arranged.',
                    rejectedAt: '2026-12-17T10:05:00.000Z',
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/RescueDecisionConflict' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/audit-logs': {
      get: {
        tags: ['Audit'],
        summary: 'List append-only audit events',
        operationId: 'listAuditLogs',
        parameters: [
          { $ref: '#/components/parameters/EntityTypeQuery' },
          { $ref: '#/components/parameters/EntityIdQuery' },
          { $ref: '#/components/parameters/ActionQuery' },
          { $ref: '#/components/parameters/FromQuery' },
          { $ref: '#/components/parameters/ToQuery' },
          { $ref: '#/components/parameters/PageQuery' },
          { $ref: '#/components/parameters/LimitQuery' },
        ],
        responses: {
          '200': {
            description: 'Paginated audit log entries.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data', 'meta'],
                  properties: {
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/AuditLogEntry' },
                    },
                    meta: { $ref: '#/components/schemas/PaginationMeta' },
                  },
                },
                example: {
                  data: [
                    {
                      id: '3c1c7f9e-2b1f-4a9d-8b6c-888888888888',
                      actor: 'system',
                      action: 'BOOKING_CREATED',
                      entityType: 'BOOKING',
                      entityId: '9a1c7f9e-2b1f-4a9d-8b6c-222222222222',
                      metadata: { allocationCount: 2 },
                      createdAt: '2026-12-17T10:00:00.000Z',
                    },
                  ],
                  meta: { page: 1, limit: 20, total: 1 },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/dashboard/overview': {
      get: {
        tags: ['Dashboard'],
        summary: 'Get database-derived KPI overview',
        description:
          'Read responses under /api are cached in Redis (default TTL 60 seconds, X-Cache: HIT/MISS/BYPASS) and invalidated centrally on successful mutations. PostgreSQL remains the authoritative source inside booking, emergency and rescue transactions.',
        operationId: 'getDashboardOverview',
        responses: {
          '200': {
            description: 'Overview metrics derived from database state.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: { $ref: '#/components/schemas/DashboardOverview' },
                  },
                },
                example: {
                  data: {
                    totalTrucks: 5,
                    availableTrucks: 4,
                    activeBookings: 2,
                    activeEmergencies: 1,
                    pendingRescuePlans: 1,
                    totalPalletCapacity: 48,
                    allocatedPallets: 12,
                    availablePallets: 36,
                  },
                },
              },
            },
          },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/search': {
      get: {
        tags: ['Search'],
        summary: 'Search trucks, bookings, emergencies, rescue plans and locations',
        operationId: 'searchGlobal',
        parameters: [
          {
            name: 'q',
            in: 'query',
            required: true,
            schema: { type: 'string', minLength: 1, maxLength: 100 },
          },
        ],
        responses: {
          '200': {
            description: 'Search results across operations entities.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: { $ref: '#/components/schemas/GlobalSearchResponse' },
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/v1/trucks': {
      get: {
        tags: ['Trucks'],
        summary: 'List trucks with version, hub references and derived capacity',
        operationId: 'v1ListTrucks',
        parameters: [
          { $ref: '#/components/parameters/TruckStatusQuery' },
          { $ref: '#/components/parameters/SearchQuery' },
          { $ref: '#/components/parameters/PageQuery' },
          { $ref: '#/components/parameters/LimitQuery' },
        ],
        responses: {
          '200': {
            description: 'Paginated truck list.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data', 'meta'],
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/Truck' } },
                    meta: { $ref: '#/components/schemas/PaginationMeta' },
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      post: {
        tags: ['Trucks'],
        summary: 'Create a truck',
        operationId: 'v1CreateTruck',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateTruckRequest' } } },
        },
        responses: {
          '201': {
            description: 'Truck created.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: { data: { $ref: '#/components/schemas/Truck' } },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '409': { $ref: '#/components/responses/Conflict' },
          '422': { $ref: '#/components/responses/BusinessRule' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/v1/trucks/{truckId}': {
      get: {
        tags: ['Trucks'],
        summary: 'Get truck details',
        operationId: 'v1GetTruck',
        parameters: [{ $ref: '#/components/parameters/TruckIdPath' }],
        responses: {
          '200': {
            description: 'Truck details.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: { data: { $ref: '#/components/schemas/Truck' } },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      patch: {
        tags: ['Trucks'],
        summary: 'Update a truck with optional expectedVersion',
        description:
          'Increments Truck.version on every update and returns 409 TRUCK_VERSION_CONFLICT when expectedVersion is stale.',
        operationId: 'v1UpdateTruck',
        parameters: [{ $ref: '#/components/parameters/TruckIdPath' }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateTruckRequest' } } },
        },
        responses: {
          '200': {
            description: 'Truck updated.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: { data: { $ref: '#/components/schemas/Truck' } },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/Conflict' },
          '422': { $ref: '#/components/responses/BusinessRule' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      delete: {
        tags: ['Trucks'],
        summary: 'Delete a truck with full transactional cascade',
        operationId: 'v1DeleteTruck',
        parameters: [{ $ref: '#/components/parameters/TruckIdPath' }],
        responses: {
          '200': {
            description: 'Truck deleted.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/DeleteResultEnvelope' } },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/v1/trucks/{truckId}/slots': {
      get: {
        tags: ['Trucks'],
        summary: 'Derived truck slot map',
        description:
          'Read-only projection from active booking allocations (OCCUPIED) and active rescue allocations (RESERVED); slots are never persisted or used for capacity accounting.',
        operationId: 'v1GetTruckSlots',
        parameters: [{ $ref: '#/components/parameters/TruckIdPath' }],
        responses: {
          '200': {
            description: 'Derived slot map.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: { data: { $ref: '#/components/schemas/TruckSlots' } },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/v1/trucks/{truckId}/telemetry': {
      post: {
        tags: ['Telemetry'],
        summary: 'Ingest a truck telemetry reading',
        description:
          'Requires Idempotency-Key (scope TELEMETRY). Persists a TelemetryReading; deterministic breach/severity evaluation reuses an open TEMPERATURE_BREACH disruption or creates one through the shared emergency helper, sets the truck to MAINTENANCE with a version increment and writes audit events.',
        operationId: 'v1IngestTelemetry',
        parameters: [
          { $ref: '#/components/parameters/TruckIdPath' },
          { $ref: '#/components/parameters/IdempotencyKeyHeader' },
        ],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/IngestTelemetryRequest' } } },
        },
        responses: {
          '201': {
            description: 'Telemetry reading persisted (new or idempotent replay).',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: { data: { $ref: '#/components/schemas/TelemetryResponse' } },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/Conflict' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/v1/bookings': {
      get: {
        tags: ['Bookings'],
        summary: 'List bookings (v1)',
        operationId: 'v1ListBookings',
        parameters: [
          { $ref: '#/components/parameters/BookingStatusQuery' },
          { $ref: '#/components/parameters/ShipmentReferenceQuery' },
          { $ref: '#/components/parameters/PageQuery' },
          { $ref: '#/components/parameters/LimitQuery' },
        ],
        responses: {
          '200': {
            description: 'Paginated booking list.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data', 'meta'],
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/BookingRecord' } },
                    meta: { $ref: '#/components/schemas/PaginationMeta' },
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      post: {
        tags: ['Bookings'],
        summary: 'Create an atomic booking with durable idempotency (v1)',
        description:
          'Accepts deliveryBy or the spoilageDeadline alias. Requires Idempotency-Key (scope BOOKING). Best-effort confirmation email is sent only after a newly created CONFIRMED booking commits.',
        operationId: 'v1CreateBooking',
        parameters: [{ $ref: '#/components/parameters/IdempotencyKeyHeader' }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateBookingRequest' } } },
        },
        responses: {
          '201': {
            description: 'Booking confirmed with full allocation.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: { data: { $ref: '#/components/schemas/BookingCreated' } },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '409': { $ref: '#/components/responses/BookingConflict' },
          '422': { $ref: '#/components/responses/BusinessRule' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/v1/bookings/{bookingId}': {
      get: {
        tags: ['Bookings'],
        summary: 'Get booking details (v1)',
        operationId: 'v1GetBooking',
        parameters: [{ $ref: '#/components/parameters/BookingIdPath' }],
        responses: {
          '200': {
            description: 'Booking details.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: { data: { $ref: '#/components/schemas/BookingRecord' } },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      patch: {
        tags: ['Bookings'],
        summary: 'Edit and reallocate a booking (v1)',
        operationId: 'v1UpdateBooking',
        parameters: [{ $ref: '#/components/parameters/BookingIdPath' }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateBookingRequest' } } },
        },
        responses: {
          '200': {
            description: 'Booking updated.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: { data: { $ref: '#/components/schemas/BookingRecord' } },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/BookingConflict' },
          '422': { $ref: '#/components/responses/BusinessRule' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/v1/bookings/{bookingId}/cancel': {
      post: {
        tags: ['Bookings'],
        summary: 'Cancel a booking and release active allocations (v1)',
        description:
          'Releases active allocations atomically. Rejects with 409 BOOKING_NOT_EDITABLE when any linked rescue allocation is RESERVED or DISPATCHED.',
        operationId: 'v1CancelBooking',
        parameters: [{ $ref: '#/components/parameters/BookingIdPath' }],
        responses: {
          '200': {
            description: 'Booking cancelled.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: { data: { $ref: '#/components/schemas/BookingRecord' } },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/BookingConflict' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/v1/disruptions': {
      get: {
        tags: ['Disruptions'],
        summary: 'List disruptions (mapped from emergencies)',
        operationId: 'v1ListDisruptions',
        parameters: [
          { $ref: '#/components/parameters/EmergencyStatusQuery' },
          { $ref: '#/components/parameters/SeverityQuery' },
          { $ref: '#/components/parameters/EmergencyTypeQuery' },
          { $ref: '#/components/parameters/PageQuery' },
          { $ref: '#/components/parameters/LimitQuery' },
        ],
        responses: {
          '200': {
            description: 'Paginated disruption list.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data', 'meta'],
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/DisruptionRecord' } },
                    meta: { $ref: '#/components/schemas/PaginationMeta' },
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      post: {
        tags: ['Disruptions'],
        summary: 'Create a disruption (scope EMERGENCY idempotency)',
        description:
          'COOLING_FAILURE/BREAKDOWN -> OUT_OF_SERVICE, TEMPERATURE_BREACH -> MAINTENANCE, DELAY leaves truck status unchanged.',
        operationId: 'v1CreateDisruption',
        parameters: [{ $ref: '#/components/parameters/IdempotencyKeyHeader' }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateEmergencyRequest' } } },
        },
        responses: {
          '201': {
            description: 'Disruption created with affected cargo snapshot.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: { data: { $ref: '#/components/schemas/DisruptionRecord' } },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/Conflict' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/v1/disruptions/{disruptionId}': {
      get: {
        tags: ['Disruptions'],
        summary: 'Get disruption detail with rescue plan summaries',
        operationId: 'v1GetDisruption',
        parameters: [{ $ref: '#/components/parameters/DisruptionIdPath' }],
        responses: {
          '200': {
            description: 'Disruption detail.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: { data: { $ref: '#/components/schemas/DisruptionDetail' } },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      patch: {
        tags: ['Disruptions'],
        summary: 'Update a disruption report',
        operationId: 'v1UpdateDisruption',
        parameters: [{ $ref: '#/components/parameters/DisruptionIdPath' }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateEmergencyRequest' } } },
        },
        responses: {
          '200': {
            description: 'Disruption updated.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: { data: { $ref: '#/components/schemas/DisruptionDetail' } },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      delete: {
        tags: ['Disruptions'],
        summary: 'Delete a disruption with its rescue plans',
        operationId: 'v1DeleteDisruption',
        parameters: [{ $ref: '#/components/parameters/DisruptionIdPath' }],
        responses: {
          '200': {
            description: 'Disruption deleted.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/DeleteResultEnvelope' } },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/v1/disruptions/{disruptionId}/rescue-plans/generate': {
      post: {
        tags: ['Rescue'],
        summary: 'Generate a deterministic rescue plan (v1)',
        operationId: 'v1GenerateRescuePlan',
        parameters: [{ $ref: '#/components/parameters/DisruptionIdPath' }],
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/GenerateRescuePlanRequest' } } },
        },
        responses: {
          '201': {
            description: 'Rescue plan generated with revision and disruptionId.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: { data: { $ref: '#/components/schemas/V1RescuePlanGeneration' } },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/Conflict' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/v1/disruptions/{disruptionId}/rescue-plans': {
      get: {
        tags: ['Rescue'],
        summary: 'List rescue plans for a disruption (v1)',
        operationId: 'v1ListRescuePlans',
        parameters: [{ $ref: '#/components/parameters/DisruptionIdPath' }],
        responses: {
          '200': {
            description: 'Rescue plan history.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/V1RescuePlanDetail' } },
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/v1/rescue-plans/{rescuePlanId}': {
      get: {
        tags: ['Rescue'],
        summary: 'Get rescue plan detail (v1)',
        operationId: 'v1GetRescuePlan',
        parameters: [{ $ref: '#/components/parameters/RescuePlanIdPath' }],
        responses: {
          '200': {
            description: 'Rescue plan detail.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: { data: { $ref: '#/components/schemas/V1RescuePlanDetail' } },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
      delete: {
        tags: ['Rescue'],
        summary: 'Delete a rescue plan (v1)',
        operationId: 'v1DeleteRescuePlan',
        parameters: [{ $ref: '#/components/parameters/RescuePlanIdPath' }],
        responses: {
          '200': {
            description: 'Rescue plan deleted.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/DeleteResultEnvelope' } },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/v1/rescue-plans/{rescuePlanId}/approve': {
      post: {
        tags: ['Rescue'],
        summary: 'Approve a pending rescue plan (step 1 of 2)',
        description:
          'Conditionally transitions PENDING_APPROVAL -> APPROVED at expectedRevision, increments revision, reserves rescue allocations, transfers/releases source cargo and sends no email.',
        operationId: 'v1ApproveRescuePlan',
        parameters: [{ $ref: '#/components/parameters/RescuePlanIdPath' }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/V1ApproveRescuePlanRequest' } },
          },
        },
        responses: {
          '200': {
            description: 'Rescue plan approved and allocations reserved.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: { data: { $ref: '#/components/schemas/V1ApproveRescuePlanResponse' } },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/RescueDecisionConflict' },
          '422': { $ref: '#/components/responses/BusinessRule' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/v1/rescue-plans/{rescuePlanId}/execute': {
      post: {
        tags: ['Rescue'],
        summary: 'Execute an approved rescue plan (step 2 of 2)',
        description:
          'Conditionally transitions APPROVED -> DISPATCHED at expectedRevision, increments revision, marks allocations DISPATCHED, revalidates truck availability/temperature and sends one best-effort dispatch email after commit. Duplicate execute returns 409 and sends no email.',
        operationId: 'v1ExecuteRescuePlan',
        parameters: [{ $ref: '#/components/parameters/RescuePlanIdPath' }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/V1ExecuteRescuePlanRequest' } },
          },
        },
        responses: {
          '200': {
            description: 'Rescue plan dispatched.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: { data: { $ref: '#/components/schemas/V1ExecuteRescuePlanResponse' } },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/RescueDecisionConflict' },
          '422': { $ref: '#/components/responses/BusinessRule' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/v1/rescue-plans/{rescuePlanId}/reject': {
      post: {
        tags: ['Rescue'],
        summary: 'Reject a pending rescue plan (v1)',
        operationId: 'v1RejectRescuePlan',
        parameters: [{ $ref: '#/components/parameters/RescuePlanIdPath' }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/V1RejectRescuePlanRequest' } },
          },
        },
        responses: {
          '200': {
            description: 'Rescue plan rejected.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: { data: { $ref: '#/components/schemas/V1RejectRescuePlanResponse' } },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/RescueDecisionConflict' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/v1/audit-logs': {
      get: {
        tags: ['Audit'],
        summary: 'List append-only audit events (v1 alias)',
        operationId: 'v1ListAuditLogs',
        parameters: [
          { $ref: '#/components/parameters/EntityTypeQuery' },
          { $ref: '#/components/parameters/EntityIdQuery' },
          { $ref: '#/components/parameters/ActionQuery' },
          { $ref: '#/components/parameters/FromQuery' },
          { $ref: '#/components/parameters/ToQuery' },
          { $ref: '#/components/parameters/PageQuery' },
          { $ref: '#/components/parameters/LimitQuery' },
        ],
        responses: {
          '200': {
            description: 'Paginated audit log entries.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data', 'meta'],
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/AuditLogEntry' } },
                    meta: { $ref: '#/components/schemas/PaginationMeta' },
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/v1/simulations/flash-surge': {
      post: {
        tags: ['Simulations'],
        summary: 'Run isolated flash-surge concurrency scenario',
        description:
          'Creates a synthetic isolated truck and fires bounded concurrent unique-key bookings with capacity smaller than demand using the real booking service, then cleans up.',
        operationId: 'v1RunFlashSurge',
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/FlashSurgeRequest' } } },
        },
        responses: {
          '200': {
            description: 'Flash-surge result derived from database state.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: { data: { $ref: '#/components/schemas/FlashSurgeResult' } },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
    '/api/v1/simulations/retry-storm': {
      post: {
        tags: ['Simulations'],
        summary: 'Run isolated retry-storm idempotency scenario',
        description:
          'Creates a synthetic isolated truck and fires bounded concurrent identical-key booking retries using the real booking service, then cleans up.',
        operationId: 'v1RunRetryStorm',
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/RetryStormRequest' } } },
        },
        responses: {
          '200': {
            description: 'Retry-storm result derived from database state.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['data'],
                  properties: { data: { $ref: '#/components/schemas/RetryStormResult' } },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/ValidationError' },
          '500': { $ref: '#/components/responses/InternalError' },
        },
      },
    },
  },
  components: {
    parameters: {
      TruckIdPath: {
        name: 'truckId',
        in: 'path',
        required: true,
        schema: { type: 'string', format: 'uuid' },
      },
      BookingIdPath: {
        name: 'bookingId',
        in: 'path',
        required: true,
        schema: { type: 'string', format: 'uuid' },
      },
      EmergencyIdPath: {
        name: 'emergencyId',
        in: 'path',
        required: true,
        schema: { type: 'string', format: 'uuid' },
      },
      DisruptionIdPath: {
        name: 'disruptionId',
        in: 'path',
        required: true,
        schema: { type: 'string', format: 'uuid' },
      },
      RescuePlanIdPath: {
        name: 'rescuePlanId',
        in: 'path',
        required: true,
        schema: { type: 'string', format: 'uuid' },
      },
      IdempotencyKeyHeader: {
        name: 'Idempotency-Key',
        in: 'header',
        required: true,
        description:
          'Caller-provided key identifying one logical request. Scoped by operation (BOOKING, EMERGENCY, TELEMETRY); records expire after 24 hours.',
        schema: { type: 'string', minLength: 1, maxLength: 200 },
      },
      PageQuery: {
        name: 'page',
        in: 'query',
        required: false,
        schema: { type: 'integer', minimum: 1, default: 1 },
      },
      LimitQuery: {
        name: 'limit',
        in: 'query',
        required: false,
        schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
      },
      TruckStatusQuery: {
        name: 'status',
        in: 'query',
        required: false,
        schema: { $ref: '#/components/schemas/TruckStatus' },
      },
      SearchQuery: {
        name: 'search',
        in: 'query',
        required: false,
        schema: { type: 'string', minLength: 1, maxLength: 100 },
      },
      BookingStatusQuery: {
        name: 'status',
        in: 'query',
        required: false,
        schema: { $ref: '#/components/schemas/BookingStatus' },
      },
      ShipmentReferenceQuery: {
        name: 'shipmentReference',
        in: 'query',
        required: false,
        schema: { type: 'string', minLength: 1, maxLength: 100 },
      },
      EmergencyStatusQuery: {
        name: 'status',
        in: 'query',
        required: false,
        schema: { $ref: '#/components/schemas/EmergencyStatus' },
      },
      SeverityQuery: {
        name: 'severity',
        in: 'query',
        required: false,
        schema: { $ref: '#/components/schemas/Severity' },
      },
      EmergencyTypeQuery: {
        name: 'type',
        in: 'query',
        required: false,
        schema: { $ref: '#/components/schemas/EmergencyType' },
      },
      EntityTypeQuery: {
        name: 'entityType',
        in: 'query',
        required: false,
        schema: { type: 'string', minLength: 1, maxLength: 100 },
      },
      EntityIdQuery: {
        name: 'entityId',
        in: 'query',
        required: false,
        schema: { type: 'string', minLength: 1, maxLength: 200 },
      },
      ActionQuery: {
        name: 'action',
        in: 'query',
        required: false,
        schema: { type: 'string', minLength: 1, maxLength: 100 },
      },
      FromQuery: {
        name: 'from',
        in: 'query',
        required: false,
        schema: { type: 'string', format: 'date-time' },
      },
      ToQuery: {
        name: 'to',
        in: 'query',
        required: false,
        schema: { type: 'string', format: 'date-time' },
      },
    },
    responses: {
      ValidationError: {
        description: 'Invalid request shape or values.',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
            example: {
              error: {
                code: 'VALIDATION_ERROR',
                message: 'The request is invalid.',
                details: [],
              },
            },
          },
        },
      },
      NotFound: {
        description: 'Resource not found.',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
            example: {
              error: { code: 'NOT_FOUND', message: 'Resource not found.', details: [] },
            },
          },
        },
      },
      Conflict: {
        description: 'State, capacity, idempotency or uniqueness conflict.',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
            example: {
              error: { code: 'INSUFFICIENT_CAPACITY', message: 'Capacity conflict.', details: [] },
            },
          },
        },
      },
      BookingConflict: {
        description:
          'Idempotency, capacity or shipment-booking conflict: IDEMPOTENCY_KEY_REUSED, INSUFFICIENT_CAPACITY, SHIPMENT_ALREADY_BOOKED or retryable CAPACITY_CHANGED_RETRY.',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
            example: {
              error: {
                code: 'IDEMPOTENCY_KEY_REUSED',
                message: 'Idempotency-Key was reused with a different payload.',
                details: [],
              },
            },
          },
        },
      },
      RescueDecisionConflict: {
        description:
          'Plan decision conflict: RESCUE_PLAN_ALREADY_PROCESSED for stale version or already-processed plan, or RESCUE_CAPACITY_CHANGED when eligibility/capacity changed since planning.',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
            example: {
              error: {
                code: 'RESCUE_PLAN_ALREADY_PROCESSED',
                message: 'Rescue plan has already been processed or the version is stale.',
                details: [],
              },
            },
          },
        },
      },
      BusinessRule: {
        description: 'Request is valid but violates a documented business rule.',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
            example: {
              error: {
                code: 'NO_TEMPERATURE_COMPATIBLE_TRUCK',
                message: 'No truck covers the required temperature range.',
                details: [],
              },
            },
          },
        },
      },
      DatabaseUnavailable: {
        description: 'Database is not ready or unavailable.',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
            example: {
              error: {
                code: 'DATABASE_UNAVAILABLE',
                message: 'Database is not ready.',
                details: [],
              },
            },
          },
        },
      },
      InternalError: {
        description: 'Unexpected server error. No stack traces, SQL or raw database errors are returned.',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
            example: {
              error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error.', details: [] },
            },
          },
        },
      },
    },
    schemas: {
      ErrorCode: {
        type: 'string',
        enum: [
          'VALIDATION_ERROR',
          'IDEMPOTENCY_KEY_REQUIRED',
          'NOT_FOUND',
          'IDEMPOTENCY_KEY_REUSED',
          'INSUFFICIENT_CAPACITY',
          'SHIPMENT_ALREADY_BOOKED',
          'BOOKING_NOT_EDITABLE',
          'TRUCK_VERSION_CONFLICT',
          'RESCUE_PLAN_ALREADY_PROCESSED',
          'RESCUE_CAPACITY_CHANGED',
          'TRUCK_NOT_ELIGIBLE',
          'NO_TEMPERATURE_COMPATIBLE_TRUCK',
          'CAPACITY_CHANGED_RETRY',
          'INTERNAL_ERROR',
          'DATABASE_UNAVAILABLE',
          'NOT_IMPLEMENTED',
        ],
      },
      ErrorResponse: {
        type: 'object',
        required: ['error'],
        properties: {
          error: {
            type: 'object',
            required: ['code', 'message', 'details'],
            properties: {
              code: { $ref: '#/components/schemas/ErrorCode' },
              message: { type: 'string' },
              details: {
                oneOf: [
                  {
                    type: 'array',
                    items: {
                      oneOf: [{ type: 'string' }, { type: 'object', additionalProperties: true }],
                    },
                  },
                  { type: 'object', additionalProperties: true },
                ],
              },
            },
          },
        },
      },
      PaginationMeta: {
        type: 'object',
        required: ['page', 'limit', 'total'],
        properties: {
          page: { type: 'integer', minimum: 1 },
          limit: { type: 'integer', minimum: 1, maximum: 100 },
          total: { type: 'integer', minimum: 0 },
        },
      },
      TruckStatus: {
        type: 'string',
        enum: ['AVAILABLE', 'IN_TRANSIT', 'OUT_OF_SERVICE', 'MAINTENANCE'],
      },
      TemperatureZone: {
        type: 'object',
        additionalProperties: false,
        required: ['minTemp', 'maxTemp'],
        properties: {
          minTemp: { type: 'number', description: 'Minimum Celsius temperature (inclusive).' },
          maxTemp: { type: 'number', description: 'Maximum Celsius temperature (inclusive).' },
        },
      },
      Hub: {
        type: 'object',
        required: ['id', 'code', 'name', 'region', 'latitude', 'longitude'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          code: { type: 'string' },
          name: { type: 'string' },
          region: { type: 'string', nullable: true },
          latitude: { type: 'number', minimum: -90, maximum: 90, nullable: true },
          longitude: { type: 'number', minimum: -180, maximum: 180, nullable: true },
        },
      },
      TemperatureBounds: {
        type: 'object',
        additionalProperties: false,
        required: ['minTemp', 'maxTemp'],
        properties: {
          minTemp: { type: 'number' },
          maxTemp: { type: 'number' },
        },
      },
      Truck: {
        type: 'object',
        required: [
          'id',
          'truckNumber',
          'status',
          'version',
          'totalCapacity',
          'allocatedPallets',
          'availablePallets',
          'temperatureZones',
          'temperatureBounds',
          'origin',
          'destination',
          'originHub',
          'destinationHub',
          'latitude',
          'longitude',
        ],
        properties: {
          id: { type: 'string', format: 'uuid' },
          truckNumber: { type: 'string' },
          status: { $ref: '#/components/schemas/TruckStatus' },
          version: {
            type: 'integer',
            minimum: 1,
            description: 'Optimistic truck version; increments on PATCH and system status changes.',
          },
          totalCapacity: { type: 'integer', minimum: 1 },
          allocatedPallets: {
            type: 'integer',
            minimum: 0,
            description: 'Derived from active booking allocations and active rescue reservations.',
          },
          availablePallets: {
            type: 'integer',
            minimum: 0,
            description: 'Derived as totalCapacity minus allocatedPallets.',
          },
          temperatureZones: {
            type: 'array',
            items: { $ref: '#/components/schemas/TemperatureZone' },
          },
          temperatureBounds: {
            nullable: true,
            description: 'Overall temperature bounds derived from all truck zones.',
            allOf: [{ $ref: '#/components/schemas/TemperatureBounds' }],
          },
          origin: { type: 'string', nullable: true },
          destination: { type: 'string', nullable: true },
          originHub: {
            nullable: true,
            allOf: [{ $ref: '#/components/schemas/Hub' }],
          },
          destinationHub: {
            nullable: true,
            allOf: [{ $ref: '#/components/schemas/Hub' }],
          },
          latitude: { type: 'number', nullable: true, minimum: -90, maximum: 90 },
          longitude: { type: 'number', nullable: true, minimum: -180, maximum: 180 },
        },
      },
      CreateTruckRequest: {
        type: 'object',
        additionalProperties: false,
        required: ['truckNumber', 'totalCapacity', 'temperatureZones'],
        properties: {
          truckNumber: { type: 'string', minLength: 1, maxLength: 50 },
          totalCapacity: { type: 'integer', minimum: 1 },
          status: { $ref: '#/components/schemas/TruckStatus', default: 'AVAILABLE' },
          origin: { type: 'string', minLength: 1, maxLength: 100, nullable: true },
          destination: { type: 'string', minLength: 1, maxLength: 100, nullable: true },
          latitude: { type: 'number', minimum: -90, maximum: 90, nullable: true },
          longitude: { type: 'number', minimum: -180, maximum: 180, nullable: true },
          temperatureZones: {
            type: 'array',
            minItems: 1,
            items: { $ref: '#/components/schemas/TemperatureZone' },
          },
        },
      },
      UpdateTruckRequest: {
        type: 'object',
        additionalProperties: false,
        minProperties: 1,
        properties: {
          truckNumber: { type: 'string', minLength: 1, maxLength: 50 },
          totalCapacity: { type: 'integer', minimum: 1 },
          status: { $ref: '#/components/schemas/TruckStatus' },
          origin: { type: 'string', minLength: 1, maxLength: 100, nullable: true },
          destination: { type: 'string', minLength: 1, maxLength: 100, nullable: true },
          latitude: { type: 'number', minimum: -90, maximum: 90, nullable: true },
          longitude: { type: 'number', minimum: -180, maximum: 180, nullable: true },
          temperatureZones: {
            type: 'array',
            minItems: 1,
            items: { $ref: '#/components/schemas/TemperatureZone' },
          },
          expectedVersion: {
            type: 'integer',
            minimum: 1,
            description: 'Optional optimistic concurrency guard; stale values return 409 TRUCK_VERSION_CONFLICT.',
          },
        },
      },
      BookingStatus: {
        type: 'string',
        enum: ['CONFIRMED', 'CANCELLED', 'DISRUPTED', 'COMPLETED'],
      },
      AllocationStatus: {
        type: 'string',
        enum: ['ACTIVE', 'RELEASED', 'TRANSFERRED'],
      },
      ShipmentStatus: {
        type: 'string',
        enum: ['DRAFT', 'BOOKED', 'DISRUPTED', 'COMPLETED', 'CANCELLED'],
      },
      ShipmentInput: {
        type: 'object',
        additionalProperties: false,
        required: ['reference', 'palletCount', 'requiredMinTemp', 'requiredMaxTemp', 'origin', 'destination'],
        properties: {
          reference: { type: 'string', minLength: 1, maxLength: 100 },
          palletCount: { type: 'integer', minimum: 1 },
          requiredMinTemp: { type: 'number' },
          requiredMaxTemp: {
            type: 'number',
            description: 'Must be greater than or equal to requiredMinTemp.',
          },
          origin: { type: 'string', minLength: 1, maxLength: 100 },
          destination: { type: 'string', minLength: 1, maxLength: 100 },
          urgency: { $ref: '#/components/schemas/Severity', default: 'MEDIUM' },
          deliveryBy: { type: 'string', format: 'date-time' },
          spoilageDeadline: {
            type: 'string',
            format: 'date-time',
            description: 'Alias of deliveryBy. Provide either deliveryBy or spoilageDeadline, not both.',
          },
        },
      },
      Shipment: {
        type: 'object',
        required: [
          'id',
          'reference',
          'palletCount',
          'requiredMinTemp',
          'requiredMaxTemp',
          'origin',
          'destination',
          'originHub',
          'destinationHub',
          'urgency',
          'status',
          'deliveryBy',
          'spoilageDeadline',
        ],
        properties: {
          id: { type: 'string', format: 'uuid' },
          reference: { type: 'string' },
          palletCount: { type: 'integer', minimum: 1 },
          requiredMinTemp: { type: 'number' },
          requiredMaxTemp: { type: 'number' },
          origin: { type: 'string' },
          destination: { type: 'string' },
          originHub: {
            nullable: true,
            allOf: [{ $ref: '#/components/schemas/Hub' }],
          },
          destinationHub: {
            nullable: true,
            allOf: [{ $ref: '#/components/schemas/Hub' }],
          },
          urgency: { $ref: '#/components/schemas/Severity' },
          status: { $ref: '#/components/schemas/ShipmentStatus' },
          deliveryBy: { type: 'string', format: 'date-time', nullable: true },
          spoilageDeadline: {
            type: 'string',
            format: 'date-time',
            nullable: true,
            description: 'v1 alias of deliveryBy; always equal to deliveryBy in responses.',
          },
        },
      },
      CreateBookingRequest: {
        type: 'object',
        additionalProperties: false,
        required: ['shipment'],
        properties: {
          shipment: { $ref: '#/components/schemas/ShipmentInput' },
        },
      },
      UpdateBookingRequest: {
        type: 'object',
        additionalProperties: false,
        required: ['shipment'],
        properties: {
          shipment: { $ref: '#/components/schemas/ShipmentInput' },
        },
      },
      DeleteResult: {
        type: 'object',
        required: ['id'],
        properties: {
          id: { type: 'string', format: 'uuid' },
        },
      },
      DeleteResultEnvelope: {
        type: 'object',
        required: ['data'],
        properties: {
          data: { $ref: '#/components/schemas/DeleteResult' },
        },
      },
      GlobalSearchResult: {
        type: 'object',
        required: ['id', 'entityType', 'title', 'subtitle', 'reference', 'matchedField'],
        properties: {
          id: { type: 'string' },
          entityType: {
            type: 'string',
            enum: ['TRUCK', 'BOOKING', 'EMERGENCY', 'RESCUE_PLAN', 'LOCATION'],
          },
          title: { type: 'string' },
          subtitle: { type: 'string' },
          reference: { type: 'string', nullable: true },
          matchedField: { type: 'string', nullable: true },
        },
      },
      GlobalSearchResponse: {
        type: 'object',
        required: ['query', 'results'],
        properties: {
          query: { type: 'string' },
          results: {
            type: 'array',
            items: { $ref: '#/components/schemas/GlobalSearchResult' },
          },
        },
      },
      BookingAllocationSummary: {
        type: 'object',
        required: ['truckId', 'truckNumber', 'palletCount'],
        properties: {
          truckId: { type: 'string', format: 'uuid' },
          truckNumber: { type: 'string' },
          palletCount: { type: 'integer', minimum: 1 },
        },
      },
      BookingAllocation: {
        type: 'object',
        required: ['id', 'truckId', 'truckNumber', 'palletCount', 'status'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          truckId: { type: 'string', format: 'uuid' },
          truckNumber: { type: 'string' },
          palletCount: { type: 'integer', minimum: 1 },
          status: { $ref: '#/components/schemas/AllocationStatus' },
        },
      },
      BookingCreated: {
        type: 'object',
        required: ['bookingId', 'shipmentId', 'status', 'allocations', 'totalAllocated'],
        properties: {
          bookingId: { type: 'string', format: 'uuid' },
          shipmentId: { type: 'string', format: 'uuid' },
          status: { $ref: '#/components/schemas/BookingStatus' },
          allocations: {
            type: 'array',
            items: { $ref: '#/components/schemas/BookingAllocationSummary' },
          },
          totalAllocated: { type: 'integer', minimum: 1 },
        },
      },
      BookingRecord: {
        type: 'object',
        required: [
          'bookingId',
          'shipmentId',
          'status',
          'createdAt',
          'updatedAt',
          'shipment',
          'allocations',
          'totalAllocated',
        ],
        properties: {
          bookingId: { type: 'string', format: 'uuid' },
          shipmentId: { type: 'string', format: 'uuid' },
          status: { $ref: '#/components/schemas/BookingStatus' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
          shipment: { $ref: '#/components/schemas/Shipment' },
          allocations: {
            type: 'array',
            items: { $ref: '#/components/schemas/BookingAllocation' },
          },
          totalAllocated: { type: 'integer', minimum: 0 },
        },
      },
      EmergencyType: {
        type: 'string',
        enum: ['COOLING_FAILURE', 'TEMPERATURE_BREACH', 'BREAKDOWN', 'DELAY'],
      },
      Severity: {
        type: 'string',
        enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      },
      EmergencyStatus: {
        type: 'string',
        enum: [
          'DETECTED',
          'PLANNING',
          'PENDING_APPROVAL',
          'APPROVED',
          'DISPATCHED',
          'COMPLETED',
          'REJECTED',
          'CANCELLED',
          'FAILED',
        ],
      },
      CreateEmergencyRequest: {
        type: 'object',
        additionalProperties: false,
        required: ['truckId', 'type', 'severity', 'description'],
        properties: {
          truckId: { type: 'string', format: 'uuid' },
          type: { $ref: '#/components/schemas/EmergencyType' },
          severity: { $ref: '#/components/schemas/Severity' },
          description: { type: 'string', minLength: 1, maxLength: 1000 },
          observedTemp: { type: 'number' },
        },
      },
      UpdateEmergencyRequest: {
        type: 'object',
        additionalProperties: false,
        minProperties: 1,
        properties: {
          severity: { $ref: '#/components/schemas/Severity' },
          description: { type: 'string', minLength: 1, maxLength: 1000 },
          observedTemp: { type: 'number', nullable: true },
        },
      },
      AffectedShipment: {
        type: 'object',
        required: ['shipmentId', 'shipmentReference', 'affectedPallets', 'requiredMinTemp', 'requiredMaxTemp'],
        properties: {
          shipmentId: { type: 'string', format: 'uuid' },
          shipmentReference: { type: 'string' },
          affectedPallets: { type: 'integer', minimum: 1 },
          requiredMinTemp: { type: 'number' },
          requiredMaxTemp: { type: 'number' },
        },
      },
      EmergencySummary: {
        type: 'object',
        required: ['id', 'truckId', 'type', 'severity', 'status', 'description'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          truckId: { type: 'string', format: 'uuid' },
          type: { $ref: '#/components/schemas/EmergencyType' },
          severity: { $ref: '#/components/schemas/Severity' },
          status: { $ref: '#/components/schemas/EmergencyStatus' },
          description: { type: 'string' },
          observedTemp: { type: 'number', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      EmergencyCreated: {
        allOf: [
          { $ref: '#/components/schemas/EmergencySummary' },
          {
            type: 'object',
            required: ['affectedShipments'],
            properties: {
              affectedShipments: {
                type: 'array',
                items: { $ref: '#/components/schemas/AffectedShipment' },
              },
            },
          },
        ],
      },
      EmergencyDetail: {
        allOf: [
          { $ref: '#/components/schemas/EmergencySummary' },
          {
            type: 'object',
            required: ['affectedShipments', 'rescuePlans'],
            properties: {
              affectedShipments: {
                type: 'array',
                items: { $ref: '#/components/schemas/AffectedShipment' },
              },
              rescuePlans: {
                type: 'array',
                items: { $ref: '#/components/schemas/RescuePlanSummary' },
              },
            },
          },
        ],
      },
      PlannerStrategy: {
        type: 'string',
        enum: ['BALANCED'],
      },
      GenerateRescuePlanRequest: {
        type: 'object',
        additionalProperties: false,
        properties: {
          strategy: { $ref: '#/components/schemas/PlannerStrategy', default: 'BALANCED' },
        },
      },
      ScoreBreakdown: {
        type: 'object',
        required: ['distance', 'eta', 'capacityFit', 'routeCompatibility'],
        properties: {
          distance: { type: 'number', minimum: 0, maximum: 100 },
          eta: { type: 'number', minimum: 0, maximum: 100 },
          capacityFit: { type: 'number', minimum: 0, maximum: 100 },
          routeCompatibility: { type: 'number', minimum: 0, maximum: 100 },
        },
      },
      RescueCandidate: {
        type: 'object',
        required: ['truckId', 'truckNumber', 'eligible', 'proposedPallets', 'score', 'scoreBreakdown', 'reasons'],
        properties: {
          truckId: { type: 'string', format: 'uuid' },
          truckNumber: { type: 'string' },
          eligible: { type: 'boolean' },
          proposedPallets: { type: 'integer', minimum: 0 },
          score: { type: 'number' },
          scoreBreakdown: { $ref: '#/components/schemas/ScoreBreakdown' },
          reasons: { type: 'array', items: { type: 'string' } },
        },
      },
      RejectedCandidate: {
        type: 'object',
        required: ['truckId', 'truckNumber', 'reasons'],
        properties: {
          truckId: { type: 'string', format: 'uuid' },
          truckNumber: { type: 'string' },
          reasons: { type: 'array', items: { type: 'string' } },
        },
      },
      RescuePlanStatus: {
        type: 'string',
        enum: ['PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'DISPATCHED', 'FAILED', 'CANCELLED'],
      },
      TriageCandidateNote: {
        type: 'object',
        required: ['truckId', 'truckNumber', 'note'],
        properties: {
          truckId: { type: 'string', format: 'uuid' },
          truckNumber: { type: 'string' },
          note: { type: 'string' },
        },
      },
      TriageAssistant: {
        type: 'object',
        required: ['provider', 'version', 'summary', 'recommendation', 'riskFlags', 'candidateNotes'],
        properties: {
          provider: { type: 'string', example: 'local-heuristic' },
          version: { type: 'string', example: 'local-triage-v1' },
          summary: { type: 'string' },
          recommendation: {
            type: 'string',
            enum: ['READY_FOR_REVIEW', 'INCOMPLETE_RESCUE', 'NO_AFFECTED_CARGO'],
          },
          riskFlags: { type: 'array', items: { type: 'string' } },
          candidateNotes: {
            type: 'array',
            items: { $ref: '#/components/schemas/TriageCandidateNote' },
          },
        },
      },
      RescuePlanGeneration: {
        type: 'object',
        required: [
          'rescuePlanId',
          'version',
          'status',
          'plannerVersion',
          'createdAt',
          'complete',
          'candidates',
          'rejectedCandidates',
          'limitations',
          'assistant',
        ],
        properties: {
          rescuePlanId: { type: 'string', format: 'uuid' },
          version: {
            type: 'integer',
            minimum: 1,
            description: 'Optimistic version for the approval expectedVersion check.',
          },
          status: { $ref: '#/components/schemas/RescuePlanStatus' },
          plannerVersion: { type: 'string', example: 'heuristic-v1' },
          complete: {
            type: 'boolean',
            description:
              'Whether the full affected cargo quantity can be rescued. Incomplete plans cannot be approved as complete.',
          },
          candidates: {
            type: 'array',
            items: { $ref: '#/components/schemas/RescueCandidate' },
          },
          rejectedCandidates: {
            type: 'array',
            items: { $ref: '#/components/schemas/RejectedCandidate' },
          },
          limitations: {
            type: 'array',
            items: { type: 'string' },
            description: 'Exposed planner limitations, such as missing location/ETA neutral fallback.',
          },
          assistant: {
            nullable: true,
            description:
              'Local, offline AI-assisted triage summary. It explains the deterministic plan and cannot override eligibility, capacity, scoring or completeness.',
            allOf: [{ $ref: '#/components/schemas/TriageAssistant' }],
          },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      RescueAllocationStatus: {
        type: 'string',
        enum: ['PROPOSED', 'RESERVED', 'DISPATCHED', 'CANCELLED'],
      },
      RescuePlanAllocation: {
        type: 'object',
        required: [
          'id',
          'truckId',
          'truckNumber',
          'shipmentId',
          'shipmentReference',
          'palletCount',
          'status',
          'sourceAllocationId',
        ],
        properties: {
          id: { type: 'string', format: 'uuid' },
          truckId: { type: 'string', format: 'uuid' },
          truckNumber: { type: 'string' },
          shipmentId: { type: 'string', format: 'uuid' },
          shipmentReference: { type: 'string' },
          palletCount: { type: 'integer', minimum: 1 },
          status: { $ref: '#/components/schemas/RescueAllocationStatus' },
          sourceAllocationId: { type: 'string', format: 'uuid', nullable: true },
        },
      },
      RescuePlanDetail: {
        type: 'object',
        required: [
          'rescuePlanId',
          'emergencyId',
          'version',
          'status',
          'plannerVersion',
          'createdAt',
          'updatedAt',
          'approvedBy',
          'decisionReason',
          'complete',
          'totalAffectedPallets',
          'coveredPallets',
          'candidates',
          'rejectedCandidates',
          'limitations',
          'affectedShipments',
          'assistant',
          'allocations',
        ],
        properties: {
          rescuePlanId: { type: 'string', format: 'uuid' },
          emergencyId: { type: 'string', format: 'uuid' },
          version: { type: 'integer', minimum: 1 },
          status: { $ref: '#/components/schemas/RescuePlanStatus' },
          plannerVersion: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
          approvedBy: { type: 'string', nullable: true },
          decisionReason: { type: 'string', nullable: true },
          complete: { type: 'boolean' },
          totalAffectedPallets: { type: 'integer', minimum: 0 },
          coveredPallets: { type: 'integer', minimum: 0 },
          candidates: {
            type: 'array',
            items: { $ref: '#/components/schemas/RescueCandidate' },
          },
          rejectedCandidates: {
            type: 'array',
            items: { $ref: '#/components/schemas/RejectedCandidate' },
          },
          limitations: { type: 'array', items: { type: 'string' } },
          affectedShipments: {
            type: 'array',
            items: { $ref: '#/components/schemas/AffectedShipment' },
          },
          assistant: {
            nullable: true,
            description:
              'Local, offline AI-assisted triage summary stored with the plan explanation. It cannot override deterministic eligibility, capacity, scoring or completeness.',
            allOf: [{ $ref: '#/components/schemas/TriageAssistant' }],
          },
          allocations: {
            type: 'array',
            items: { $ref: '#/components/schemas/RescuePlanAllocation' },
          },
        },
      },
      RescuePlanSummary: {
        type: 'object',
        required: ['rescuePlanId', 'status', 'version', 'plannerVersion', 'complete', 'createdAt'],
        properties: {
          rescuePlanId: { type: 'string', format: 'uuid' },
          status: { $ref: '#/components/schemas/RescuePlanStatus' },
          version: { type: 'integer', minimum: 1 },
          plannerVersion: { type: 'string' },
          complete: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      ApproveRescuePlanRequest: {
        type: 'object',
        additionalProperties: false,
        required: ['expectedVersion', 'dispatcher'],
        properties: {
          expectedVersion: { type: 'integer', minimum: 1 },
          dispatcher: { type: 'string', minLength: 1, maxLength: 100 },
        },
      },
      RejectRescuePlanRequest: {
        type: 'object',
        additionalProperties: false,
        required: ['expectedVersion', 'dispatcher', 'reason'],
        properties: {
          expectedVersion: { type: 'integer', minimum: 1 },
          dispatcher: { type: 'string', minLength: 1, maxLength: 100 },
          reason: { type: 'string', minLength: 1, maxLength: 500 },
        },
      },
      RescueAllocationSummary: {
        type: 'object',
        required: ['truckId', 'truckNumber', 'shipmentId', 'palletCount'],
        properties: {
          truckId: { type: 'string', format: 'uuid' },
          truckNumber: { type: 'string' },
          shipmentId: { type: 'string', format: 'uuid' },
          palletCount: { type: 'integer', minimum: 1 },
        },
      },
      ApproveRescuePlanResponse: {
        type: 'object',
        required: ['rescuePlanId', 'status', 'approvedBy', 'allocations'],
        properties: {
          rescuePlanId: { type: 'string', format: 'uuid' },
          status: { $ref: '#/components/schemas/RescuePlanStatus' },
          approvedBy: { type: 'string' },
          allocations: {
            type: 'array',
            items: { $ref: '#/components/schemas/RescueAllocationSummary' },
          },
        },
      },
      RejectRescuePlanResponse: {
        type: 'object',
        required: ['rescuePlanId', 'status', 'dispatcher', 'reason', 'rejectedAt'],
        properties: {
          rescuePlanId: { type: 'string', format: 'uuid' },
          status: { $ref: '#/components/schemas/RescuePlanStatus' },
          dispatcher: { type: 'string', description: 'Dispatcher label recorded for the decision.' },
          reason: { type: 'string' },
          rejectedAt: { type: 'string', format: 'date-time' },
        },
      },
      AuditLogEntry: {
        type: 'object',
        required: ['id', 'actor', 'action', 'entityType', 'entityId', 'createdAt'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          actor: { type: 'string' },
          action: { type: 'string' },
          entityType: { type: 'string' },
          entityId: { type: 'string' },
          metadata: { type: 'object', nullable: true, additionalProperties: true },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      DashboardOverview: {
        type: 'object',
        required: [
          'totalTrucks',
          'availableTrucks',
          'activeBookings',
          'activeEmergencies',
          'pendingRescuePlans',
          'totalPalletCapacity',
          'allocatedPallets',
          'availablePallets',
        ],
        properties: {
          totalTrucks: { type: 'integer', minimum: 0 },
          availableTrucks: { type: 'integer', minimum: 0 },
          activeBookings: { type: 'integer', minimum: 0 },
          activeEmergencies: { type: 'integer', minimum: 0 },
          pendingRescuePlans: { type: 'integer', minimum: 0 },
          totalPalletCapacity: { type: 'integer', minimum: 0 },
          allocatedPallets: { type: 'integer', minimum: 0 },
          availablePallets: { type: 'integer', minimum: 0 },
        },
      },
      TruckSlot: {
        type: 'object',
        required: ['id', 'slotNumber', 'status', 'shipmentId', 'shipmentReference', 'allocationId', 'allocationType'],
        properties: {
          id: { type: 'string' },
          slotNumber: { type: 'integer', minimum: 1 },
          status: { type: 'string', enum: ['AVAILABLE', 'OCCUPIED', 'RESERVED'] },
          shipmentId: { type: 'string', format: 'uuid', nullable: true },
          shipmentReference: { type: 'string', nullable: true },
          allocationId: { type: 'string', format: 'uuid', nullable: true },
          allocationType: { type: 'string', enum: ['BOOKING', 'RESCUE'], nullable: true },
        },
      },
      TruckSlots: {
        type: 'object',
        required: ['truckId', 'totalCapacity', 'allocatedPallets', 'availablePallets', 'slots'],
        properties: {
          truckId: { type: 'string', format: 'uuid' },
          totalCapacity: { type: 'integer', minimum: 1 },
          allocatedPallets: { type: 'integer', minimum: 0 },
          availablePallets: { type: 'integer', minimum: 0 },
          slots: { type: 'array', items: { $ref: '#/components/schemas/TruckSlot' } },
        },
      },
      IngestTelemetryRequest: {
        type: 'object',
        additionalProperties: false,
        required: ['observedTemp'],
        properties: {
          observedTemp: { type: 'number' },
          recordedAt: { type: 'string', format: 'date-time' },
          source: { type: 'string', minLength: 1, maxLength: 100 },
        },
      },
      TelemetryResponse: {
        type: 'object',
        required: [
          'telemetryId',
          'truckId',
          'observedTemp',
          'recordedAt',
          'breach',
          'severity',
          'truckStatus',
          'disruption',
          'affectedShipments',
        ],
        properties: {
          telemetryId: { type: 'string', format: 'uuid' },
          truckId: { type: 'string', format: 'uuid' },
          observedTemp: { type: 'number' },
          recordedAt: { type: 'string', format: 'date-time' },
          breach: { type: 'boolean' },
          severity: { nullable: true, allOf: [{ $ref: '#/components/schemas/Severity' }] },
          truckStatus: { $ref: '#/components/schemas/TruckStatus' },
          disruption: { nullable: true, allOf: [{ $ref: '#/components/schemas/DisruptionRecord' }] },
          affectedShipments: {
            type: 'array',
            items: { $ref: '#/components/schemas/AffectedShipment' },
          },
        },
      },
      DisruptionRecord: {
        allOf: [
          { $ref: '#/components/schemas/EmergencySummary' },
          {
            type: 'object',
            required: ['affectedShipments'],
            properties: {
              affectedShipments: {
                type: 'array',
                items: { $ref: '#/components/schemas/AffectedShipment' },
              },
            },
          },
        ],
      },
      V1RescuePlanSummary: {
        type: 'object',
        required: ['rescuePlanId', 'disruptionId', 'status', 'revision', 'plannerVersion', 'complete', 'createdAt'],
        properties: {
          rescuePlanId: { type: 'string', format: 'uuid' },
          disruptionId: { type: 'string', format: 'uuid' },
          status: { $ref: '#/components/schemas/RescuePlanStatus' },
          revision: { type: 'integer', minimum: 1 },
          plannerVersion: { type: 'string' },
          complete: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      DisruptionDetail: {
        allOf: [
          { $ref: '#/components/schemas/EmergencySummary' },
          {
            type: 'object',
            required: ['affectedShipments', 'rescuePlans'],
            properties: {
              affectedShipments: {
                type: 'array',
                items: { $ref: '#/components/schemas/AffectedShipment' },
              },
              rescuePlans: {
                type: 'array',
                items: { $ref: '#/components/schemas/V1RescuePlanSummary' },
              },
            },
          },
        ],
      },
      V1RescuePlanGeneration: {
        type: 'object',
        required: [
          'rescuePlanId',
          'disruptionId',
          'revision',
          'status',
          'plannerVersion',
          'createdAt',
          'complete',
          'candidates',
          'rejectedCandidates',
          'limitations',
          'assistant',
        ],
        properties: {
          rescuePlanId: { type: 'string', format: 'uuid' },
          disruptionId: { type: 'string', format: 'uuid' },
          revision: { type: 'integer', minimum: 1 },
          status: { $ref: '#/components/schemas/RescuePlanStatus' },
          plannerVersion: { type: 'string', example: 'heuristic-v1' },
          createdAt: { type: 'string', format: 'date-time' },
          complete: { type: 'boolean' },
          candidates: { type: 'array', items: { $ref: '#/components/schemas/RescueCandidate' } },
          rejectedCandidates: { type: 'array', items: { $ref: '#/components/schemas/RejectedCandidate' } },
          limitations: { type: 'array', items: { type: 'string' } },
          assistant: {
            nullable: true,
            allOf: [{ $ref: '#/components/schemas/TriageAssistant' }],
          },
        },
      },
      V1RescuePlanDetail: {
        type: 'object',
        required: [
          'rescuePlanId',
          'disruptionId',
          'revision',
          'status',
          'plannerVersion',
          'createdAt',
          'updatedAt',
          'approvedBy',
          'decisionReason',
          'complete',
          'totalAffectedPallets',
          'coveredPallets',
          'candidates',
          'rejectedCandidates',
          'limitations',
          'affectedShipments',
          'assistant',
          'allocations',
        ],
        properties: {
          rescuePlanId: { type: 'string', format: 'uuid' },
          disruptionId: { type: 'string', format: 'uuid' },
          revision: { type: 'integer', minimum: 1 },
          status: { $ref: '#/components/schemas/RescuePlanStatus' },
          plannerVersion: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
          approvedBy: { type: 'string', nullable: true },
          decisionReason: { type: 'string', nullable: true },
          complete: { type: 'boolean' },
          totalAffectedPallets: { type: 'integer', minimum: 0 },
          coveredPallets: { type: 'integer', minimum: 0 },
          candidates: { type: 'array', items: { $ref: '#/components/schemas/RescueCandidate' } },
          rejectedCandidates: { type: 'array', items: { $ref: '#/components/schemas/RejectedCandidate' } },
          limitations: { type: 'array', items: { type: 'string' } },
          affectedShipments: {
            type: 'array',
            items: { $ref: '#/components/schemas/AffectedShipment' },
          },
          assistant: {
            nullable: true,
            allOf: [{ $ref: '#/components/schemas/TriageAssistant' }],
          },
          allocations: {
            type: 'array',
            items: { $ref: '#/components/schemas/RescuePlanAllocation' },
          },
        },
      },
      V1ApproveRescuePlanRequest: {
        type: 'object',
        additionalProperties: false,
        required: ['expectedRevision', 'dispatcher'],
        properties: {
          expectedRevision: { type: 'integer', minimum: 1 },
          dispatcher: { type: 'string', minLength: 1, maxLength: 100 },
        },
      },
      V1ExecuteRescuePlanRequest: {
        type: 'object',
        additionalProperties: false,
        required: ['expectedRevision', 'dispatcher'],
        properties: {
          expectedRevision: { type: 'integer', minimum: 1 },
          dispatcher: { type: 'string', minLength: 1, maxLength: 100 },
        },
      },
      V1RejectRescuePlanRequest: {
        type: 'object',
        additionalProperties: false,
        required: ['expectedRevision', 'dispatcher', 'reason'],
        properties: {
          expectedRevision: { type: 'integer', minimum: 1 },
          dispatcher: { type: 'string', minLength: 1, maxLength: 100 },
          reason: { type: 'string', minLength: 1, maxLength: 500 },
        },
      },
      RescueDecisionAllocation: {
        type: 'object',
        required: ['truckId', 'truckNumber', 'shipmentId', 'palletCount', 'status'],
        properties: {
          truckId: { type: 'string', format: 'uuid' },
          truckNumber: { type: 'string' },
          shipmentId: { type: 'string', format: 'uuid' },
          palletCount: { type: 'integer', minimum: 1 },
          status: { $ref: '#/components/schemas/RescueAllocationStatus' },
        },
      },
      V1ApproveRescuePlanResponse: {
        type: 'object',
        required: ['rescuePlanId', 'disruptionId', 'revision', 'status', 'approvedBy', 'allocations'],
        properties: {
          rescuePlanId: { type: 'string', format: 'uuid' },
          disruptionId: { type: 'string', format: 'uuid' },
          revision: { type: 'integer', minimum: 1 },
          status: { $ref: '#/components/schemas/RescuePlanStatus' },
          approvedBy: { type: 'string' },
          allocations: {
            type: 'array',
            items: { $ref: '#/components/schemas/RescueDecisionAllocation' },
          },
        },
      },
      V1ExecuteRescuePlanResponse: {
        type: 'object',
        required: ['rescuePlanId', 'disruptionId', 'revision', 'status', 'approvedBy', 'allocations'],
        properties: {
          rescuePlanId: { type: 'string', format: 'uuid' },
          disruptionId: { type: 'string', format: 'uuid' },
          revision: { type: 'integer', minimum: 1 },
          status: { $ref: '#/components/schemas/RescuePlanStatus' },
          approvedBy: { type: 'string' },
          allocations: {
            type: 'array',
            items: { $ref: '#/components/schemas/RescueDecisionAllocation' },
          },
        },
      },
      V1RejectRescuePlanResponse: {
        type: 'object',
        required: ['rescuePlanId', 'disruptionId', 'revision', 'status', 'dispatcher', 'reason', 'rejectedAt'],
        properties: {
          rescuePlanId: { type: 'string', format: 'uuid' },
          disruptionId: { type: 'string', format: 'uuid' },
          revision: { type: 'integer', minimum: 1 },
          status: { $ref: '#/components/schemas/RescuePlanStatus' },
          dispatcher: { type: 'string' },
          reason: { type: 'string' },
          rejectedAt: { type: 'string', format: 'date-time' },
        },
      },
      FlashSurgeRequest: {
        type: 'object',
        additionalProperties: false,
        properties: {
          attempts: { type: 'integer', minimum: 2, maximum: 20, default: 8 },
          palletCount: { type: 'integer', minimum: 1, maximum: 20, default: 1 },
          capacity: {
            type: 'integer',
            minimum: 1,
            maximum: 100,
            description: 'Optional synthetic truck capacity; must be smaller than attempts * palletCount.',
          },
        },
      },
      RetryStormRequest: {
        type: 'object',
        additionalProperties: false,
        properties: {
          attempts: { type: 'integer', minimum: 2, maximum: 20, default: 8 },
          palletCount: { type: 'integer', minimum: 1, maximum: 20, default: 1 },
        },
      },
      FlashSurgeResult: {
        type: 'object',
        required: [
          'simulationId',
          'scenario',
          'attempts',
          'succeeded',
          'conflicted',
          'failed',
          'capacity',
          'palletCount',
          'allocatedPallets',
          'oversold',
          'durationMs',
        ],
        properties: {
          simulationId: { type: 'string', format: 'uuid' },
          scenario: { type: 'string', enum: ['flash-surge'] },
          attempts: { type: 'integer', minimum: 2, maximum: 20 },
          succeeded: { type: 'integer', minimum: 0 },
          conflicted: { type: 'integer', minimum: 0 },
          failed: { type: 'integer', minimum: 0 },
          capacity: { type: 'integer', minimum: 1 },
          palletCount: { type: 'integer', minimum: 1 },
          allocatedPallets: { type: 'integer', minimum: 0 },
          oversold: { type: 'boolean' },
          durationMs: { type: 'number', minimum: 0 },
        },
      },
      RetryStormResult: {
        type: 'object',
        required: [
          'simulationId',
          'scenario',
          'attempts',
          'created',
          'replayed',
          'conflicted',
          'failed',
          'distinctBookingIds',
          'allocatedPallets',
          'idempotencyHeld',
          'durationMs',
        ],
        properties: {
          simulationId: { type: 'string', format: 'uuid' },
          scenario: { type: 'string', enum: ['retry-storm'] },
          attempts: { type: 'integer', minimum: 2, maximum: 20 },
          created: { type: 'integer', minimum: 0 },
          replayed: { type: 'integer', minimum: 0 },
          conflicted: { type: 'integer', minimum: 0 },
          failed: { type: 'integer', minimum: 0 },
          distinctBookingIds: { type: 'integer', minimum: 0 },
          allocatedPallets: { type: 'integer', minimum: 0 },
          idempotencyHeld: { type: 'boolean' },
          durationMs: { type: 'number', minimum: 0 },
        },
      },
    },
  },
} as const
