# API Reference

## Endpoints

```
/                      GET    Health check
/auth/login           POST   Login (returns JWT tokens)
/auth/signup          POST   Register new user
/auth/refresh         POST   Refresh access token
/auth/logout          POST   Logout user
/auth/profile         GET    Get current user profile

/users/admin/all      GET    Get all users (ADMIN only)

/projects             GET    List projects (filters: status, proponent_id)
/projects/search      GET    Search projects
/projects/:id/status  PATCH  Update project status

/files/upload         POST   Upload PROJECT_PROPOSAL + TNA files

/evaluate             POST   Trigger ML evaluation
/evaluation/:id       GET    Get evaluation results

/analytics/dashboard  GET    Dashboard stats

/health               GET    Database health
/health/ml-service    GET    ML service health
```

## Complete Flow

### 1. Upload Files

```typescript
POST /files/upload
Content-Type: multipart/form-data

Fields:
  project_proposal: File (PDF/DOCX, ≤35MB)
  tna: File (PDF/DOCX, ≤35MB)

Response:
[
  {
    document_type: "PROJECT_PROPOSAL",
    file_token: "PROJECT_PROPOSAL_1738512000000_proposal.pdf",
    ...
  },
  {
    document_type: "TNA",
    file_token: "TNA_1738512000000_tna.pdf",
    ...
  }
]

Note: file_token is an opaque server-generated identifier used for subsequent operations.
Server validates tokens to prevent path traversal attacks.
```

### 2. Trigger Evaluation

```typescript
POST /evaluate
Body: {
  evaluator_id: "uuid",
  proposal_file_token: "PROJECT_PROPOSAL_1738512000000_proposal.pdf",
  tna_file_token: "TNA_1738512000000_tna.pdf"
}

Response: {
  message: "Evaluation completed successfully",
  projectId: "uuid"
}

Backend:
- Validates evaluator
- Validates file tokens and resolves to safe paths within uploads directory
- Reads files from validated storage locations
- Calls ML service with base64 content
- Stores complete results in transaction:
  * Proponent, Project
  * MetaEvaluation, AnalysisSummary, AISummary
  * Per section: Evaluation, Explanation, Recommendation, ActionItems
- Deletes temporary files using validated tokens
- Returns projectId

Security:
- File tokens are validated server-side to ensure they:
  1. Don't contain path separators (/, \, ..)
  2. Resolve to paths within the uploads directory only
  3. Cannot be used for path traversal attacks
```

### 3. Get Results

```typescript
GET /evaluation/:projectId

Response: {
  project_id: "uuid",
  project_title: "...",
  overall_success_score: 78.5,
  prediction_summary: "...",
  proponent: { name, email, ... },
  evaluator: { name, email, ... },
  section_results: [
    {
      section_name: "Financial Viability",
      success_score: 82.0,
      explanation: { reasoning, key_insights },
      recommendation: {
        title, description,
        action_items: ["...", "..."]
      }
    }
  ]
}
```

### 4. List Projects (Dropdown)

```typescript
GET /projects?status=INPROGRESS

Response: {
  data: [
    {
      id: "uuid",
      project_title: "...",
      status: "INPROGRESS",
      created_at: "...",
      proponent: { name, email }
    }
  ]
}

// Ordered by created_at DESC (latest first)
```

## Auth

- **Global JWT Guard:** All routes protected by default
- **Public Routes:** `/`, `/auth/login`, `/auth/signup`
- **Role-Based:** Use `@Roles('ADMIN')` decorator

## Error Codes

- **200:** Success
- **400:** Bad Request (validation)
- **401:** Unauthorized (invalid/missing token)
- **404:** Not Found
- **409:** Conflict (duplicate)
- **500:** Internal Server Error
- **503:** Service Unavailable (ML service down)
