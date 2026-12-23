# Template: router

Path: `backend/src/features/<feature>/<feature>.router.ts`

Router wires paths to controller handlers only. No validation, business logic, Prisma calls or response envelopes here.

```ts
import { Router } from "express";
import * as controller from "./<feature>.controller.js";

export const <feature>Router = Router();

<feature>Router.get("/", controller.list);
<feature>Router.get("/:id", controller.getById);
<feature>Router.post("/", controller.create);
<feature>Router.patch("/:id", controller.update);
```

## Rules

- Paths must match `skills/api-spec-writer/API.md` exactly; mount under `/api/v1` in `backend/src/app.ts` (unless health).
- Put static paths before `/:id` param routes; validate param UUIDs in controller/validation.
- Export one router per feature and import it in `app.ts`.
- Use controller functions only; never write inline handlers in the router.
- Keep `/health` and `/health/ready` working; never break existing mounted routers.

## Mount example

```ts
// backend/src/app.ts
apiRouter.use('/trucks', trucksRouter)
apiRouter.use('/bookings', bookingsRouter)
apiRouter.use('/emergencies', emergenciesRouter)
apiRouter.use('/audit-logs', auditRouter)
apiRouter.use('/dashboard', dashboardRouter)
// rescueRouter declares absolute paths inside the router (/emergencies/:emergencyId/plan,
// /emergencies/:emergencyId/plans, /rescue-plans/:rescuePlanId, ...), so mount it at '/'.
apiRouter.use('/', rescueRouter)
```

Check the actual mounted paths in `backend/src/app.ts` before adding or renaming a router; docs and code must agree.
