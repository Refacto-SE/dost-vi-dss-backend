# Modules Overview

## Auth Module (`src/auth`)

- **Purpose:** Login, JWT tokens, guards
- **Key:** Users in-memory, JWT_ACCESS_SECRET + JWT_REFRESH_SECRET required
- **Routes:** `/auth/login`, `/auth/signup`, `/auth/refresh`, `/auth/logout`, `/auth/profile`

## Users Module (`src/users`)

- **Purpose:** User management (in-memory)
- **Enums:** Role (ADMIN, EVALUATOR), UserStatus (ACTIVE, INACTIVE, SUSPENDED)
- **Routes:** `/users/admin/all`

## Project Proposal (`src/project-proposal`)

- **Purpose:** Project CRUD
- **Key:** Projects auto-created during evaluation
- **Status:** INPROGRESS, TERMINATED, GRADUATED, WITHDRAWN
- **Routes:** `/projects` (GET list), `/projects/search`, `/projects/:id/status`

## File Handling (`src/file-handling`)

- **Purpose:** Upload, validate, store files
- **Constraints:** ≤10MB, PDF/DOCX only, temporary storage
- **Process:** Upload → Returns storage paths → ML evaluation → Auto-delete
- **Routes:** `/files/upload`

## ML Client (`src/ml-client`)

- **Purpose:** Communicate with ML service
- **Endpoint:** `POST ${ML_SERVICE_URL}/api/evaluate`
- **Dev Mode:** Returns mocks if ML fails
- **Routes:** `/health/ml-service` (proxy)

## Evaluation (`src/evaluation`)

- **Purpose:** Orchestrate evaluation workflow
- **Flow:** Validate evaluator → Get files → Call ML → Store results (transaction) → Return projectId
- **Creates:** Proponent, Project, MetaEvaluation, AnalysisSummary, AISummary, Evaluations per section
- **Routes:** `/evaluate` (POST), `/evaluation/:projectId` (GET)

## Analytics (`src/analytics`)

- **Purpose:** Reporting and aggregation
- **Routes:** `/analytics/dashboard`
