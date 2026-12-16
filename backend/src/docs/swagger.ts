import type { Express } from "express";
import swaggerUi from "swagger-ui-express";
import { openApiDocument } from "./openapi.js";

export const mountSwaggerDocs = (app: Express): void => {
  app.get("/api-docs.json", (_req, res) => {
    res.json(openApiDocument);
  });

  app.use(
    "/api-docs",
    ...swaggerUi.serve,
    swaggerUi.setup(openApiDocument, {
      customSiteTitle: "ColdChain Pro API Docs",
      swaggerOptions: {
        validatorUrl: null,
        docExpansion: "list",
        filter: true,
      },
    }),
  );
};
