#!/bin/bash
# Helper script to run Prisma migrations with proper environment loading

set -e

# Check if .env file exists
if [ ! -f .env ]; then
    echo "❌ Error: .env file not found!"
    echo ""
    echo "Please create a .env file from env.example:"
    echo "  cp env.example .env"
    echo ""
    echo "Then edit .env and set your DATABASE_URL"
    exit 1
fi

# Load .env file and run Prisma migrate
export $(cat .env | grep -v '^#' | xargs)
npx prisma migrate dev --schema=prisma/schema.prisma

