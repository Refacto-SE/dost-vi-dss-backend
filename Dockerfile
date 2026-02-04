# Use Alpine for smaller image size
FROM node:22-alpine AS builder

# Install OpenSSL (required by Prisma)
RUN apk add --no-cache openssl

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install ALL dependencies (including devDependencies for build)
RUN npm ci

# Copy Prisma files and config
COPY prisma ./prisma
COPY prisma.config.ts ./

# Generate Prisma Client - this creates it at /app/generated/prisma
RUN DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy" npx prisma generate

# Copy source code
COPY tsconfig.json ./
COPY nest-cli.json ./
COPY src ./src

# Build TypeScript (compiles src/ to dist/)
RUN npm run build

# Compile seed script separately for production use
RUN npx tsc prisma/seed-sections.ts --outDir dist/prisma --skipLibCheck --esModuleInterop --resolveJsonModule --module commonjs

# Production stage
FROM node:22-alpine

RUN apk add --no-cache openssl

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install ONLY production dependencies
RUN npm ci --omit=dev --ignore-scripts

# Copy Prisma files
COPY prisma ./prisma
COPY prisma.config.ts ./

# Copy compiled seed script for production
COPY --from=builder /app/dist/prisma ./dist/prisma

# Copy built application
COPY --from=builder /app/dist ./dist

# Copy the RAW generated folder (not compiled)
COPY --from=builder /app/src/generated ./dist/generated

# Copy entrypoint script
COPY docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh

# Create uploads directory for file storage
RUN mkdir -p /app/uploads && chmod 755 /app/uploads

ENV NODE_ENV=production
ENV PORT=4000

EXPOSE 4000

# Define volume for persistent file uploads
VOLUME ["/app/uploads"]

CMD ["./docker-entrypoint.sh"]