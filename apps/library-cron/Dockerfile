# Library Cron Service Dockerfile
FROM node:20-alpine AS base

# Install dependencies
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

# Build application
FROM prisma AS builder
WORKDIR /app

# Copy source code
COPY . .

# Build library-cron
RUN npx nx build library-cron

# Production image
FROM base AS runner
WORKDIR /app

RUN apk add --no-cache openssl

ENV NODE_ENV=production

# Create non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nodejs

# Copy built application and dependencies
COPY --from=deps --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --from=prisma --chown=nodejs:nodejs /app/libs/database-client/src/.generated ./libs/database-client/src/.generated
COPY --from=builder --chown=nodejs:nodejs /app/dist/apps/library-cron ./dist/apps/library-cron
COPY --from=builder --chown=nodejs:nodejs /app/dist/libs ./dist/libs
COPY --chown=nodejs:nodejs package.json ./
COPY --chown=nodejs:nodejs prisma ./prisma

USER nodejs

EXPOSE 3004

CMD ["node", "dist/apps/library-cron/main.js"]

