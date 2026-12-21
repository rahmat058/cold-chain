import { asyncHandler } from '../../shared/async.js'
import { sendSuccess } from '../../shared/http.js'
import { requestQuery } from '../../shared/request.js'
import * as service from './search.service.js'
import { searchQuerySchema } from './search.validation.js'
import type { SearchQuery } from './search.types.js'

export const search = asyncHandler(async (req, res) => {
  const { q } = searchQuerySchema.parse(requestQuery(req)) as SearchQuery
  const result = await service.searchGlobal(q)
  sendSuccess(res, result)
})
