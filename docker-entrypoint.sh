#!/bin/sh
set -e

echo "🚀 Starting application deployment..."

# Run migrations
echo "📦 Running database migrations..."
npx prisma migrate deploy

# Seed sections (static data)
echo "🌱 Seeding sections..."
npm run db:seed:sections

# Start the application
echo "✅ Starting NestJS application..."
exec node dist/main.js
