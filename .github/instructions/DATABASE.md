# Database & Prisma Schema

## Schema Overview

### Core Tables

| Table             | Purpose                         | Key Fields                                                |
| ----------------- | ------------------------------- | --------------------------------------------------------- |
| `user`            | Auth users (in-memory)          | id, email, password_hash, role, status                    |
| `proponent`       | Project organization            | id, name, email, address, contact_number                  |
| `project`         | Evaluation projects             | id, proponent_id, status, overall_success_score           |
| `project_section` | ML scoring sections per project | project_id, section_id                                    |
| `section`         | Evaluation dimensions           | id, name, description                                     |
| `model_version`   | ML model snapshots              | id, section_id, model_name, is_active                     |
| `evaluation`      | Scoring results                 | id, project_section_id, model_version_id, success_score   |
| `explanation`     | Scoring reasoning               | id, evaluation_id, reasoning, factors (JSON)              |
| `recommendation`  | Action items                    | id, evaluation_id, summary, action_items (JSON)           |
| `project_file`    | Uploaded files metadata         | id, project_id, document_type, storage_path               |
| `training_data`   | ML training records             | id, project_section_id, processed_text, repayment_success |

## Enums

### Role

```
ADMIN
EVALUATOR
```

### UserStatus

```
ACTIVE
INACTIVE
SUSPENDED
```

### ProjectStatus

```
INPROGRESS
TERMINATED
GRADUATED
WITHDRAWN
```

### FileType

```
PDF
DOCX
```

### DocumentType

```
PROJECT_PROPOSAL
TNA
```

## Key Relationships

### Project Creation Flow

```
User creates project
    ↓
Creates Proponent (placeholder: name/email empty)
    ↓
Creates Project (status: INPROGRESS, zeroed metrics)
    ↓
Later: addSections() creates project_section rows
```

### Evaluation Flow

```
Uploaded Files (project_file)
    ↓
ML Service processes
    ↓
Creates Evaluation row
    ↓
Creates Explanation row (reasoning + factors JSON)
    ↓
Creates Recommendation row (action_items JSON)
```

### Model Versioning

```
Section can have multiple Model_Version entries
Active model flagged with is_active: true
Evaluation links to specific model_version_id
Allows model A/B testing and version tracking
```

## Migrations

**Location:** `prisma/migrations/`

### Migration Scripts

```bash
npm run db:migrate      # Run pending migrations
npm run db:reset        # Reset DB (dev only!)
npm run db:generate     # Regenerate Prisma client
```

### Generated Client

**Location:** `src/generated/prisma/` (auto-generated, DO NOT EDIT)

Regenerated when:

- Schema changes
- After `prisma migrate dev`
- After `prisma generate`

## Common Prisma Patterns

### Query with Relations

```typescript
const project = await this.prisma.project.findUnique({
  where: { id },
  include: {
    proponent: true,
    project_sections: { include: { section: true } },
    project_files: true,
  },
});
```

### Create Nested

```typescript
const project = await this.prisma.project.create({
  data: {
    proponent: {
      create: {
        name: "Org Name",
        email: "contact@org.com",
        address: "123 Street",
        contact_number: "555-1234",
      },
    },
    project_title: "My Project",
    status: "INPROGRESS",
    overall_success_score: 0,
    budget: 50000,
    duration_months: 24,
    sector: "Agriculture",
  },
});
```

### Update with Multiple Relations

```typescript
await this.prisma.project.update({
  where: { id },
  data: {
    overall_success_score: 85.5,
    prediction_summary: "High success likelihood",
    proponent: {
      update: {
        name: "Extracted Name",
        email: "extracted@email.com",
      },
    },
  },
});
```

### Store JSON Safely

```typescript
// Always stringify before storing
const factors = { risk: "low", growth: "high" };
await this.prisma.explanation.create({
  data: {
    evaluation_id: evalId,
    factors: JSON.stringify(factors), // ← stringify
    reasoning: "Good fundamentals",
  },
});

// Parse when retrieving
const explanation = await this.prisma.explanation.findUnique({ where: { id } });
const factors = JSON.parse(explanation.factors); // ← parse
```

## Transaction Pattern

```typescript
// Use transactions for multi-step operations
await this.prisma.$transaction(async (tx) => {
  const project = await tx.project.create({ data: {...} });
  await tx.project_section.create({ data: {...} });
  return project;
});
```

## Schema Location

`prisma/schema.prisma`

**Important:** When adding new fields:

1. Update schema
2. Create migration: `npm run db:migrate`
3. Verify generated client in `src/generated/prisma/`
4. Update related DTOs + services
