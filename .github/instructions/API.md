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
  project_proposal: File (PDF/DOCX, ≤10MB)
  tna: File (PDF/DOCX, ≤10MB)

Response:
[
  {
    document_type: "PROJECT_PROPOSAL",
    storage_path: "/uploads/timestamp_proposal.pdf",
    ...
  },
  {
    document_type: "TNA",
    storage_path: "/uploads/timestamp_tna.pdf",
    ...
  }
]
```

### 2. Trigger Evaluation

```typescript
POST /evaluate
Body: {
  evaluator_id: "uuid",
  proposal_storage_path: "/uploads/...",
  tna_storage_path: "/uploads/..."
}

Response: {
  message: "Evaluation completed successfully",
  projectId: "uuid"
}

Backend:
- Validates evaluator
- Reads files from storage
- Calls ML service with base64 content
- Stores complete results in transaction:
  * Proponent, Project
  * MetaEvaluation, AnalysisSummary, AISummary
  * Per section: Evaluation, Explanation, Recommendation, ActionItems
- Deletes temporary files
- Returns projectId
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
