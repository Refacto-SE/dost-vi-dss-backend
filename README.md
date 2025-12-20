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

---

### **2. Run the Docker container**

After building the image, start a container:

```bash
docker run -p 4000:4000 dost-vi-dss-backend
```

- This maps **container port 4000** to **localhost:4000**
- The backend should now be reachable at `http://localhost:4000`.

---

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
