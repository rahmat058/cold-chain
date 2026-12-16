import { buildApp } from "./app.js";
import { bootstrap } from "./bootstrap/index.js";
import { registerGracefulShutdown } from "./bootstrap/shutdown.js";

const { env, logger } = await bootstrap();
const app = buildApp();

const server = app.listen(env.port, "0.0.0.0", () => {
  logger.info(`Server listening on http://localhost:${env.port}`);
});

registerGracefulShutdown(server);
