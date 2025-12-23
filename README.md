<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

<p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
<p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
</p>

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

---

## Project setup

```bash
npm install
```

---

## Compile and run the project

```bash
# development
npm run start

# watch mode
npm run start:dev

# production mode
npm run start:prod
```

---

## Run tests

```bash
# unit tests
npm run test

# e2e tests
npm run test:e2e

# test coverage
npm run test:cov
```

---

## Environment Variables

Create a `.env` file in the project root and add the following:

```bash
JWT_SECRET=your_jwt_secret_key
```

Generate a secure JWT secret by running this command in your terminal:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Then replace your_jwt_secret_key with the generated value.

---

## Running with Docker

We provide a Docker setup to run the NestJS backend in a containerized environment. This ensures consistency across all machines and matches the production environment.

> **Note:** Docker must be installed on your machine to run the following commands.
> You can download Docker Desktop here: [https://www.docker.com/get-started](https://www.docker.com/get-started)

### **1. Build the Docker image**

Run this in the root of the backend repo:

```bash
docker build -t dost-vi-dss-backend .
```

This will create a Docker image named `dost-vi-dss-backend`.

### **2. Run the Docker container**

#### **Option A: Connect to local PostgreSQL (Development)**

If you have PostgreSQL running locally on your machine:

```bash
docker run -p 4000:4000 \
  -e DATABASE_URL="postgresql://dss_user:your_password@host.docker.internal:5432/dost_dss_dev" \
  dost-vi-dss-backend
```

- Uses `host.docker.internal` to connect from the container to your local PostgreSQL
- Replace `your_password` with your actual `dss_user` password

#### **Option B: Using .env file**

Create a `.env.docker` file with your configuration:

```env
DATABASE_URL=postgresql://dss_user:your_password@host.docker.internal:5432/dost_dss_dev
NODE_ENV=production
PORT=4000
```

Then run:

```bash
docker run -p 4000:4000 --env-file .env.docker dost-vi-dss-backend
```

### **3. Verify the connection**

Once the container is running, test the database connection:

```bash
curl http://localhost:4000/health
```

Expected response:

```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2025-12-20T14:00:00.000Z"
}
```

### **4. Important Notes**

- **`host.docker.internal`** is a special DNS name that Docker provides to access the host machine from inside a container
- This approach is for **local development only**
- For production deployment with multiple services (frontend, backend, database), use the **deployment repository's docker-compose** instead, where services communicate using service names like `db:5432`
- The standalone Docker container **cannot** use `localhost` or `db` as the database host - it must use `host.docker.internal` to reach your local PostgreSQL

### **5. Troubleshooting**

**Connection refused error:**

- Make sure PostgreSQL is running on your local machine
- Verify your `dss_user` credentials are correct
- Check that PostgreSQL is listening on port 5432

**`host.docker.internal` not working (Linux):**

```bash
docker run -p 4000:4000 \
  --add-host=host.docker.internal:host-gateway \
  -e DATABASE_URL="postgresql://dss_user:your_password@host.docker.internal:5432/dost_dss_dev" \
  dost-vi-dss-backend
```

---

## Database Setup & Prisma Instructions

This project uses **PostgreSQL** as the database and **Prisma 7 ORM** for database management. Follow these steps to get your local development environment ready.

### 1. Create a PostgreSQL user

1. Open your terminal and log in as the `postgres` superuser:

```bash
psql -U postgres # Windows shell
psql postgres    # macOS/Linux
```

2. Create the development user `dss_user` and grant it permission to create databases (required for Prisma migrations and shadow database):

```sql
CREATE USER dss_user WITH PASSWORD 'your_password_here';
ALTER USER dss_user CREATEDB;
```

> ⚠️ **Important**: The `CREATEDB` permission is required because Prisma Migrate creates a temporary shadow database when computing migrations.

3. Exit psql:

```sql
\q
```

### 2. Configure environment variables

1. Copy the example environment file:

```bash
cp .env.example .env
```

2. Edit `.env` and update the following values:

```env
DB_USER=dss_user
DB_PASSWORD=your_password_here
DB_NAME=dost_dss_dev
DB_PORT=5432

DATABASE_URL=postgresql://${DB_USER}:${DB_PASSWORD}@localhost:${DB_PORT}/${DB_NAME}
```

> **Note**: The database `dost_dss_dev` does **not need to exist** beforehand. Prisma will create it automatically during the first migration if the user has `CREATEDB` permission.

### 3. Install dependencies

```bash
npm install
```

This will automatically:

- Install all project dependencies including `pg` (PostgreSQL driver)
- Generate the Prisma Client via the `postinstall` hook

If you need to manually regenerate the Prisma Client after schema changes:

```bash
npm run db:generate
```

### 4. Run migrations

Apply the database schema with:

```bash
npm run db:migrate
```

What this does:

- Creates the `dost_dss_dev` database if it doesn't exist
- Applies all pending migrations to your database
- Creates a temporary shadow database for migration computation
- Regenerates the Prisma Client

### 5. Start the NestJS backend

```bash
npm run start:dev
```

The application will start on `http://localhost:4000` (or your configured `PORT`).

You can verify the database connection by visiting:

- `http://localhost:4000/health` - Database health check
- `http://localhost:4000` - "Hello World!" endpoint

### 6. Useful Commands

| Command               | Description                                   |
| --------------------- | --------------------------------------------- |
| `npm run db:migrate`  | Apply pending migrations                      |
| `npm run db:reset`    | Reset database and reapply all migrations     |
| `npm run db:generate` | Regenerate Prisma Client after schema changes |
| `npm run start:dev`   | Start development server with hot reload      |
| `npm test`            | Run unit tests                                |

### 7. Troubleshooting

**"database does not exist" error:**

- Make sure your `dss_user` has `CREATEDB` permission
- Run `npm run db:migrate` to create the database

**"permission denied to create database" error:**

```sql
-- Run this in psql as postgres user
ALTER USER dss_user CREATEDB;
```

**Prisma Client out of sync:**

```bash
npm run db:generate
```

### 8. Notes for the team

- **Always run `npm run db:migrate`** after pulling new schema changes from the repository
- Make sure your `.env` file is properly configured with your local PostgreSQL credentials
- The database name **must be `dost_dss_dev`** for consistency across the team
- Never commit your `.env` file - it contains sensitive credentials

---

## Deployment

When you're ready to deploy your NestJS application to production, check out the [deployment documentation](https://docs.nestjs.com/deployment) for more details.

---

## Resources

- [NestJS Documentation](https://docs.nestjs.com)
- [Discord channel](https://discord.gg/G7Qnnhy)
- [Official video courses](https://courses.nestjs.com/)
- [NestJS Mau for AWS deployment](https://mau.nestjs.com)
- [NestJS Devtools](https://devtools.nestjs.com)

---

## Support

Nest is an MIT-licensed open source project. Thanks to sponsors and backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

---

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

---

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
