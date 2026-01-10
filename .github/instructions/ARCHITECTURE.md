# Architecture Overview

## Tech Stack

- **Framework:** NestJS v11
- **Language:** TypeScript
- **Database:** PostgreSQL
- **ORM:** Prisma with `@prisma/adapter-pg`
- **Authentication:** Passport (local) + JWT
- **File Storage:** Local filesystem (`/uploads`)

## High-Level Flow

```
HTTP Request
    ↓
Controller (route handler)
    ↓
Service (business logic)
    ↓
Prisma Service (database access)
    ↓
PostgreSQL
    ↓
Response (DTO format)
```

## Key Service Entry Points

| Service                  | Purpose                                  | Location                                           |
| ------------------------ | ---------------------------------------- | -------------------------------------------------- |
| `PrismaService`          | Database connection pool, all DB queries | `src/prisma/prisma.service.ts`                     |
| `MLClientService`        | Communicates with ML service             | `src/ml-client/ml-client.service.ts`               |
| `FileHandlingService`    | File upload/retrieval/validation         | `src/file-handling/file-handling.service.ts`       |
| `ProjectProposalService` | Project CRUD and ML data writes          | `src/project-proposal/project-proposal.service.ts` |
| `EvaluationService`      | Orchestrates entire evaluation workflow  | `src/evaluation/evaluation.service.ts`             |
| `AnalyticsService`       | Query and format evaluation results      | `src/analytics/analytics.service.ts`               |

## Data Access Pattern

**Always use `PrismaService`—never instantiate raw `pg` clients.**

```typescript
// ✅ Correct
async constructor(private prisma: PrismaService) {}
const project = await this.prisma.project.findUnique({ where: { id } });

// ❌ Wrong
const pool = new Pool({ connectionString });
```

## Module Boundaries

| Module             | Responsibility                   | Key Routes                            |
| ------------------ | -------------------------------- | ------------------------------------- |
| `auth`             | Login, JWT token generation      | `POST /auth/login`                    |
| `users`            | User storage (in-memory for now) | —                                     |
| `project-proposal` | Project CRUD                     | `GET/POST /project-proposals`         |
| `file-handling`    | File upload/download             | `POST/GET /projects/:projectId/files` |
| `evaluation`       | Scoring workflow + ML calls      | `POST /projects/:projectId/evaluate`  |
| `analytics`        | Reporting endpoints              | `GET /analytics/*`                    |
| `ml-client`        | ML service communication         | (internal, no direct routes)          |

## Request Validation Pipeline

1. **Global ValidationPipe** (in `main.ts`)
   - Whitelist mode: Only accept fields defined in DTO
   - Forbid non-whitelisted fields
   - Auto-transform types (string → number, etc.)

2. **DTO Validation** (per endpoint)
   - Class-validator decorators on DTO fields
   - Runs before controller method

```typescript
// src/evaluation/dto/create-evaluation.dto.ts
export class CreateEvaluationDto {
  @IsUUID()
  project_id: string;

  @IsUUID()
  evaluator_id: string;
}
```

## Error Handling

Use NestJS built-in exceptions:

```typescript
import {
  BadRequestException,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";

throw new NotFoundException(`Project ${id} not found`);
throw new BadRequestException("Invalid file type");
throw new ConflictException("Email already in use");
```

These automatically return proper HTTP status codes and error format.
