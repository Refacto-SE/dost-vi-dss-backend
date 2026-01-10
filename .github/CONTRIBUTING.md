# Contributing Guidelines

Thank you for contributing to the **DOST VI Decision Support System - Backend**.

These guidelines ensure the codebase remains clean, predictable, and maintainable. Please read carefully before contributing.

---

## 🌿 Branching Strategy

We follow a **two-stage merge workflow**:

```
feature branches → staging → main
```

### Branch Usage

| Branch      | Purpose                            |
| ----------- | ---------------------------------- |
| `type/name` | Individual feature or fix branches |
| `staging`   | Integration and testing branch     |
| `main`      | Production-ready, stable code      |

### Branch Naming Convention

Use the following format:

```
type/short-description
```

**Examples:**

```
feat/evaluator-authentication
fix/prisma-migration-error
refactor/auth-module
docs/api-documentation
```

### Pull Request Rules

- All PRs **must target `staging`** branch
- Never push directly to `staging` or `main`
- Only tested and verified code from `staging` is merged into `main`
- CI must pass before any merge

---

## 🧾 Commit Message Standards

This repository follows **Conventional Commits** format.

### Format

```
type: description
```

### Common Types

| Type       | Usage                                      |
| ---------- | ------------------------------------------ |
| `feat`     | New feature or functionality               |
| `fix`      | Bug fix                                    |
| `refactor` | Code restructuring without behavior change |
| `docs`     | Documentation changes                      |
| `style`    | Code style/formatting (no logic change)    |
| `test`     | Adding or updating tests                   |
| `chore`    | Maintenance tasks, dependencies            |
| `perf`     | Performance improvements                   |

**Good Examples:**

```
feat: add evaluator authentication endpoint
fix: resolve Prisma migration shadow database issue
refactor: restructure auth service logic
docs: update API endpoint documentation
```

**Bad Examples:**

```
update stuff
fix things
WIP
changes
```

---

## 📁 Project Structure Rules

- Follow **feature-based modular structure**
- Business logic belongs in **services**, not controllers
- Controllers handle HTTP concerns only
- All modules should be self-contained
- Use DTOs for data transfer between layers

### Code Organization

- `auth/` → Authentication and authorization logic
- `users/` → User management
- `proposals/` → Project proposal handling
- `evaluations/` → Evaluation workflows
- `ml-integration/` → ML service communication
- `middleware/` → Custom middleware
- `prisma/` → Database schema and migrations

---

## 🧩 Development Guidelines

### TypeScript Standards

- Use strict TypeScript mode
- No `any` types without explicit justification
- Leverage type inference where appropriate
- Define interfaces for all DTOs

### Code Quality

- Keep functions small and focused
- Implement proper error handling
- Use dependency injection
- Follow SOLID principles
- Write self-documenting code

### API Design

- Use RESTful conventions
- Version APIs when necessary
- Return consistent response structures
- Include proper HTTP status codes
- Document all endpoints

---

## 🗄️ Database Guidelines

### Prisma Rules

- All schema changes **must** go through Prisma migrations
- Never manually edit the database schema
- Always run `npm run db:migrate` after pulling changes
- Test migrations in development before pushing
- Use meaningful migration names

### Data Access

- Access database through Prisma Client only
- Use services for database operations
- Implement proper transaction handling
- Handle database errors gracefully

---

## 🧪 Testing Requirements

Tests are **required** for:

- Services with business logic
- Authentication and authorization flows
- Critical API endpoints
- Data transformation logic
- Integration with external services

### Running Tests

```bash
npm test              # Unit tests
npm run test:e2e      # End-to-end tests
npm run test:cov      # Test coverage
```

---

## 🔐 Security Rules

- **Never commit `.env` files**
- Never log secrets, tokens, or credentials
- Do not bypass guards or role checks
- Validate all external inputs
- Use parameterized queries (Prisma handles this)
- Implement rate limiting where appropriate
- Hash passwords using bcrypt
- Use secure JWT practices

---

## 🚀 Development Workflow

### 1. Create a Feature Branch

```bash
git checkout -b feat/your-feature-name
```

### 2. Make Your Changes

- Write clean, readable code
- Follow existing patterns and conventions
- Add tests for critical logic
- Update documentation if needed

### 3. Run Quality Checks

```bash
npm run lint        # ESLint validation
npm run format      # Prettier formatting
npm test            # Run tests
npm run build       # Verify production build
```

### 4. Database Migrations (if applicable)

```bash
npm run db:migrate  # Apply migrations
```

### 5. Commit Your Changes

```bash
git add .
git commit -m "feat: add new feature description"
```

### 6. Push and Create PR

```bash
git push origin feat/your-feature-name
```

- Open a Pull Request targeting `staging`
- Use the provided PR template
- Ensure CI passes
- Request review from maintainers

### 7. Address Review Feedback

- Make requested changes
- Keep PRs focused and avoid scope creep
- Squash commits if needed before merging

---

## 🔄 CI/CD Pipeline

### QA Pipeline (runs on every push)

- TypeScript type checking
- ESLint validation
- Unit and integration tests
- Production build verification

### Docker Pipeline (runs on PRs to `staging` and `main`)

- Docker image build verification
- Container startup checks

> ⚠️ **All CI checks must pass before merge**

---

## 🚫 What Not To Do

- ❌ Do not commit environment files (`.env`)
- ❌ Do not bypass authentication or authorization
- ❌ Do not put business logic in controllers
- ❌ Do not push directly to `staging` or `main`
- ❌ Do not merge PRs with failing CI
- ❌ Do not manually edit database schema
- ❌ Do not use `any` type without justification
- ❌ Do not skip input validation

---

## 💡 Best Practices

- Write self-documenting code with clear names
- Use dependency injection properly
- Implement proper error handling
- Follow NestJS conventions
- Keep services focused and testable
- Use DTOs for data validation
- Document complex business logic
- Ask questions when unclear

---

## 📞 Getting Help

If you need clarification on:

- Architecture decisions
- Database schema design
- API contracts with frontend or ML service
- Authentication implementation

Please open a discussion or ask maintainers before implementing.

---

## 📝 Final Notes

- Code quality and correctness are prioritized over speed
- This is a production-target system
- All contributions are reviewed thoroughly
- Be respectful and professional in all interactions

Thank you for contributing to the DOST VI Decision Support System!
