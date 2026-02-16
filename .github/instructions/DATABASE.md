# Database Schema

## Core Tables

| Table                 | Purpose              | Key Relations                          |
| --------------------- | -------------------- | -------------------------------------- |
| `proponent`           | Organization         | → `project`                            |
| `project`             | Evaluation projects  | → `meta_evaluation`, `project_section` |
| `meta_evaluation`     | Overall scores       | → `analysis_summary`, `ai_summary`     |
| `project_section`     | Project-section link | → `evaluation`                         |
| `evaluation`          | Section scoring      | → `explanation`, `recommendation`      |
| `recommendation`      | Recommendations      | → `action_item`                        |
| `model_version`       | ML model metadata    | ← `evaluation`                         |
| `training_data`       | ML training records  | ← `project_section`                    |
| `evaluation_feedback` | User feedback        | ← `evaluation`                         |

## Key Enums

- `Role`: ADMIN, EVALUATOR
- `UserStatus`: ACTIVE, INACTIVE, SUSPENDED
- `ProjectStatus`: INPROGRESS, TERMINATED, GRADUATED, WITHDRAWN
- `FileType`: PDF, DOCX
- `DocumentType`: PROJECT_PROPOSAL, TNA

## Evaluation Data Flow

```
ML Service → Create/Find Proponent → Create Project
    ↓
Create MetaEvaluation + AnalysisSummary + AISummary
    ↓
For each section: Project_Section → Evaluation → Explanation + Recommendation + ActionItems
```

## Common Patterns

```typescript
// Query with relations
const project = await this.prisma.project.findUnique({
  where: { id },
  include: { proponent: true, meta_evaluation: true }
});

// Transaction
await this.prisma.$transaction(async (tx) => {
  const project = await tx.project.create({ data: {...} });
  await tx.project_section.create({ data: {...} });
  return project;
});

// JSON storage (always stringify/parse)
await this.prisma.explanation.create({
  data: { factors: JSON.stringify(factors) }
});
```

## Migrations

```bash
npm run db:migrate   # Create & apply migrations
npm run db:reset     # Reset DB (dev only)
npm run db:generate  # Regenerate Prisma client
```

**Location:** `prisma/schema.prisma`  
**Generated:** `src/generated/prisma/` (DO NOT EDIT)
