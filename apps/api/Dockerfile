FROM node:20-bookworm-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

FROM base AS builder
WORKDIR /app

COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json apps/api/package.json
COPY packages/shared/package.json packages/shared/package.json

RUN pnpm install --filter @tagvault/api... --filter @tagvault/shared... --production=false

COPY . .
RUN pnpm --filter @tagvault/shared build
RUN pnpm --filter @tagvault/api build
RUN pnpm --filter @tagvault/api deploy --prod /app/output

FROM node:20-bookworm-slim AS runner
ENV NODE_ENV=production
WORKDIR /app
COPY --from=builder /app/output ./
EXPOSE 4000
CMD ["node", "dist/index.js"]
