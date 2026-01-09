# API Routes

## Route Structure

```
/                                  GET   Health check
/health                           GET   DB health check
/debug-env                        GET   Echo env vars (debug only)

/auth/login                       POST  Login (email + password)

/project-proposals                GET   List projects (filters: status, proponent_id)
/project-proposals                POST  Create project
/project-proposals/:projectId     GET   Get project details
/project-proposals/:projectId     PATCH Update project metadata

/projects/:projectId/files        GET   List uploaded files
/projects/:projectId/files        POST  Upload file
/projects/:projectId/files/:fileId GET  Download file
/projects/:projectId/files/:fileId DELETE Delete file

/projects/:projectId/evaluate     POST  Trigger evaluation (call ML service)
/projects/:projectId/evaluation   GET   Get evaluation results

/analytics/evaluated-projects     GET   List all evaluated projects
/analytics/recommendations/:projectId GET Get recommendations for project
/analytics/dashboard              GET   Dashboard stats (counts, avg scores)
/analytics/export                 GET   Export evaluation data

/health/ml-service                GET   Proxy ML service health check
```

## Request/Response Examples

### Login

```
POST /auth/login
Body: {
  "email": "ded@gmail.com",
  "password": "password"
}

Response (201):
{
  "access_token": "eyJhbGc...",
  "user": {
    "id": "dscdsc-1234-5678-abcdef",
    "email": "ded@gmail.com",
    "role": "admin"
  }
}
```

### Create Project Proposal

```
POST /project-proposals
Headers: Authorization: Bearer <token>
Body: {
  "project_title": "Community Development Initiative",
  "sector": "Agriculture"
}

Response (201):
{
  "id": "proj-uuid",
  "project_title": "Community Development Initiative",
  "status": "INPROGRESS",
  "proponent": {
    "id": "prop-uuid",
    "name": "",
    "email": "",
    "address": "",
    "contact_number": ""
  },
  "overall_success_score": 0,
  "budget": 0,
  "duration_months": 0,
  "sector": "Agriculture",
  "created_at": "2026-01-09T..."
}
```

### Upload File

```
POST /projects/{projectId}/files
Headers: Authorization: Bearer <token>
Content-Type: multipart/form-data

Form Fields:
  file: <binary PDF or DOCX>
  document_type: "PROJECT_PROPOSAL" | "TNA"

Response (201):
{
  "id": "file-uuid",
  "project_id": "proj-uuid",
  "filename": "proposal_1703...pdf",
  "document_type": "PROJECT_PROPOSAL",
  "file_type": "PDF",
  "uploaded_at": "2026-01-09T..."
}
```

### Trigger Evaluation

```
POST /projects/{projectId}/evaluate
Headers: Authorization: Bearer <token>
Body: {
  "project_id": "proj-uuid",
  "evaluator_id": "user-uuid"
}

Response (201):
{
  "id": "eval-uuid",
  "project_id": "proj-uuid",
  "overall_success_score": 78.5,
  "prediction_summary": "Strong fundamentals with manageable risks",
  "proponent": {
    "name": "Extracted Organization Name",
    "email": "contact@org.com",
    "address": "123 Street, City",
    "contact_number": "555-1234"
  },
  "evaluations": [
    {
      "section_id": "sec-uuid",
      "section_name": "Financial Viability",
      "success_score": 82.0,
      "explanation": {
        "reasoning": "Strong cash flow projections",
        "factors": {
          "debt_ratio": "manageable",
          "revenue_growth": "positive"
        }
      },
      "recommendation": {
        "summary": "Approve with conditions",
        "action_items": ["Monitor quarterly reports"]
      }
    }
  ]
}
```

### Get Evaluated Projects List

```
GET /analytics/evaluated-projects?limit=10&offset=0&sort_by=score&sort_order=desc
Response (200):
{
  "data": [
    {
      "id": "proj-uuid",
      "project_title": "Community Initiative",
      "proponent_name": "Local NGO",
      "overall_success_score": 78.5,
      "status": "INPROGRESS",
      "evaluated_at": "2026-01-09T..."
    }
  ],
  "pagination": {
    "total": 45,
    "limit": 10,
    "offset": 0
  }
}
```

### Get Dashboard Stats

```
GET /analytics/dashboard
Response (200):
{
  "total_projects": 50,
  "evaluated_projects": 45,
  "average_success_score": 72.3,
  "projects_by_status": {
    "INPROGRESS": 30,
    "GRADUATED": 10,
    "TERMINATED": 3,
    "WITHDRAWN": 2
  },
  "projects_by_sector": {
    "Agriculture": 15,
    "Tech": 20,
    "Healthcare": 10
  }
}
```

## Query Parameters

### List Projects

```
GET /project-proposals?status=INPROGRESS&proponent_id=abc&limit=20&offset=0
```

Parameters:

- `status`: Filter by ProjectStatus enum
- `proponent_id`: Filter by proponent UUID
- `limit`: Pagination limit (default: 20)
- `offset`: Pagination offset (default: 0)

### List Evaluated Projects

```
GET /analytics/evaluated-projects?sector=Agriculture&sort_by=score&sort_order=desc&limit=10
```

Parameters:

- `sector`: Filter by sector
- `sort_by`: `score`, `date`, `title`
- `sort_order`: `asc`, `desc`
- `limit`, `offset`: Pagination

## Auth Guards (Currently Commented)

Most controllers have `@UseGuards(JwtGuard)` commented. To enable:

```typescript
import { UseGuards } from "@nestjs/common";
import { JwtGuard } from "src/auth/guards/jwt.guard";

@Controller("project-proposals")
@UseGuards(JwtGuard) // ← Protect all routes in controller
export class ProjectProposalController {
  @Post()
  create(@Body() dto: CreateProjectDto) {
    // Requires valid JWT
  }
}
```

Extract current user:

```typescript
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';

@Post()
@UseGuards(JwtGuard)
create(@Body() dto: CreateProjectDto, @CurrentUser() user: User) {
  // user is the decoded JWT payload
}
```

## Error Responses

### 400 Bad Request

```json
{
  "statusCode": 400,
  "message": "File size exceeds 10MB",
  "error": "Bad Request"
}
```

### 404 Not Found

```json
{
  "statusCode": 404,
  "message": "Project abc-123 not found",
  "error": "Not Found"
}
```

### 409 Conflict

```json
{
  "statusCode": 409,
  "message": "A file with document type PROJECT_PROPOSAL already exists",
  "error": "Conflict"
}
```

### 401 Unauthorized

```json
{
  "statusCode": 401,
  "message": "Invalid credentials",
  "error": "Unauthorized"
}
```
