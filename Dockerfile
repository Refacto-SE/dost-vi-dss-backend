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
RUN DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy" DIRECT_URL="postgresql://dummy:dummy@localhost:5432/dummy" npx prisma generate

# Copy source code
COPY tsconfig.json ./
COPY nest-cli.json ./
COPY src ./src

# Build TypeScript (compiles src/ to dist/)
RUN npm run build

# Production stage
FROM node:22-alpine

RUN apk add --no-cache openssl && \
    addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nestjs

WORKDIR /app

# Copy package files and prisma schema so postinstall scripts have everything they need
COPY package*.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./

# Install ONLY production dependencies WITH --ignore-scripts to bypass husky gracefully
RUN npm ci --omit=dev --ignore-scripts

# Explicitly install the Prisma CLI in the production image so `migrate deploy` works without downloading at runtime.
# We do not use --ignore-scripts here so Prisma can successfully download its engine binaries as root.
RUN npm install prisma@^7.2.0 --no-save


# Copy built application
COPY --from=builder /app/dist ./dist

# Copy the RAW generated folder (not compiled)
COPY --from=builder /app/src/generated ./dist/generated

# Create uploads directory for file storage
RUN mkdir -p /app/uploads && chown -R nestjs:nodejs /app/uploads

ENV NODE_ENV=production
ENV PORT=4000

EXPOSE 4000

# Define volume for persistent file uploads
VOLUME ["/app/uploads"]

# Run as non-root user for security
USER nestjs

CMD ["node", "dist/main.js"]