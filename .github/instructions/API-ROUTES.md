# API Routes

## Route Structure

```
/                                              GET    Health check
/health                                        GET    DB health check
/debug-env                                     GET    Debug environment variables

/auth/login                                    POST   Login (email + password)
/auth/signup                                   POST   Register new user
/auth/refresh                                  POST   Refresh access token
/auth/logout                                   POST   Logout user
/auth/profile                                  GET    Get current user profile

/users/admin/all                               GET    Get all users (ADMIN only)

/project-proposals                             GET    List projects (filters: status, proponent_id)
/project-proposals                             POST   Create project
/project-proposals/:id                         GET    Get project details
/project-proposals/:id                         PATCH  Update project metadata
/project-proposals/:id                         DELETE Delete project (ADMIN only)
/project-proposals/:id/status                  PATCH  Update project status
/project-proposals/:id/sections                POST   Add sections to project
/project-proposals/:id/files/status            GET    Check if required files uploaded
/project-proposals/:id/files/:documentType     GET    Get specific document file

/projects/:projectId/files                     GET    List uploaded files
/projects/:projectId/files                     POST   Upload file
/projects/:projectId/files/status              GET    Check files upload status
/projects/:projectId/files/:fileId             DELETE Delete file

/projects/:projectId/evaluate                  POST   Trigger evaluation (call ML service)
/projects/:projectId/evaluation                GET    Get latest evaluation result
/projects/:projectId/evaluations               GET    Get evaluation history
/projects/:projectId/evaluation/feedback       POST   Submit evaluation feedback

/analytics/evaluated-projects                  GET    List all evaluated projects
/analytics/recommendations/:projectId          GET    Get recommendations for project
/analytics/dashboard                           GET    Dashboard stats (counts, avg scores)

/health/ml-service                             GET    Check ML service health status
```

## Request/Response Examples

### Login

```
POST /auth/login
Body: {
  "email": "test.admin@mail.com",
  "password": "admin123"
}

Response (201):
{
  "access_token": "eyJhbGc...",
  "refresh_token": "eyJhbGc...",
  "user": {
    "id": "uuid",
    "email": "test.admin@mail.com",
    "name": "Admin User",
    "role": "ADMIN"
  }
}
```

### Signup

```
POST /auth/signup
Body: {
  "name": "New User",
  "email": "newuser@mail.com",
  "password": "securepassword"
}

Response (201):
{
  "access_token": "eyJhbGc...",
  "refresh_token": "eyJhbGc...",
  "user": {
    "id": "uuid",
    "email": "newuser@mail.com",
    "name": "New User",
    "role": "EVALUATOR"
  }
}
```

### Refresh Token

```
POST /auth/refresh
Headers: Authorization: Bearer <refresh_token>

Response (200):
{
  "access_token": "eyJhbGc...",
  "refresh_token": "eyJhbGc..."
}
```

### Logout

```
POST /auth/logout
Headers: Authorization: Bearer <access_token>

Response (200):
{
  "message": "Logged out successfully"
}
```

### Get Profile

```
GET /auth/profile
Headers: Authorization: Bearer <access_token>

Response (200):
{
  "id": "uuid",
  "email": "test.admin@mail.com",
  "name": "Admin User",
  "role": "ADMIN",
  "status": "ACTIVE"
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
GET /analytics/evaluated-projects?page=1&limit=10&sort=score&order=desc
```

Parameters:

- `page`: Page number (optional, for pagination)
- `limit`: Items per page (optional, default: varies)
- `sort`: Sort field (e.g., `score`, `date`, `title`)
- `order`: `asc`, `desc`

## Auth Guards (Currently Enabled via Global Guards)

The application uses global JWT authentication guards defined in `app.module.ts`. Most routes require authentication, except those marked with the `@Public()` decorator.

**Protected Routes (default):**
All routes require a valid JWT access token unless explicitly marked as public.

**Public Routes:**

- `GET /` (health check)
- `POST /auth/login`
- `POST /auth/signup`

**Role-Based Access Control:**
Routes can be restricted by role using the `@Roles()` decorator:

```typescript
import { Roles } from "src/auth/decorator/roles.decorator";

@Controller("users")
export class UsersController {
  @Roles("ADMIN")
  @Get("/admin/all")
  getUsers() {
    // Only ADMIN users can access this
  }
}
```

**Extract Current User:**

```typescript
import { Request } from 'express';
import { User } from 'src/generated/prisma/client';

@Post()
create(@Req() req: Request) {
  const user = req.user as User;
  // Use user.id, user.role, etc.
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
