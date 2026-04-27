# DOST VI Decision Support System - Backend

<div align="center">

  <p align="center">
    <img src="https://nestjs.com/img/logo-small.svg" width="80" alt="NestJS" />
    &nbsp;&nbsp;
    <img src="https://logo.svgcdn.com/logos/jwt-icon.svg" width="80" alt="JWT Logo" />
    &nbsp;&nbsp;
    <img src="https://www.postgresql.org/media/img/about/press/elephant.png" width="80" alt="PostgreSQL" />
    &nbsp;&nbsp;
    <img src="https://avatars.githubusercontent.com/u/17219288?s=200&v=4" width="80" alt="Prisma" />
  </p>

  <p align="center">
    <img src="https://img.shields.io/badge/NestJS-Backend%20Framework-E0234E" alt="NestJS" />
    <img src="https://img.shields.io/badge/TypeScript-Strict-blue" alt="TypeScript" />
    <img src="https://img.shields.io/badge/PostgreSQL-Relational%20DB-336791" alt="PostgreSQL" />
    <img src="https://img.shields.io/badge/Prisma-ORM-2D3748" alt="Prisma" />
    <img src="https://img.shields.io/badge/Auth-JWT%20%2B%20Refresh%20Token-black" alt="JWT" />
  </p>

  <p align="center">
    Backend API service for the <strong>DOST VI Decision Support System</strong>, providing robust data management, authentication, and integration with machine learning services for project proposal evaluation.
  </p>

</div>

---

## 📖 Overview

The backend serves as the central API layer for the Decision Support System, orchestrating data flow between the frontend interface, database, and machine learning service.

**System Architecture Role:**

- Primary REST API consumed by the Next.js frontend
- Manages user authentication and role-based authorization
- Handles data persistence via PostgreSQL and Prisma ORM
- Communicates with the ML service for predictions and recommendations
- Enforces business rules and validation logic

**Key Features:**

- JWT-based authentication with refresh token rotation
- Role-based access control (Admin, Evaluator)
- Comprehensive project proposal management
- Evaluation workflow orchestration
- Integration with external ML inference service

---

## 🎯 Core Responsibilities

**What this backend does:**

- Authenticates and authorizes users
- Manages user accounts and role assignments
- Persists and retrieves project proposal data
- Validates business rules and data integrity
- Communicates with the ML service for AI-driven insights
- Exposes RESTful APIs for frontend consumption

**What this backend does NOT do:**

- Machine learning model training or inference (handled by ML service)
- Frontend rendering or UI logic
- Direct user interface interactions

---

## 🛠️ Tech Stack

| Technology     | Purpose                           |
| -------------- | --------------------------------- |
| **NestJS**     | Backend framework                 |
| **TypeScript** | Type-safe development             |
| **PostgreSQL** | Relational database               |
| **Prisma**     | ORM and database toolkit          |
| **JWT**        | Authentication (Access + Refresh) |
| **REST**       | API architecture style            |
| **Docker**     | Containerization                  |

---

## 📁 Project Structure

```
src/
├── auth/                 # Authentication module (JWT, guards, strategies)
├── common/               # Shared decorators, filters, DTOs, and interceptors
├── users/                # User management (admin, evaluator)
├── project-proposal/     # Project CRUD + ML extraction write-back
├── file-handling/        # File upload/download/validation
├── evaluation/           # Evaluation orchestration + storage
├── analytics/            # Reporting and dashboard endpoints
├── ml-client/            # ML service client (HTTP + mock)
├── middleware/           # Custom middleware
├── prisma/               # Prisma module wiring
├── generated/prisma/     # Auto-generated Prisma client (DO NOT EDIT)
├── app.module.ts         # Root application module
└── main.ts               # Application entry point
```

**Architecture Notes:**

- Feature-based modular structure for maintainability
- Services contain business logic, controllers handle HTTP
- `generated/prisma` is auto-generated and should never be manually modified
- Cross-cutting concerns (auth, middleware) are isolated

---

## 📋 Prerequisites

Before running this application, ensure you have:

- **Node.js**: 22.x or higher
- **npm**: 11.x or higher
- **PostgreSQL**: 16.x or higher
- **Docker**: Optional, for containerized deployment

---

## ⚙️ Environment Variables

Create a `.env` file in the root directory based on `.env.example`:

```env
# Environment
NODE_ENV=development

# Server Configuration
PORT=4000
API_URL=http://localhost:4000
CORS_ORIGIN=http://localhost:3000

# Database Configuration
DB_USER=myuser
DB_PASSWORD=mypassword
DB_NAME=mydb
DB_PORT=5432

# Prisma connection string
DATABASE_URL=postgresql://${DB_USER}:${DB_PASSWORD}@localhost:${DB_PORT}/${DB_NAME}

# JWT Secret Keys
JWT_ACCESS_SECRET=your_jwt_access_secret_key_here
JWT_REFRESH_SECRET=your_jwt_refresh_secret_key_here

# ML Service Configuration
ML_SERVICE_URL=http://localhost:8000
ML_SERVICE_AUTH_KEY=your_ml_service_auth_key_here

USER_EMAIL=your_authenticated_email
GOOGLE_APP_PASSWORD=your_google_app_password

# Initial Admin Bootstrap (optional, first deploy only)
INIT_ADMIN_EMAIL=
INIT_ADMIN_NAME=Initial Administrator
INIT_ADMIN_OFFICE=DOST Region VI
INIT_ADMIN_POSITION=System Administrator
```

> ⚠️ Never commit `.env` files to version control  
> ⚠️ Use strong, randomly generated secrets in production

---

## 🧪 Test Environment Variables

Create a `.env.test` file from `.env.test.example`:

```env
# Test Environment
NODE_ENV=test

# Test database connection string used by the e2e test runner
DATABASE_URL_TEST=postgresql://your_user:your_password@localhost:5432/your_db_name

# Test direct connection string used by the e2e test runner
DIRECT_URL_TEST=postgresql://your_user:your_password@localhost:5432/your_db_name

# Test JWT Secret Keys
JWT_ACCESS_SECRET_TEST=test_access_secret
JWT_REFRESH_SECRET_TEST=test_refresh_secret
```

> ⚠️ Never commit `.env` files to version control  
> ⚠️ Use strong, randomly generated secrets in production

---

## App Password Setup for Email Service (Using Gmail)

1. Go to your [Google Account Security settings](https://myaccount.google.com/security).

2. Under "How you sign in to Google", enable 2-Step Verification if you haven't already.

3. Once 2-Step Verification is enabled, go to [Google App Password](https://myaccount.google.com/apppasswords).

4. Log in with the account that has 2-Step Verification enabled and type a name for the application.

5. Copy and paste the generated app password into your `.env` file as `GOOGLE_APP_PASSWORD`. Remove any spaces from the generated password when pasting it into the `.env` file.

> ⚠️ Never share this password or commit it to version control. Keep it secret as it grants full email access.

---

## 🗄️ Database Setup

### 1️⃣ Create PostgreSQL User

```sql
CREATE USER dss_user WITH PASSWORD 'your_secure_password';
ALTER USER dss_user CREATEDB;
```

> 💡 `CREATEDB` privilege is required for Prisma migrations (shadow database)

### 2️⃣ Create Database

The database will be created automatically during migration, or create it manually:

```sql
CREATE DATABASE dost_dss_dev;
GRANT ALL PRIVILEGES ON DATABASE dost_dss_dev TO dss_user;
```

---

## 🚀 Quick Start

### Local Development

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Set up environment variables**

   ```bash
   cp .env.example .env
   # Edit .env with your database credentials and secrets
   ```

3. **Create the database** (if it doesn't exist)

   ```sql
   -- Connect to PostgreSQL and run:
   CREATE DATABASE dost_dss_dev;
   -- Or use your custom DB name from .env
   ```

   Or use command line:

   ```bash
   createdb dost_dss_dev
   ```

4. **Run database migrations**

   ```bash
   npm run db:migrate
   ```

   This creates all tables and schema in your database.

5. **Seed the database (optional but recommended)**

   ```bash
   npm run db:seed
   ```

   This will create:
   - 2 test users (test.admin@mail.com / admin123, test.evaluator@mail.com / evaluator123)
   - 3 evaluation sections (Technical Readiness, Financial Capacity, Organizational Readiness)
   - 3 active ML model versions
   - 2 sample projects (1 pending evaluation, 1 fully evaluated)

6. **Start development server**

   ```bash
   npm run start:dev
   ```

7. **Verify the service**
   ```
   GET http://localhost:4000/api/v1/health
   ```

### Development Scripts

| Command              | Description                          |
| -------------------- | ------------------------------------ |
| `npm run start:dev`  | Start dev server with hot reload     |
| `npm run build`      | Build production application         |
| `npm run start:prod` | Start production server              |
| `npm test`           | Run unit tests                       |
| `npm run test:e2e`   | Run end-to-end tests                 |
| `npm run db:migrate` | Apply Prisma migrations              |
| `npm run db:seed`    | Populate database with initial data  |
| `npm run db:studio`  | Open Prisma Studio (DB GUI)          |
| `npm run db:reset`   | Reset database (⚠️ development only) |

---

## 🐳 Running with Docker

### Build the Docker Image

```bash
docker build -t dost-vi-dss-backend .
```

### Run the Container

```bash
docker run -p 4000:4000 \
  -e DATABASE_URL="postgresql://dss_user:password@host.docker.internal:5432/dost_dss_dev" \
  -e JWT_ACCESS_SECRET="your_jwt_access_secret" \
  -e JWT_REFRESH_SECRET="your_jwt_refresh_secret" \
  -e ML_SERVICE_URL="http://ml-service:8000" \
  -e INIT_ADMIN_EMAIL="admin@your-domain.com" \
  dost-vi-dss-backend
```

> 💡 Use `host.docker.internal` to access services running on the host machine  
> 💡 For multi-service deployment, refer to the deployment repository's Docker Compose configuration

### Health Check

```bash
curl http://localhost:4000/api/v1/health
```

Expected response:

```json
{
  "status": "ok",
  "timestamp": "2025-01-04T12:00:00.000Z"
}
```

---

## 🔐 Authentication & Authorization

**Authentication Strategy:**

- JWT-based with access and refresh token rotation
- Access tokens are short-lived (15 minutes default)
- Refresh tokens enable seamless session continuation

**User Roles:**

- `admin`: Full system access, user management, system configuration
- `evaluator`: Project proposal review and evaluation capabilities

**Security Features:**

- Password hashing with bcrypt
- Token rotation on refresh
- Role-based access control via guards and decorators
- Secure HTTP-only cookie support (configurable)

> 🔒 All authentication and authorization enforcement happens on the backend — frontend UI restrictions are for user experience only

---

## 🔗 ML Service Integration

The backend communicates with a separate ML service for AI-driven scoring and recommendations:

**Integration Details:**

- REST API communication over HTTP (`ML_SERVICE_URL`, default `http://localhost:8000`)
- Primary call: `POST /api/v1/evaluate` with base64 file contents for project proposal and TNA
- Dev mode: falls back to a mock response if the ML service is unreachable; prod mode throws
- Health proxy: `/health/ml-service` checks upstream ML availability

**ML Service Endpoints Used:**

- `POST /api/v1/evaluate`: Evaluate project proposal (scores, extracted proponent/metadata, per-section evaluations)
- `GET /health`: Service health check

> 💡 The ML service is isolated and accessed only through this backend — never directly from the frontend

---

## 🧪 Quality Assurance

This repository enforces code quality through CI/CD pipelines:

**QA Pipeline** (runs on every push to any branch):

- TypeScript strict type checking
- ESLint and Prettier validation
- Unit and integration tests
- Production build verification

**Docker Pipeline** (runs on pull requests to `staging` and `main`):

- Docker image build verification
- Container startup checks

**Branching Strategy:**

- Feature branches → `staging` (testing and integration)
- `staging` → `main` (production-ready releases)

All pull requests must pass CI checks before merging.

---

## 🚀 Deployment

Deployment is managed through Docker containers and orchestrated via the infrastructure repository.

**Deployment Checklist:**

- ✅ Update environment variables for production
- ✅ Run database migrations
- ✅ Configure reverse proxy (if needed)
- ✅ Set up monitoring and logging
- ✅ Enable CORS for frontend domain
- ✅ Configure secure secrets management

> 📦 This repository is deployment-ready but does not manage infrastructure directly

### Initial Admin Bootstrap (First Deploy)

- Do **not** create the first admin user in migration files.
- Set `INIT_ADMIN_EMAIL` (and optional profile fields) on first deployment.
- During startup, the backend checks if that email exists:
  - if missing: creates a `PENDING` `ADMIN` account, generates a temporary password, and sends it to that email
  - if present: skips creation (idempotent)
- After first successful login:
  - rotate the account password

For the bootstrap admin, temporary password expiry is disabled until first login to avoid lockout if onboarding is delayed.

This pattern keeps credentials out of source control and works cleanly with Docker-based deployments.

---

## 🤝 Contributing

Contributions are welcome! Please read the contributing guidelines before submitting changes:

➡️ **`CONTRIBUTING.md`**

**Development Workflow:**

1. Fork the repository
2. Create a feature branch
3. Make your changes with clear commit messages
4. Ensure all tests pass
5. Submit a pull request

---

## 📝 Notes

- This project is under active development
- Database schema changes require new migrations
- For issues or questions, please open a GitHub issue
