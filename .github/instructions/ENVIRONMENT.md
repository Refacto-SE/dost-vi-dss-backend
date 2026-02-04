# Environment

## Required Variables

```bash
DATABASE_URL=postgresql://user:password@localhost:5432/dost_vi_dss_backend
JWT_ACCESS_SECRET=your-access-secret
JWT_REFRESH_SECRET=your-refresh-secret
PORT=4000
ML_SERVICE_URL=http://localhost:8000
NODE_ENV=development
```

## Setup

```bash
cp .env.example .env
# Edit with your values
```

## Dev vs Production

- **Dev:** ML failures return mocks, hot-reload enabled
- **Prod:** ML failures throw errors, strict validation

## Usage

```typescript
// Inject ConfigService
constructor(private configService: ConfigService) {}

// Access vars
const dbUrl = this.configService.get<string>('DATABASE_URL');
const isDev = this.configService.get('NODE_ENV') === 'development';
```

## File Storage

- **Location:** `/uploads` (temporary, auto-deleted after evaluation)
- **Docker:** Use volume mount `-v dost-vi-uploads:/app/uploads`

## Health Checks

```
GET /health              # Database health
GET /health/ml-service   # ML service health
```
