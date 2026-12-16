import { asyncHandler } from "../../shared/async.js";
import { sendSuccess } from "../../shared/http.js";
import * as service from "./dashboard.service.js";

export const overview = asyncHandler(async (_req, res) => {
  const result = await service.getOverview();
  sendSuccess(res, result);
});
