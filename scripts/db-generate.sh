#!/bin/bash
# Helper script to generate Prisma client with proper environment loading

set -e

# Check if .env file exists (optional for generate, but good to check)
if [ ! -f .env ]; then
    echo "⚠️  Warning: .env file not found (optional for generate)"
fi

# Load .env file and run Prisma generate
export $(cat .env 2>/dev/null | grep -v '^#' | xargs)
npx prisma generate --schema=prisma/schema.prisma

