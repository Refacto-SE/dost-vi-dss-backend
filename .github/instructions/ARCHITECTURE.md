# Architecture

## Tech Stack

- **Framework:** NestJS v11 + TypeScript
- **Database:** PostgreSQL + Prisma (`@prisma/adapter-pg`)
- **Auth:** Passport (local) + JWT
- **Storage:** Local `/uploads` (temporary files)

## Request Flow

```
Controller → Service → PrismaService → PostgreSQL → DTO Response
```

## Module Structure

```
src/module-name/
├── module.ts, controller.ts, service.ts, *.spec.ts
├── dto/              # Input/output validation
├── services/         # Sub-services
├── repositories/     # Data access (Prisma)
├── validators/       # Business rules
├── mappers/          # DTO transformations
├── interfaces/       # Type definitions
├── constants/        # Module constants
└── docs/             # Swagger docs
```

## Key Rules

- ✅ Inject `PrismaService` for DB access
- ✅ Use `ConfigService` for env vars
- ✅ DTOs live in consuming module
- ✅ Use transactions for multi-step operations
- ✅ Throw NestJS exceptions (`NotFoundException`, etc.)
- ❌ Never instantiate raw `PrismaClient` or `Pool`
- ❌ Never edit `src/generated/prisma/`
