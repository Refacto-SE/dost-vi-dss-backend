# DOST VI Decision Support System - Backend

<p align="center">
  <img src="https://nestjs.com/img/logo-small.svg" width="80" alt="NestJS" />
  &nbsp;&nbsp;
  <img src="https://www.postgresql.org/media/img/about/press/elephant.png" width="80" alt="PostgreSQL" />
  &nbsp;&nbsp;
  <img src="https://avatars.githubusercontent.com/u/17219288?s=200&v=4" width="80" alt="Prisma" />
</p>

<p align="center">
  Backend API for the <strong>DOST VI Decision Support System (DSS)</strong>, built for evaluating and analyzing SETUP project proposals using data-driven insights.
</p>

---

## 📌 Project Overview

This repository contains the **main backend service** for the **DOST VI DSS platform**.

The backend is responsible for:

- Managing users and roles (Admin, Evaluator)
- Handling authentication and authorization
- Persisting project and evaluation data
- Communicating with the separate **ML service** to retrieve predictions and recommendations
- Serving REST APIs consumed by the Next.js frontend

This system is developed as a **production-grade project** intended for real-world deployment and long-term maintainability.

---

## 🧱 Tech Stack

- **Framework:** NestJS
- **Language:** TypeScript
- **Database:** PostgreSQL
- **ORM:** Prisma
- **Authentication:** JWT (Access + Refresh Tokens)
- **API Style:** REST
- **Containerization:** Docker
- **CI:** GitHub Actions (lint, test, build, Docker checks)

---

## 📁 Project Structure

```

src/
├── auth/                 # Authentication module (JWT, refresh tokens, guards)
├── users/                # User management module (admin, evaluator)
├── middleware/           # Custom NestJS middleware
├── prisma/               # Prisma schema, migrations, and database config
├── generated/prisma/     # Auto-generated Prisma client (DO NOT EDIT)
├── app.controller.ts     # Root application controller
├── app.service.ts        # Root application service
├── app.module.ts         # Root application module
└── main.ts               # Application entry point

```

### Notes

- The project follows a **feature-based modular structure** (`auth`, `users`, etc.)
- `generated/prisma` is **auto-generated** by Prisma and should never be modified manually
- Business logic lives in **services**, not controllers
- Cross-cutting concerns (auth, middleware) are isolated for maintainability

---

## 🔐 Authentication & Roles

- **Auth Strategy:** JWT
  - Access Token (short-lived)
  - Refresh Token (rotation-ready)
- **Roles:**
  - `admin`
  - `evaluator`
- Role validation is enforced on the backend via guards and decorators.

> Token issuance and validation are handled server-side.  
> The frontend only consumes and stores tokens.

---

## ⚙️ Environment Variables

This project uses environment-based configuration.

### Required variables

```env
DATABASE_URL=postgresql://user:password@localhost:5432/dost_dss_dev
JWT_SECRET=your_secure_jwt_secret
```

A `.env.example` file is provided.
The `.env` file is **gitignored** and must never be committed.

---

## 🗄️ Database & Prisma Setup

### 1. Create PostgreSQL user

```sql
CREATE USER dss_user WITH PASSWORD 'your_password';
ALTER USER dss_user CREATEDB;
```

> `CREATEDB` is required for Prisma migrations (shadow database).

---

### 2. Install dependencies

```bash
npm install
```

Prisma Client is generated automatically via `postinstall`.

---

### 3. Run migrations

```bash
npm run db:migrate
```

This will:

- Create the database if it doesn’t exist
- Apply schema migrations
- Generate Prisma Client

---

### 4. Start the server

```bash
npm run start:dev
```

Server runs at:

```
http://localhost:4000
```

Health check:

```
GET /health
```

---

## 🐳 Running with Docker

### Build image

```bash
docker build -t dost-vi-dss-backend .
```

### Run container (local DB)

```bash
docker run -p 4000:4000 \
  -e DATABASE_URL="postgresql://dss_user:password@host.docker.internal:5432/dost_dss_dev" \
  dost-vi-dss-backend
```

> `host.docker.internal` allows the container to access local PostgreSQL.

For production and multi-service setup, use the **deployment repository’s docker-compose**.

---

## 🧪 Scripts

| Command              | Description                      |
| -------------------- | -------------------------------- |
| `npm run start:dev`  | Start dev server with hot reload |
| `npm run build`      | Build application                |
| `npm test`           | Run unit tests                   |
| `npm run db:migrate` | Apply Prisma migrations          |
| `npm run db:reset`   | Reset database (dev only)        |

---

## 🚀 Deployment

Deployment is handled via Docker images and a separate **infrastructure repository**.

This repository is deployment-ready but **does not manage infrastructure directly**.

---

## 🤝 Contributing

Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before submitting pull requests.

We enforce:

- Conventional commits
- PR-based workflow
- Mandatory CI checks before merge

---

## 📜 License

This project is developed for the **Department of Science and Technology – Region VI**.

License and public release details will be finalized upon approval.
