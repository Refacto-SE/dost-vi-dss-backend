# Environment & Configuration

## Environment Variables

### Required Variables

```bash
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/dost_vi_dss_backend

# Authentication
JWT_ACCESS_SECRET=your-super-access-secret-jwt-key
JWT_REFRESH_SECRET=your-super-refresh-secret-jwt-key

# Server
PORT=4000

# ML Service (optional)
ML_SERVICE_URL=http://localhost:8000

# Node Environment
NODE_ENV=development
```

### .env File Setup

```bash
# Copy template
cp .env.example .env

# Edit with your values
nano .env
```

## Environment by Deployment

### Development

```bash
NODE_ENV=development
DATABASE_URL=postgresql://user:pass@localhost:5432/dost_vi_dss_backend_dev
JWT_ACCESS_SECRET=dev-access-secret-key
JWT_REFRESH_SECRET=dev-refresh-secret-key

ML_SERVICE_URL=http://localhost:8000
PORT=4000
```

**Behavior:**

- ML service failures return mock responses instead of throwing
- Database migrations auto-apply
- Hot-reload enabled with `npm run start:dev`

### Production

```bash
NODE_ENV=production
DATABASE_URL=postgresql://user:pass@prod-db:5432/dost_vi_dss_backend
JWT_ACCESS_SECRET=<generate-strong-access-secret>
JWT_REFRESH_SECRET=<generate-strong-refresh-secret>
ML_SERVICE_URL=https://ml-api.internal:8000
PORT=8080
```

**Behavior:**

- ML service failures throw exceptions (no fallback)
- All validations enforced strictly
- No debug endpoints available
- File uploads cached/archived

## Configuration Access

### In Services

```typescript
import { ConfigService } from "@nestjs/config";

@Injectable()
export class MyService {
  constructor(private configService: ConfigService) {}

  async doSomething() {
    const dbUrl = this.configService.get<string>("DATABASE_URL");
    const jwtAccessSecret = this.configService.get<string>("JWT_ACCESS_SECRET");
    const jwtRefreshSecret =
      this.configService.get<string>("JWT_REFRESH_SECRET");
    const port = this.configService.get<number>("PORT");
    const isDev = this.configService.get<string>("NODE_ENV") === "development";
  }
}
```

### In Controllers

```typescript
import { ConfigService } from "@nestjs/config";

@Controller("config")
export class ConfigController {
  constructor(private configService: ConfigService) {}

  @Get("debug")
  debugConfig() {
    return {
      database: this.configService.get<string>("DATABASE_URL"),
      port: this.configService.get<number>("PORT"),
    };
  }
}
```

## Key Configuration Features

### Variable Expansion

ConfigModule has `expandVariables: true`, so you can reference other vars:

```bash
# .env
BASE_URL=http://localhost:3000
API_URL=${BASE_URL}/api
```

### Validation

Use `class-validator` for runtime config validation:

```typescript
import { IsString, IsNumber, IsEnum } from "class-validator";

class EnvConfig {
  @IsString()
  DATABASE_URL: string;

  @IsString()
  JWT_ACCESS_SECRET: string;

  @IsString()
  JWT_REFRESH_SECRET: string;

  @IsNumber()
  PORT: number;

  @IsEnum(["development", "production"])
  NODE_ENV: string;
}

export function validateEnv(config: Record<string, unknown>) {
  const validatedConfig = plainToInstance(EnvConfig, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validatedConfig);
  if (errors.length > 0) {
    throw new Error(`Config validation failed: ${errors}`);
  }

  return validatedConfig;
}
```

## Secrets Management

### Local Development

1. Store secrets in `.env` (file is gitignored)
2. Never commit `.env` to git
3. Share `.env.example` with placeholder values

### Docker/Container

```bash
# Pass secrets as environment variables
docker run -e DATABASE_URL="..." -e JWT_ACCESS_SECRET="..." -e JWT_REFRESH_SECRET="..." app
```

### Cloud Deployment (AWS/GCP)

- Use Secret Manager services
- Configure in deployment pipeline
- Reference in deployment configs

## File Storage Configuration

### Local Development

Files stored in `/uploads` folder (relative to project root)

```typescript
const uploadPath = path.join(process.cwd(), "uploads");
fs.writeFileSync(path.join(uploadPath, filename), fileBuffer);
```

### Docker/Production

Mount volume or use cloud storage:

```dockerfile
# Dockerfile
VOLUME ["/app/uploads"]
```

Or configure S3:

```typescript
// Future: Store in S3 instead of local filesystem
const s3 = new AWS.S3();
await s3
  .putObject({
    Bucket: "uploads-bucket",
    Key: filename,
    Body: fileBuffer,
  })
  .promise();
```

### Future: Cloud Storage (pending provider)

- Current default is local `/uploads`. Plan to switch to a cloud bucket once a provider is chosen (e.g., S3, GCS, Azure Blob).
- Add env placeholders when selected, e.g., `STORAGE_PROVIDER`, `STORAGE_BUCKET`, `STORAGE_REGION`, `STORAGE_ENDPOINT`, `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY`.
- Keep the API surface compatible: services should write through a storage abstraction so we can swap local FS for cloud without changing controllers.

## Database Connection Pooling

### Prisma with PG Adapter

Connection pool configured automatically via `DATABASE_URL`:

```typescript
// src/prisma/prisma.service.ts
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Default: max 10 connections
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});
```

### Tuning Pool Size

For high-traffic apps, adjust in connection string:

```bash
DATABASE_URL=postgresql://user:pass@host/db?max_pool_size=20
```

## Health Checks

### Database Health

```
GET /health
Response: {
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-01-09T..."
}
```

### ML Service Health

```
GET /health/ml-service
Response: {
  "status": "ok",
  "url": "http://localhost:8000"
}
```

## Logging Configuration

### Current Logger

Uses NestJS built-in `Logger`:

```typescript
private readonly logger = new Logger(ServiceName.name);

this.logger.log('Operation started');
this.logger.warn('Warning message');
this.logger.error('Error occurred', error.stack);
this.logger.debug('Debug info');
```

### Future: Winston/Pino

Consider adding structured logging for production:

```bash
npm install winston nest-winston
```

## Performance Tuning

### Database Query Optimization

- Use `select` instead of `include` when you don't need relations
- Use pagination (`take`/`skip`) for large result sets
- Create indices on frequently filtered columns

### API Response Caching

- Consider caching evaluated projects (they're immutable)
- Use Redis for ML response caching

### File Upload Optimization

- Validate file type early
- Use streams for large files
- Compress before storage
