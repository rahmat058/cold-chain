import { asyncHandler } from '../../shared/async.js'
import { sendSuccess } from '../../shared/http.js'
import { requestQuery } from '../../shared/request.js'
import * as service from './audit.service.js'
import { listAuditLogsQuerySchema } from './audit.validation.js'
import type { AuditListFilters } from './audit.types.js'

export const list = asyncHandler(async (req, res) => {
  const filters = listAuditLogsQuerySchema.parse(requestQuery(req)) as AuditListFilters
  const result = await service.listAuditLogs(filters)
  sendSuccess(res, result.data, { ...result.meta })
})
