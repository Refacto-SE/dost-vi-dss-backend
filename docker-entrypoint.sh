#!/bin/sh
set -e

echo "🚀 Starting application deployment..."

# Run migrations
echo "📦 Running database migrations..."
npx prisma migrate deploy

# Seed sections (static data) - use compiled version in production
echo "🌱 Seeding sections..."
if [ -f "dist/prisma/seed-sections.js" ]; then
  node dist/prisma/seed-sections.js
else
  echo "⚠️  Seed script not found, skipping seeding..."
fi

# Start the application
echo "✅ Starting NestJS application..."
exec node dist/main.js
