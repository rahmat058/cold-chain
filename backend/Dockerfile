FROM node:22-alpine AS dev
RUN apk add --no-cache openssl && corepack enable
WORKDIR /app
ENV NODE_ENV=development
COPY package.json pnpm-lock.yaml* pnpm-workspace.yaml ./
RUN pnpm install --no-frozen-lockfile
COPY . .
RUN pnpm prisma:generate
EXPOSE 4000
CMD ["sh", "-c", "pnpm prisma:generate && pnpm prisma:deploy && pnpm db:seed && pnpm dev"]

FROM node:22-alpine AS build
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml* pnpm-workspace.yaml ./
RUN pnpm install --no-frozen-lockfile
COPY . .
RUN pnpm prisma:generate && pnpm build

FROM node:22-alpine AS runtime
RUN apk add --no-cache openssl && corepack enable
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh
EXPOSE 4000
ENTRYPOINT ["./docker-entrypoint.sh"]
