# Code Conventions

## Key Patterns

```typescript
// DTOs: class-validator decorators
export class CreateProjectDto {
  @IsString() @IsNotEmpty()
  project_title: string;

  @IsNumber()
  budget: number;
}

// Services: Dependency Injection
@Injectable()
export class MyService {
  constructor(
    private prisma: PrismaService,
    private configService: ConfigService
  ) {}
}

// Error Handling: NestJS exceptions
throw new NotFoundException(`Project ${id} not found`);
throw new BadRequestException('Invalid file type');
throw new ConflictException('Email already exists');

// Logging: NestJS Logger
private readonly logger = new Logger(MyService.name);
this.logger.log('Operation started');
this.logger.error('Failed', error.stack);

// Transactions: Multi-step operations
await this.prisma.$transaction(async (tx) => {
  const project = await tx.project.create({ data });
  await tx.project_section.create({ data });
  return project;
});
```

## Import Rules

- Use `@/` path alias (`@/auth`, `@/prisma`)
- Relative imports only for same-folder files (`./helper`)

## DTO Placement

DTOs live in **consuming module**, not shared library.

## What NOT to Do

| ❌ Don't                     | ✅ Do                                |
| ---------------------------- | ------------------------------------ |
| Instantiate `PrismaClient`   | Inject `PrismaService`               |
| Hardcode config              | Use `ConfigService`                  |
| Validate in controller       | Use DTO + class-validator            |
| Throw generic `Error`        | Throw NestJS exceptions              |
| Edit `src/generated/prisma/` | Regenerate via `npm run db:generate` |
