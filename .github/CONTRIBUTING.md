# Contributing Guide

Thanks for contributing to **DOST VI DSS Backend**.

This project follows production-grade engineering practices. Please read carefully before contributing.

---

## 🧑‍💻 Development Workflow

1. **Create a feature branch**

```

feat/<short-description>
fix/<short-description>

```

2. **Commit using Conventional Commits**

```

feat: add evaluator authentication
fix: resolve prisma migration error

```

3. **Open a Pull Request**

- Target branch: `staging`
- Never push directly to `main`

4. **CI must pass**

- Lint
- Tests
- Build
- Docker build check

Only after validation will `staging` be merged into `main`.

---

## 📦 Code Standards

- TypeScript only
- Feature-based modules
- No business logic in controllers
- DTOs are mandatory
- Prisma client usage via services only

---

## 🔐 Security Rules

- Never commit `.env` files
- Never log secrets
- Do not bypass guards or role checks
- Validate all external inputs

---

## 🧪 Testing

- Unit tests are required for:
- Services
- Critical business logic
- E2E tests are encouraged for core flows

---

## 🗂️ Database Rules

- All schema changes must go through Prisma migrations
- Never manually edit the database schema
- Always run `npm run db:migrate` after pulling changes

---

## ❗ Important Notes

- This is a **production-target system**
- Code quality > speed
- If unsure, ask before implementing
