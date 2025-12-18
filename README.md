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

After building the image, start a container:

```bash
docker run -p 3001:3001 dost-vi-dss-backend
```

- This maps **container port 3001** to **localhost:3001**
- The backend should now be reachable at `http://localhost:3001`.

### **3. Environment Variables**

NestJS often uses `.env` files. You can pass them into Docker like this:

```bash
docker run -p 4000:4000 --env-file .env dost-vi-dss-backend
```

- This allows flexibility for dev or production environments.
- For example, database connection URL:

```
DATABASE_URL=postgres://user:password@db:5432/dost
```

- `db` here refers to the service name in the deployment repo’s docker-compose.

---

## Database Setup & Prisma Instructions

This project uses **PostgreSQL** as the database and **Prisma ORM** for database management. Follow these steps to get your local development environment ready.

### 1. Create a PostgreSQL user

1. Open your terminal and log in as the `postgres` superuser:

```bash
psql -U postgres # windows shell
psql postgres # macOS
```

2. Create the development user `dss_user` and grant it permission to create databases (required for Prisma migrations and shadow database):

```sql
CREATE USER dss_user WITH PASSWORD '[your_password]';
ALTER USER dss_user CREATEDB;
```

> ⚠️ The `CREATEDB` permission is important because Prisma Migrate needs it to create a temporary shadow database when computing migrations.

3. Exit psql:

```sql
\q
```

### 2. Configure environment variables

1. Copy the example environment file:

```bash
cp .env.example .env
```

2. Edit `.env` and set the PostgreSQL credentials for `dss_user`:

```env
DATABASE_URL="postgresql://dss_user:your_password@localhost:5432/dost_dss_dev?schema=public"
```

> Note: The database `dost_dss_dev` does **not need to exist** yet; Prisma will create it automatically during migrations if the user has `CREATEDB`.

### 3. Install dependencies and generate Prisma client

```bash
npm install
npx prisma generate
```

This generates the Prisma Client in `generated/prisma/client` (or your configured output folder if using a custom generator).

### 4. Run migrations

Apply the database schema with:

```bash
npm run db:migrate
```

- Prisma will automatically create the **shadow database** to compute migrations.
- Your user must have `CREATEDB` permission (`ALTER USER dss_user CREATEDB;`) for this to work.
- The main development database (`dost_dss_dev`) will also be created automatically if it does not exist.

### 5. Start the NestJS backend

```bash
npm run start:dev
```

- The Prisma Client will automatically connect to the database when the app starts.
- Any schema changes pulled from the repo can be applied by running `npm run db:migrate`.

### 6. Notes for the team

- Always run `npm run db:migrate` after pulling new schema changes.
- Make sure `.env` is correctly configured before starting the server.
- For production or Docker deployment, the same `.env` pattern applies, though the database host and credentials may differ.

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
