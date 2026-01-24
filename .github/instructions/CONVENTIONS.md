# Code Conventions & Patterns

## Folder Structure per Module

```
src/module-name/
├── module-name.module.ts          (wires providers/imports)
├── module-name.controller.ts      (routes)
├── module-name.service.ts         (business logic)
├── module-name.service.spec.ts    (unit tests)
├── dto/
│   ├── create-*.dto.ts            (input validation)
│   ├── update-*.dto.ts
│   └── *-response.dto.ts          (output formatting)
├── entities/                      (optional: DB models)
├── services/                      (sub-services)
├── repositories/                  (data access patterns)
├── validators/                    (reusable validation logic)
├── mappers/                       (DTO ↔ entity conversions)
└── interfaces/                    (TypeScript contracts)
```

## Imports

- Use the `@` path alias for internal modules (`@/auth/...`, `@/prisma/...`, etc.) instead of deep relative paths.
- Relative imports are acceptable only for same-folder references (e.g., `./helper` when no alias makes sense).

## DTO Placement

**Rule:** DTOs live in the **consuming module**, not in a shared library.

### Example: Evaluation Module

```typescript
// src/evaluation/dto/create-evaluation.dto.ts
export class CreateEvaluationDto {
  @IsUUID()
  project_id: string;

  @IsUUID()
  evaluator_id: string;
}

// src/evaluation/dto/evaluation-response.dto.ts
export class EvaluationResponseDto {
  id: string;
  project_id: string;
  success_score: number;
  evaluated_at: Date;
  explanation: ExplanationDto;
  recommendation: RecommendationDto;
}
```

### DTO Validation

Use `class-validator` decorators:

```typescript
import {
  IsUUID,
  IsString,
  IsNumber,
  IsEnum,
  IsNotEmpty,
} from "class-validator";

export class CreateProjectDto {
  @IsString()
  @IsNotEmpty()
  project_title: string;

  @IsNumber()
  budget: number;

  @IsEnum(["Agriculture", "Tech", "Healthcare"])
  sector: string;

  @IsUUID()
  proponent_id: string;
}
```

## Service Structure

### Single Responsibility

```typescript
// ✅ Good: Each service has one job
@Injectable()
export class EvaluationService {
  // Orchestrates workflow (delegates to sub-services)
}

@Injectable()
export class EvaluationStorageService {
  // Only handles: create evaluation + explanation + recommendation
}

// ❌ Avoid: Doing too much
@Injectable()
export class EvaluationService {
  // Shouldn't also be querying analytics, validating files, etc.
}
```

### Dependency Injection

Always inject dependencies in constructor:

```typescript
@Injectable()
export class ProjectProposalService {
  constructor(
    private prisma: PrismaService,
    private fileService: FileHandlingService,
    private mlClient: MLClientService,
  ) {}

  async create(dto: CreateProjectDto) {
    // Use injected services
    const project = await this.prisma.project.create({ ... });
    return project;
  }
}
```

## Error Handling

### Use NestJS Exceptions

```typescript
import {
  NotFoundException,
  BadRequestException,
  ConflictException,
  UnauthorizedException,
  ForbiddenException,
} from "@nestjs/common";

// Not found
throw new NotFoundException(`Project ${id} not found`);

// Invalid input
throw new BadRequestException("File size exceeds 10MB");

// Already exists
throw new ConflictException("Email already registered");

// Auth failure
throw new UnauthorizedException("Invalid credentials");

// Permission denied
throw new ForbiddenException("You cannot delete other users");
```

### Validation in Services

```typescript
async getProject(id: string) {
  // Validate input early
  if (!id || !isValidUUID(id)) {
    throw new BadRequestException('Invalid project ID');
  }

  // Query
  const project = await this.prisma.project.findUnique({ where: { id } });

  if (!project) {
    throw new NotFoundException(`Project ${id} not found`);
  }

  return project;
}
```

## Logging

Use NestJS Logger:

```typescript
import { Logger } from "@nestjs/common";

@Injectable()
export class MyService {
  private readonly logger = new Logger(MyService.name);

  async doSomething() {
    this.logger.log("Starting operation");
    this.logger.warn("This might be a problem");
    this.logger.error("Something failed", error.stack);
  }
}
```

## Transaction Pattern

```typescript
// Wrap related operations in a transaction
async createProjectWithSections(projectData, sectionIds) {
  return await this.prisma.$transaction(async (tx) => {
    const project = await tx.project.create({ data: projectData });

    for (const sectionId of sectionIds) {
      await tx.project_section.create({
        data: { project_id: project.id, section_id: sectionId }
      });
    }

    return project;
  });
}
```

## Module Imports

Each module declares its own providers/imports:

```typescript
@Module({
  imports: [PrismaModule, FileHandlingModule], // ← external modules
  controllers: [ProjectProposalController],
  providers: [ProjectProposalService, ProjectProposalRepository],
  exports: [ProjectProposalService], // ← so other modules can use
})
export class ProjectProposalModule {}
```

## Global Patterns Already in Place

| Pattern           | Location                          | Usage                                               |
| ----------------- | --------------------------------- | --------------------------------------------------- |
| ValidationPipe    | `main.ts`                         | Whitelist + forbid non-whitelisted + auto-transform |
| ConfigModule      | `app.module.ts`                   | Access env vars via `ConfigService`                 |
| PrismaService     | `prisma/prisma.service.ts`        | Single DB pool for entire app                       |
| Logger Middleware | `middleware/logger.middleware.ts` | Currently targets `cats` route only                 |

## What NOT to Do

| ❌ Don't                            | ✅ Do                                          |
| ----------------------------------- | ---------------------------------------------- |
| Instantiate `PrismaClient` directly | Inject `PrismaService`                         |
| Hardcode config values              | Use `ConfigService`                            |
| Validate manually in controller     | Use DTO + class-validator                      |
| Mix business logic in controller    | Put logic in service, controller calls service |
| Throw generic `Error`               | Throw NestJS exceptions                        |
| Create raw `pg.Pool`                | Use `PrismaService` connection pool            |
| Store secrets in code               | Use `.env` file + `ConfigService`              |
| Edit `src/generated/prisma/`        | Regenerate via `npm run db:generate`           |
