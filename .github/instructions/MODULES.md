# Module Guide

## Auth Module

**Purpose:** Handle login, JWT token generation, and auth guards  
**Location:** `src/auth`

### Key Components

- `auth.service.ts` - Login logic, token generation
- `jwt.strategy.ts` - Passport JWT strategy
- `local.strategy.ts` - Passport local strategy (email/password)
- `jwt.guard.ts` - Protect routes (currently commented on most controllers)

### Usage

```typescript
// Protect a controller
import { JwtGuard } from 'src/auth/guards/jwt.guard';

@UseGuards(JwtGuard)
@Post('protected-endpoint')
protectedMethod() { ... }
```

### Note

- Users are **in-memory** in `UsersService`
- `JWT_ACCESS_SECRET` env var required
- `JWT_REFRESH_SECRET` env var required
- Auth guards are mostly commented—enable carefully to maintain consistency

---

## Users Module

**Purpose:** User management (in-memory for now)  
**Location:** `src/users`

### In-Memory Users (Hardcoded)

```typescript
// src/users/users.service.ts
{
  id: "dscdsc-1234-5678-abcdef",
  email: "ded@gmail.com",
  password_hash: "...", // bcrypt
  role: "admin",
  status: "active"
}
```

### Enums

- `Role`: `ADMIN`, `EVALUATOR`
- `UserStatus`: `ACTIVE`, `INACTIVE`, `SUSPENDED`

---

## Project Proposal Module

**Purpose:** Project CRUD and ML extraction integration  
**Location:** `src/project-proposal`

### Key Methods

| Method                                             | Purpose                                                       |
| -------------------------------------------------- | ------------------------------------------------------------- |
| `create(dto)`                                      | Create project + placeholder proponent, status = `INPROGRESS` |
| `getAll(filters)`                                  | List projects, filter by status/proponent                     |
| `getOne(id)`                                       | Fetch single project with proponent + sections                |
| `updateWithExtractedData(id, proponent, metadata)` | **ML write-back**: store extracted proponent & metrics        |
| `addSections(projectId, sectionIds)`               | Insert `project_section` rows                                 |
| `hasRequiredFiles(projectId)`                      | Check for `PROJECT_PROPOSAL` + `TNA` documents                |

### Workflow

```
1. Client creates project → placeholder proponent (name/email empty), status INPROGRESS
2. Client uploads files (PROJECT_PROPOSAL, TNA)
3. Client triggers evaluation
4. ML returns extracted proponent + metadata
5. updateWithExtractedData() stores results back
```

### Note

- Status enum: `INPROGRESS`, `TERMINATED`, `GRADUATED`, `WITHDRAWN`
- Proponent initially has placeholder data; ML extracts real data

---

## File Handling Module

**Purpose:** File upload, validation, storage, and retrieval  
**Location:** `src/file-handling`

### Key Methods

| Method                                               | Purpose                                             |
| ---------------------------------------------------- | --------------------------------------------------- |
| `uploadFile(projectId, file, documentType, userId)`  | Upload file, validate size ≤10MB + mime type        |
| `getFileByDocumentType(projectId, type)`             | Fetch file metadata for `PROJECT_PROPOSAL` or `TNA` |
| `getFileContent(fileId)`                             | Return file Buffer for ML ingestion                 |
| `replaceFile(projectId, file, documentType, userId)` | Replace existing file of same `document_type`       |

### Constraints

- **File size:** ≤10MB
- **Mime types:** `pdf`, `docx` only
- **Duplicate prevention:** Only one file per `document_type` per project
- **Storage:** `/uploads` folder with unique filenames

### File Metadata (DB)

```typescript
// project_file table
{
  id: uuid,
  project_id: uuid,
  uploaded_by_id: uuid,       // user who uploaded
  file_type: 'PDF' | 'DOCX',
  document_type: 'PROJECT_PROPOSAL' | 'TNA',
  filename: string,            // original filename
  storage_path: string,        // path in /uploads
  uploaded_at: Date
}
```

---

## ML Client Module

**Purpose:** Communication with external ML service  
**Location:** `src/ml-client`

### Key Service

`MLClientService.evaluateProject(request): Promise<MLResponseDto>`

### ML Service Contract

**Endpoint:** `${ML_SERVICE_URL || 'http://localhost:8000'}/api/evaluate`  
**Method:** POST  
**Request:** JSON with `file_contents` (base64)

### Response Structure

```typescript
{
  overall_success_score: number,
  prediction_summary: string,
  extracted_proponent: {
    name: string,
    email: string,
    address: string,
    contact_number: string
  },
  extracted_metadata: {
    project_title: string,
    budget: number,
    duration_months: number,
    sector: string
  },
  section_evaluations: [
    {
      section_id: string,
      success_score: number,
      reasoning: string,
      factors: string (JSON),
      action_items: string (JSON)
    }
  ]
}
```

### Development Mode

- If ML service fails and `NODE_ENV=development`, returns **mock response** with random scores
- Production: throws `BadRequestException`

### Health Check

`/health/ml-service` proxies ML service health endpoint

---

## Evaluation Module

**Purpose:** Orchestrate entire evaluation workflow  
**Location:** `src/evaluation`

### Main Service Flow

```typescript
evaluateProject(createDto) {
  1. Validate evaluator exists
  2. Validate project + required files
  3. Retrieve file contents
  4. Call ML service
  5. Update project with extracted data
  6. Validate project sections exist
  7. Fetch active model versions per section
  8. Store evaluation results (evaluation + explanation + recommendation rows)
  9. Return formatted DTO
}
```

### DB Records Created

- `evaluation` - Score + metadata
- `explanation` - Reasoning + factors (JSON)
- `recommendation` - Action items (JSON)

### Repositories

- `ModelVersionRepository` - Fetch active models per section
- `EvaluationStorageService` - Create evaluation + explanation + recommendation rows

### Sub-Services

- `TrainingDataService` - Push training data after threshold
- `ProjectStatusService` - Update status, trigger retraining
- `FeedbackService` - Record prediction/recommendation feedback
- `EvaluatedProjectQueryService` - Query evaluated projects

---

## Analytics Module

**Purpose:** Reporting and data aggregation  
**Location:** `src/analytics`

### Key Endpoints

| Endpoint                                    | Purpose                                   |
| ------------------------------------------- | ----------------------------------------- |
| `GET /analytics/evaluated-projects`         | List all evaluated projects with scores   |
| `GET /analytics/recommendations/:projectId` | Get recommendations for project           |
| `GET /analytics/dashboard`                  | Dashboard stats (count, avg scores, etc.) |

### Data Source

- Reads from `evaluation`, `explanation`, `recommendation` rows
- Uses stored `overall_success_score` on project
- Parses JSON fields (`factors`, `action_items`)

### Features

- Pagination (limit, offset)
- Sorting (by date, score)
- Filtering (by proponent, status)
