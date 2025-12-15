# Stage 1: Build the NestJS app
FROM node:20-alpine AS builder

# Set working directory inside container
WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install

# Copy source code into container
COPY . .

# Build the app
RUN npm run build

# Stage 2: Production image
FROM node:20-alpine

# Set working directory inside container
WORKDIR /app

# Copy built files and production dependencies from builder
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules

# Set environment variables
ENV NODE_ENV=production
ENV PORT=4000

# Expose port for backend service
EXPOSE 4000

# Run the backend
CMD ["node", "dist/main.js"]
