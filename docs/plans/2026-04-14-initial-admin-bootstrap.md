# Initial Admin Bootstrap Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Automatically create the first admin account on container startup using runtime secrets, without putting credentials in migrations or source control.

**Architecture:** Add a dedicated `InitialAdminBootstrapService` in the users domain, run it once during app startup (before `app.listen()`), and make it idempotent by checking for existing email before insert. Keep migrations schema-only; inject bootstrap credentials through Docker environment variables or secret managers.

**Tech Stack:** NestJS 11, TypeScript, Prisma 7, PostgreSQL, Jest, Docker

---

### Task 1: Add failing tests for initial-admin bootstrap logic

**Files:**

- Create: `src/users/services/initial-admin-bootstrap.service.spec.ts`
- Reference: `src/users/services/user-admin-account.service.ts`
- Reference: `src/users/services/user-password-helper.service.ts`

**Step 1: Write the failing test for missing env vars (no-op)**

```ts
it("skips bootstrap when INIT_ADMIN_EMAIL and INIT_ADMIN_PASSWORD are not set", async () => {
  configService.get.mockImplementation((key: string) => {
    if (key === "INIT_ADMIN_EMAIL") return undefined;
    if (key === "INIT_ADMIN_PASSWORD") return undefined;
    return undefined;
  });

  await service.ensureInitialAdmin();

  expect(usersRepository.findOneByEmail).not.toHaveBeenCalled();
  expect(usersRepository.createUser).not.toHaveBeenCalled();
});
```

**Step 2: Write the failing test for partial config (email only/password only)**

```ts
it("skips bootstrap when only one bootstrap credential is provided", async () => {
  configService.get.mockImplementation((key: string) => {
    if (key === "INIT_ADMIN_EMAIL") return "admin@dost.gov.ph";
    if (key === "INIT_ADMIN_PASSWORD") return undefined;
    return undefined;
  });

  await service.ensureInitialAdmin();

  expect(usersRepository.findOneByEmail).not.toHaveBeenCalled();
  expect(usersRepository.createUser).not.toHaveBeenCalled();
});
```

**Step 3: Write the failing test for idempotent behavior when admin already exists**

```ts
it("does not create admin when user already exists", async () => {
  configService.get.mockImplementation((key: string) => {
    if (key === "INIT_ADMIN_EMAIL") return "admin@dost.gov.ph";
    if (key === "INIT_ADMIN_PASSWORD") return "S3cure!Pass";
    return undefined;
  });

  usersRepository.findOneByEmail.mockResolvedValue({ id: "existing-admin-id" });

  await service.ensureInitialAdmin();

  expect(usersRepository.findOneByEmail).toHaveBeenCalledWith(
    "admin@dost.gov.ph",
  );
  expect(usersRepository.createUser).not.toHaveBeenCalled();
});
```

**Step 4: Write the failing test for first-time creation**

```ts
it("creates initial admin when env is set and user does not exist", async () => {
  configService.get.mockImplementation((key: string) => {
    if (key === "INIT_ADMIN_EMAIL") return "admin@dost.gov.ph";
    if (key === "INIT_ADMIN_PASSWORD") return "S3cure!Pass";
    if (key === "INIT_ADMIN_NAME") return "Initial Administrator";
    if (key === "INIT_ADMIN_OFFICE") return "DOST Region VI";
    if (key === "INIT_ADMIN_POSITION") return "System Administrator";
    return undefined;
  });

  usersRepository.findOneByEmail.mockResolvedValue(null);
  passwordHelper.hashPassword.mockResolvedValue("hashed-value");

  await service.ensureInitialAdmin();

  expect(passwordHelper.hashPassword).toHaveBeenCalledWith("S3cure!Pass");
  expect(usersRepository.createUser).toHaveBeenCalledWith(
    expect.objectContaining({
      name: "Initial Administrator",
      email: "admin@dost.gov.ph",
      password_hash: "hashed-value",
      role: "ADMIN",
      status: "ACTIVE",
      office: "DOST Region VI",
      position: "System Administrator",
    }),
  );
});
```

**Step 5: Run test to verify it fails**

Run: `npm test -- src/users/services/initial-admin-bootstrap.service.spec.ts`
Expected: FAIL with module/service not found errors.

**Step 6: Commit**

```bash
git add src/users/services/initial-admin-bootstrap.service.spec.ts
git commit -m "test: add failing specs for initial admin bootstrap"
```

---

### Task 2: Implement bootstrap service with idempotent creation

**Files:**

- Create: `src/users/services/initial-admin-bootstrap.service.ts`
- Modify: `src/users/services/index.ts`

**Step 1: Implement minimal service skeleton to satisfy imports**

```ts
@Injectable()
export class InitialAdminBootstrapService {
  async ensureInitialAdmin(): Promise<void> {
    return;
  }
}
```

**Step 2: Implement config read and early exits**

```ts
const email = this.configService.get<string>("INIT_ADMIN_EMAIL")?.trim();
const password = this.configService.get<string>("INIT_ADMIN_PASSWORD");

if (!email && !password) return;
if (!email || !password) {
  this.logger.warn(
    "Initial admin bootstrap skipped: both INIT_ADMIN_EMAIL and INIT_ADMIN_PASSWORD are required.",
  );
  return;
}
```

**Step 3: Implement idempotent lookup + secure insert**

```ts
const existing = await this.usersRepository.findOneByEmail(email);
if (existing) {
  this.logger.log(
    `Initial admin already exists for ${email}; skipping bootstrap.`,
  );
  return;
}

const passwordHash = await this.passwordHelper.hashPassword(password);
await this.usersRepository.createUser({
  name:
    this.configService.get<string>("INIT_ADMIN_NAME") ??
    "Initial Administrator",
  email,
  password_hash: passwordHash,
  role: Role.ADMIN,
  status: UserStatus.ACTIVE,
  office:
    this.configService.get<string>("INIT_ADMIN_OFFICE") ?? "DOST Region VI",
  position:
    this.configService.get<string>("INIT_ADMIN_POSITION") ??
    "System Administrator",
});
```

**Step 4: Export service from users services index**

```ts
export { InitialAdminBootstrapService } from "./initial-admin-bootstrap.service";
```

**Step 5: Run target tests**

Run: `npm test -- src/users/services/initial-admin-bootstrap.service.spec.ts`
Expected: PASS.

**Step 6: Commit**

```bash
git add src/users/services/initial-admin-bootstrap.service.ts src/users/services/index.ts
git commit -m "feat: add idempotent initial admin bootstrap service"
```

---

### Task 3: Wire bootstrap service into module graph and startup flow

**Files:**

- Modify: `src/users/users.module.ts`
- Modify: `src/main.ts`

**Step 1: Register service in `UsersModule` providers**

```ts
providers: [
  // ...existing providers
  InitialAdminBootstrapService,
];
```

**Step 2: Invoke bootstrap service before app starts listening**

```ts
const bootstrapService = app.get(InitialAdminBootstrapService);
await bootstrapService.ensureInitialAdmin();
```

Place this after app creation and before `await app.listen(port);`.

**Step 3: Keep startup non-destructive and observable**

```ts
try {
  await bootstrapService.ensureInitialAdmin();
} catch (error) {
  logger.error(
    "Initial admin bootstrap failed",
    error instanceof Error ? error.stack : undefined,
  );
  throw error;
}
```

**Step 4: Run focused tests + smoke start command**

Run: `npm test -- src/users/services/initial-admin-bootstrap.service.spec.ts src/users/users.service.spec.ts`
Expected: PASS.

Run: `npm run build`
Expected: PASS with no TypeScript errors.

**Step 5: Commit**

```bash
git add src/users/users.module.ts src/main.ts
git commit -m "feat: run initial admin bootstrap during app startup"
```

---

### Task 4: Add env contract and deployment documentation

**Files:**

- Modify: `.env.example`
- Modify: `README.md`

**Step 1: Add bootstrap env variables to `.env.example`**

```env
# Initial Admin Bootstrap (optional; set only for first deploy)
INIT_ADMIN_EMAIL=
INIT_ADMIN_PASSWORD=
INIT_ADMIN_NAME=Initial Administrator
INIT_ADMIN_OFFICE=DOST Region VI
INIT_ADMIN_POSITION=System Administrator
```

**Step 2: Add README section for first-release bootstrap flow**

```md
### Initial Admin Bootstrap (First Deploy)

- Do NOT create admin users via migration files.
- Provide `INIT_ADMIN_EMAIL` and `INIT_ADMIN_PASSWORD` as runtime secrets.
- On startup, backend creates admin only if email does not exist.
- After successful first login, rotate password and remove bootstrap secret values.
```

**Step 3: Add Docker runtime example with secrets injected at run time**

```bash
docker run -p 4000:4000 \
  -e DATABASE_URL="postgresql://..." \
  -e JWT_ACCESS_SECRET="..." \
  -e JWT_REFRESH_SECRET="..." \
  -e INIT_ADMIN_EMAIL="admin@your-domain.com" \
  -e INIT_ADMIN_PASSWORD="<strong-random-password>" \
  dost-vi-dss-backend
```

**Step 4: Run docs formatting checks if configured**

Run: `npm run lint`
Expected: PASS (or no new lint errors in touched files).

**Step 5: Commit**

```bash
git add .env.example README.md
git commit -m "docs: document secure first-admin bootstrap workflow"
```

---

### Task 5: Verify end-to-end bootstrap behavior in Docker-oriented flow

**Files:**

- Reference: `Dockerfile`
- Reference: `src/main.ts`
- Reference: `src/users/services/initial-admin-bootstrap.service.ts`

**Step 1: Verify clean database first boot creates admin**

Run:

```bash
npm run db:deploy
INIT_ADMIN_EMAIL=admin@dost.gov.ph INIT_ADMIN_PASSWORD='S3cure!Pass' npm run start:dev
```

Expected: startup log indicates initial admin created once.

**Step 2: Verify second boot is idempotent**

Run same command again.
Expected: startup log indicates admin already exists; no duplicate row.

**Step 3: Verify login with bootstrap admin**

Run (or use Swagger):

```bash
curl -X POST http://localhost:4000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@dost.gov.ph","password":"S3cure!Pass"}'
```

Expected: 200 with `access_token`.

**Step 4: Verify no bootstrap with missing partial config**

Run with only one var set.
Expected: warning log + no account created.

**Step 5: Final verification suite**

Run: `npm test && npm run build`
Expected: PASS.

**Step 6: Commit**

```bash
git add -A
git commit -m "test: verify initial admin bootstrap startup behavior"
```

---

### Security and operations notes (must-follow)

**Files:**

- Reference: `.env.example`
- Reference: `README.md`

**Step 1: Keep bootstrap secrets out of repository**

Use secret manager injection (Docker runtime env, CI/CD secrets, vault) and never commit real values.

**Step 2: Remove bootstrap password after first successful admin login**

Unset `INIT_ADMIN_PASSWORD` after first deploy to reduce credential exposure window.

**Step 3: Rotate to named admin accounts**

Use admin UI flow to create personal admin users and avoid long-term shared credentials.

**Step 4: Keep migration files schema-only**

No hardcoded user inserts in Prisma migration SQL.

**Step 5: Optional hardening follow-up**

In a separate plan, gate or disable public `/auth/signup` in production if business rule is truly “admin creates all users”.

---

Plan complete and saved to `docs/plans/2026-04-14-initial-admin-bootstrap.md`. Two execution options:

**1. Subagent-Driven (this session)** - I dispatch fresh subagent per task, review between tasks, fast iteration

**2. Parallel Session (separate)** - Open new session with executing-plans, batch execution with checkpoints

Which approach?
