# Copilot Instructions for dost-vi-dss-backend

Quick navigation to organized instruction guides.

## 📖 Documentation

| Guide                                           | Purpose                                                |
| ----------------------------------------------- | ------------------------------------------------------ |
| [ARCHITECTURE.md](instructions/ARCHITECTURE.md) | Tech stack, request flow, module structure             |
| [MODULES.md](instructions/MODULES.md)           | Per-module breakdown (auth, project, evaluation, etc.) |
| [DATABASE.md](instructions/DATABASE.md)         | Schema, enums, migrations, common patterns             |
| [CONVENTIONS.md](instructions/CONVENTIONS.md)   | Code style, DTOs, error handling, logging              |
| [API.md](instructions/API.md)                   | All endpoints with complete flow examples              |
| [COMMON-TASKS.md](instructions/COMMON-TASKS.md) | How-to guides (create feature, add field, etc.)        |
| [ENVIRONMENT.md](instructions/ENVIRONMENT.md)   | Env vars, config, file storage                         |

## ⚡ Quick Facts

- **Framework:** NestJS v11 + TypeScript
- **Database:** PostgreSQL via Prisma + PG adapter
- **Auth:** Passport local + JWT (users in-memory)
- **File Storage:** Local `/uploads` folder (temporary)
- **ML Service:** External endpoint (mock fallback in dev)
- **Global Setup:** ConfigModule + ValidationPipe (whitelist mode) in `main.ts`

## 🎯 Key Rules

| ✅ Do                                | ❌ Don't                                 |
| ------------------------------------ | ---------------------------------------- |
| Inject `PrismaService` for DB access | Instantiate raw `PrismaClient` or `Pool` |
| Use `ConfigService` for env vars     | Hardcode config values                   |
| Validate via DTO + class-validator   | Manual validation in controller          |
| Throw NestJS exceptions              | Throw generic `Error`                    |
| Keep DTOs in module folders          | Create shared DTO libraries              |
| Store JSON as string, parse on read  | Store raw objects in JSON fields         |
| Use transactions for multi-step ops  | Let partial writes happen                |
| Enable auth guards consistently      | Mix protected/unprotected patterns       |

## 📍 Module Locations

| Module               | Purpose             | Location                 |
| -------------------- | ------------------- | ------------------------ |
| **Auth**             | Login, JWT, guards  | `src/auth/`              |
| **Users**            | User storage        | `src/users/` (in-memory) |
| **Project Proposal** | Project CRUD        | `src/project-proposal/`  |
| **File Handling**    | Upload/download     | `src/file-handling/`     |
| **Evaluation**       | ML scoring workflow | `src/evaluation/`        |
| **Analytics**        | Reporting           | `src/analytics/`         |
| **ML Client**        | ML service comms    | `src/ml-client/`         |

## 🚀 Common Commands

```bash
npm run start:dev           # Dev with hot-reload
npm run build              # Production build
npm test                   # Unit tests
npm run test:e2e           # End-to-end tests
npm run db:migrate         # Create + apply migrations
npm run db:reset           # Reset DB (dev only)
npm run db:generate        # Regenerate Prisma client
```

## 🔍 Key Files

- **Entry:** [src/main.ts](../src/main.ts) — global setup
- **App shell:** [src/app.module.ts](../src/app.module.ts) — module wiring
- **DB access:** [src/prisma/prisma.service.ts](../src/prisma/prisma.service.ts) — connection pool
- **Schema:** [prisma/schema.prisma](../prisma/schema.prisma) — data model
- **Generated client:** [src/generated/prisma/](../src/generated/prisma/) — auto-generated (DO NOT EDIT)

## ⚠️ Important Notes

- Auth guards are mostly commented—keep consistency when toggling
- Users are hardcoded in-memory (not in database)
- ML service failures return mocks in dev, throw in production
- Generated Prisma client must never be edited manually
- Always regenerate after schema changes: `npm run db:migrate`
- File storage is temporary in `/uploads` (no database storage); files auto-deleted after evaluation
