# Multi-stage build for Nx monorepo services
FROM node:20-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat python3 make g++ openssl openssl-dev
WORKDIR /app

# Copy package files
COPY package.json package-lock.json* ./
COPY nx.json ./
COPY tsconfig.base.json ./

# Install dependencies
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

# Generate Prisma Client
FROM deps AS prisma
COPY prisma ./prisma
COPY libs/database-client ./libs/database-client
RUN npx prisma generate --schema=prisma/schema.prisma

# Production image for db-migrate service
FROM base AS runner
RUN apk add --no-cache openssl
WORKDIR /app

ENV NODE_ENV=production

# Create non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nodejs

# Copy dependencies and Prisma client
COPY --from=deps --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --from=prisma --chown=nodejs:nodejs /app/libs/database-client/src/.generated ./libs/database-client/src/.generated
COPY --chown=nodejs:nodejs package.json ./
COPY --chown=nodejs:nodejs prisma ./prisma

USER nodejs

# Default command (can be overridden in docker-compose)
CMD ["node", "--version"]

