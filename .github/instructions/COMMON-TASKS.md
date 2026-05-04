# Common Tasks

## Create Feature

1. **DTO:** Create input/output DTOs with class-validator decorators
2. **Service:** Add method with Prisma queries
3. **Controller:** Add route that calls service
4. **Module:** Register controller + service
5. **App Module:** Import new module if needed

## Add Database Field

1. Update `prisma/schema.prisma`
2. Run `npm run db:migrate` (names migration, applies it)
3. Update DTOs if exposed via API
4. Update service queries

## Query Patterns

```typescript
// Relations
await this.prisma.project.findUnique({
  where: { id },
  include: { proponent: true, meta_evaluation: true },
});

// Pagination
await this.prisma.project.findMany({
  take: limit,
  skip: offset,
  orderBy: { created_at: "desc" },
});
```

## File Operations

```typescript
// Upload: Validate size ≤100MB, PDF/DOCX only
// Store: /uploads/timestamp_filename
// Return: storage_path for ML evaluation
// Cleanup: Auto-delete after evaluation
```

## Run Tests

```bash
npm test           # Unit tests
npm run test:e2e   # End-to-end tests
```
