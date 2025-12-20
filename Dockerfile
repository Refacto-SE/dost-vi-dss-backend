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

# Generate Prisma Client with dummy DATABASE_URL
RUN DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy" npx prisma generate

# Copy source code
COPY tsconfig.json ./
COPY nest-cli.json ./
COPY src ./src

# Build TypeScript (this will compile to dist/src and copy generated files)
RUN npm run build

# Production stage
FROM node:22-alpine

RUN apk add --no-cache openssl

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install ONLY production dependencies and skip prepare scripts (husky)
RUN npm ci --omit=dev --ignore-scripts

# Copy Prisma files (needed for runtime)
COPY prisma ./prisma
COPY prisma.config.ts ./

# Copy the ENTIRE dist folder from builder
# This includes dist/src/generated with all the internal/ and models/ folders
COPY --from=builder /app/dist ./dist

ENV NODE_ENV=production
ENV PORT=4000

EXPOSE 4000

CMD ["node", "dist/src/main.js"]