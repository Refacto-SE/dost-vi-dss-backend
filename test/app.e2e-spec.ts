import {
  INestApplication,
  ValidationPipe,
  VersioningType,
} from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { ExpressAdapter } from "@nestjs/platform-express";
import { JwtService } from "@nestjs/jwt";
import cookieParser from "cookie-parser";
import supertest from "supertest";
import * as bcrypt from "bcrypt";
import { AppModule } from "../src/app.module";
import { PrismaService } from "@/prisma/prisma.service";
import { MailService } from "@/users/mail/mail.service";
import { MLClientService } from "@/ml-client/ml-client.service";
import { ThrottlerGuard } from "@nestjs/throttler";
import {
  ProjectStatus,
  Role,
  SuccessLabel,
  UserStatus,
} from "@/generated/prisma/enums";

import {
  MockMailService,
  MockMlClientService,
  SeedUserPasswordHashes,
  TEST_ACCESS_SECRET,
  TEST_DATABASE_URL,
  TEST_DIRECT_URL,
  TEST_REFRESH_SECRET,
  bearerToken,
  buildMlResponse,
  createUserWithTemporaryPassword,
  extractRefreshCookie,
  loginUser,
  resetDatabase,
  resetUploadDir,
  runEvaluationFlow,
  seedCoreData,
} from "./app.e2e-helpers";

const request = supertest;

const mockMailService: MockMailService = {
  sendTemporaryPasswordEmail: jest.fn(),
};

const mockMlClientService: MockMlClientService = {
  evaluateProject: jest.fn(),
  healthCheck: jest.fn(),
};

describe("AppController (e2e)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwtService: JwtService;
  let seededPasswordHashes: SeedUserPasswordHashes;
  let admin: { id: string; email: string; password: string };
  let evaluator: { id: string; email: string; password: string };
  let originalNodeEnv: string | undefined;
  let originalDatabaseUrl: string | undefined;
  let originalDirectUrl: string | undefined;
  let originalJwtAccessSecret: string | undefined;
  let originalJwtRefreshSecret: string | undefined;

  beforeAll(async () => {
    originalNodeEnv = process.env.NODE_ENV;
    originalDatabaseUrl = process.env.DATABASE_URL;
    originalDirectUrl = process.env.DIRECT_URL;
    originalJwtAccessSecret = process.env.JWT_ACCESS_SECRET;
    originalJwtRefreshSecret = process.env.JWT_REFRESH_SECRET;

    process.env.NODE_ENV = "test";
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    process.env.DIRECT_URL = TEST_DIRECT_URL;
    process.env.JWT_ACCESS_SECRET = TEST_ACCESS_SECRET;
    process.env.JWT_REFRESH_SECRET = TEST_REFRESH_SECRET;

    const [adminPassword, evaluatorPassword] = await Promise.all([
      bcrypt.hash("Admin123!", 10),
      bcrypt.hash("Evaluator123!", 10),
    ]);
    seededPasswordHashes = { adminPassword, evaluatorPassword };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(MailService)
      .useValue(mockMailService)
      .overrideProvider(MLClientService)
      .useValue(mockMlClientService)
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    prisma = moduleFixture.get(PrismaService);
    jwtService = moduleFixture.get(JwtService);

    const expressAdapter = new ExpressAdapter();
    app = moduleFixture.createNestApplication(expressAdapter);
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.setGlobalPrefix("api");
    app.enableVersioning({
      type: VersioningType.URI,
    });

    await app.init();
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    mockMailService.sendTemporaryPasswordEmail.mockResolvedValue({
      messageId: "mock-message-id",
    });
    mockMlClientService.healthCheck.mockResolvedValue({
      status: "ok",
      timestamp: new Date().toISOString(),
      uptime: 1,
      version: "test",
    });
    mockMlClientService.evaluateProject.mockResolvedValue(buildMlResponse());

    await resetUploadDir();
    await resetDatabase(prisma);
    const seeded = await seedCoreData(prisma, seededPasswordHashes);

    admin = {
      id: seeded.admin.id,
      email: seeded.admin.email,
      password: "Admin123!",
    };
    evaluator = {
      id: seeded.evaluator.id,
      email: seeded.evaluator.email,
      password: "Evaluator123!",
    };
  });

  afterAll(async () => {
    await resetDatabase(prisma);
    await app.close();
    await resetUploadDir();

    if (originalNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = originalNodeEnv;
    }

    if (originalDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDatabaseUrl;
    }

    if (originalDirectUrl === undefined) {
      delete process.env.DIRECT_URL;
    } else {
      process.env.DIRECT_URL = originalDirectUrl;
    }

    if (originalJwtAccessSecret === undefined) {
      delete process.env.JWT_ACCESS_SECRET;
    } else {
      process.env.JWT_ACCESS_SECRET = originalJwtAccessSecret;
    }

    if (originalJwtRefreshSecret === undefined) {
      delete process.env.JWT_REFRESH_SECRET;
    } else {
      process.env.JWT_REFRESH_SECRET = originalJwtRefreshSecret;
    }
  }, 20000);

  describe("Authentication flow", () => {
    it("authenticates users and returns the profile", async () => {
      const login = await loginUser(
        app.getHttpServer(),
        admin.email,
        admin.password,
      );

      expect(login.accessToken).toEqual(expect.any(String));
      expect(login.passwordChangeRequired).toBe(false);
      expect(login.refreshCookie).toMatch(/^refresh_token=/);

      const profileResponse = await request(app.getHttpServer())
        .get("/api/v1/auth/profile")
        .set("Authorization", bearerToken(login.accessToken))
        .expect(200);

      expect(profileResponse.body.data.email).toBe(admin.email);
      expect(profileResponse.body.data.name).toBe("Admin User");

      expect(profileResponse.body.data.sessionTimeoutMinutes).toBeGreaterThan(
        0,
      );
    });

    it("rejects missing, malformed, and expired access tokens on protected endpoints", async () => {
      await request(app.getHttpServer())
        .get("/api/v1/auth/profile")
        .expect(401);

      await request(app.getHttpServer())
        .get("/api/v1/auth/profile")
        .set("Authorization", "Bearer malformed-token")
        .expect(401);

      const expiredAccessToken = jwtService.sign(
        {
          sub: admin.id,
          exp: Math.floor(Date.now() / 1000) - 60,
        },
        {
          secret: TEST_ACCESS_SECRET,
        },
      );

      await request(app.getHttpServer())
        .get("/api/v1/auth/profile")
        .set("Authorization", bearerToken(expiredAccessToken))
        .expect(401);
    });

    it("enforces role-based access for authenticated users", async () => {
      const evaluatorLogin = await loginUser(
        app.getHttpServer(),
        evaluator.email,
        evaluator.password,
      );

      await request(app.getHttpServer())
        .get("/api/v1/users/summary")
        .set("Authorization", bearerToken(evaluatorLogin.accessToken))
        .expect(403);
      await request(app.getHttpServer())
        .post("/api/v1/users/new")
        .set("Authorization", bearerToken(evaluatorLogin.accessToken))
        .expect(403);
    });

    it("revokes only the logged-out session and leaves other sessions active", async () => {
      const adminLogin = await loginUser(
        app.getHttpServer(),
        admin.email,
        admin.password,
      );

      const evaluatorLogin = await loginUser(
        app.getHttpServer(),
        evaluator.email,
        evaluator.password,
      );

      expect(adminLogin.refreshCookie).toMatch(/^refresh_token=/);
      expect(evaluatorLogin.refreshCookie).toMatch(/^refresh_token=/);

      const adminRefreshBeforeLogout = await request(app.getHttpServer())
        .post("/api/v1/auth/refresh")
        .set(
          "Cookie",
          adminLogin.refreshCookie ? [adminLogin.refreshCookie] : [],
        )
        .expect(201);

      const activeAdminRefreshCookie = extractRefreshCookie(
        adminRefreshBeforeLogout.headers["set-cookie"],
      );

      expect(activeAdminRefreshCookie).toMatch(/^refresh_token=/);

      await request(app.getHttpServer())
        .post("/api/v1/auth/logout")
        .set("Authorization", bearerToken(adminLogin.accessToken))
        .expect(201);

      await request(app.getHttpServer())
        .post("/api/v1/auth/refresh")
        .set(
          "Cookie",
          activeAdminRefreshCookie ? [activeAdminRefreshCookie] : [],
        )
        .expect(401);

      await request(app.getHttpServer())
        .post("/api/v1/auth/refresh")
        .set(
          "Cookie",
          evaluatorLogin.refreshCookie ? [evaluatorLogin.refreshCookie] : [],
        )
        .expect(201);
    });
  });

  describe("Forced password change", () => {
    it("creates a pending user and sends a temporary password", async () => {
      const adminLogin = await loginUser(
        app.getHttpServer(),
        admin.email,
        admin.password,
      );

      const { createUserResponse, temporaryPassword } =
        await createUserWithTemporaryPassword(
          app.getHttpServer(),
          adminLogin.accessToken,
          {
            name: "Temporary Evaluator",
            email: "temporary.evaluator@example.com",
            role: Role.EVALUATOR,
            office: "DOST Region VI",
            position: "Evaluator",
          },
          mockMailService,
        );

      expect(createUserResponse.body.data.status).toBe(UserStatus.PENDING);
      expect(
        mockMailService.sendTemporaryPasswordEmail,
      ).toHaveBeenNthCalledWith(
        1,
        "temporary.evaluator@example.com",
        expect.any(String),
        expect.any(Date),
        false,
      );
      expect(mockMailService.sendTemporaryPasswordEmail).toHaveBeenCalledWith(
        "temporary.evaluator@example.com",
        temporaryPassword,
        expect.any(Date),
        false,
      );
    });

    it("rejects expired temporary passwords during login", async () => {
      const adminLogin = await loginUser(
        app.getHttpServer(),
        admin.email,
        admin.password,
      );

      const { createUserResponse, temporaryPassword } =
        await createUserWithTemporaryPassword(
          app.getHttpServer(),
          adminLogin.accessToken,
          {
            name: "Expired Temporary Evaluator",
            email: "expired.temporary.evaluator@example.com",
            role: Role.EVALUATOR,
            office: "DOST Region VI",
            position: "Evaluator",
          },
          mockMailService,
        );

      await prisma.user.update({
        where: { id: createUserResponse.body.data.id as string },
        data: { status: UserStatus.EXPIRED },
      });

      await request(app.getHttpServer())
        .post("/api/v1/auth/login")
        .send({
          email: "expired.temporary.evaluator@example.com",
          password: temporaryPassword,
        })
        .expect(401)
        .expect((response) => {
          expect(response.body.message).toBe(
            "Your temporary password has expired. Please contact your administrator to request a new temporary password.",
          );
        });
    });

    it("changes the password and enables refresh for the new session", async () => {
      const adminLogin = await loginUser(
        app.getHttpServer(),
        admin.email,
        admin.password,
      );

      const { createUserResponse, temporaryPassword } =
        await createUserWithTemporaryPassword(
          app.getHttpServer(),
          adminLogin.accessToken,
          {
            name: "Temporary Evaluator",
            email: "temporary.evaluator@example.com",
            role: Role.EVALUATOR,
            office: "DOST Region VI",
            position: "Evaluator",
          },
          mockMailService,
        );

      const createdUserId = createUserResponse.body.data.id as string;

      const tempLogin = await loginUser(
        app.getHttpServer(),
        "temporary.evaluator@example.com",
        temporaryPassword,
      );

      expect(tempLogin.passwordChangeRequired).toBe(true);
      expect(tempLogin.refreshCookie).toBeNull();

      await request(app.getHttpServer())
        .get("/api/v1/auth/profile")
        .set("Authorization", bearerToken(tempLogin.accessToken))
        .expect(200);

      await request(app.getHttpServer())
        .get("/api/v1/projects")
        .set("Authorization", bearerToken(tempLogin.accessToken))
        .expect(403);

      const changePasswordResponse = await request(app.getHttpServer())
        .patch("/api/v1/users/change-password")
        .set("Authorization", bearerToken(tempLogin.accessToken))
        .send({
          current_password: temporaryPassword,
          new_password: "NewEvaluator123!",
        })
        .expect(200);

      const refreshCookie = extractRefreshCookie(
        changePasswordResponse.headers["set-cookie"],
      );

      expect(changePasswordResponse.body.data.access_token).toEqual(
        expect.any(String),
      );
      expect(changePasswordResponse.body.data.password_change_required).toBe(
        false,
      );
      expect(refreshCookie).toMatch(/^refresh_token=/);

      const updatedUser = await prisma.user.findUnique({
        where: { id: createdUserId },
        select: {
          status: true,
          password_must_change: true,
        },
      });

      expect(updatedUser).toEqual({
        status: UserStatus.ACTIVE,
        password_must_change: false,
      });

      const refreshResponse = await request(app.getHttpServer())
        .post("/api/v1/auth/refresh")
        .set("Cookie", refreshCookie ? [refreshCookie] : [])
        .expect(201);

      expect(refreshResponse.body.data.access_token).toEqual(
        expect.any(String),
      );
      expect(refreshResponse.body.data.password_change_required).toBe(false);
      expect(
        extractRefreshCookie(refreshResponse.headers["set-cookie"]),
      ).toMatch(/^refresh_token=/);
    });
  });

  describe("Dashboard", () => {
    it("retrieves dashboard data with evaluated projects", async () => {
      const evaluationFlow = await runEvaluationFlow(
        app.getHttpServer(),
        evaluator,
      );

      const dashboardResponse = await request(app.getHttpServer())
        .get("/api/v1/analytics/dashboard")
        .set("Authorization", bearerToken(evaluationFlow.accessToken))
        .expect(200);

      expect(dashboardResponse.body.data).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            project_id: evaluationFlow.projectId,
            project_title: "Solar-Powered Community Water System",
            proponent_name: "Greenfield Waterworks Cooperative",
            sector: "Renewable Energy",
            success_score: expect.any(Number),
            confidence_score: expect.any(Number),
            status_label: expect.any(String),
            evaluated_at: expect.any(String),
            section_factors: expect.arrayContaining([
              expect.objectContaining({
                factor_name: expect.any(String),
                success_label: expect.any(String),
              }),
            ]),
          }),
        ]),
      );

      const persistedProject = await prisma.project.findUnique({
        where: { id: evaluationFlow.projectId },
        select: {
          project_title: true,
          sector: true,
          meta_evaluation: {
            select: {
              overall_success_rate: true,
              overall_confidence: true,
              status_label: true,
              evaluated_at: true,
            },
          },
        },
      });

      expect(persistedProject?.meta_evaluation).not.toBeNull();
      expect(persistedProject?.meta_evaluation?.status_label).toBeDefined();
    });

    it("denies dashboard access to unauthenticated users", async () => {
      await request(app.getHttpServer())
        .get("/api/v1/analytics/dashboard")
        .expect(401);
    });
  });

  describe("Evaluation workflow", () => {
    it("uploads documents and triggers evaluation", async () => {
      const evaluationFlow = await runEvaluationFlow(
        app.getHttpServer(),
        evaluator,
      );

      expect(mockMlClientService.evaluateProject).toHaveBeenCalledWith({
        proposal_content: evaluationFlow.proposalContent,
        tna_content: evaluationFlow.tnaContent,
      });

      expect(evaluationFlow.evaluationResponse.body.data.message).toBe(
        "Evaluation completed successfully",
      );
    });

    it("persists evaluation details and section classifications", async () => {
      const evaluationFlow = await runEvaluationFlow(
        app.getHttpServer(),
        evaluator,
      );

      const evaluationRecord = await prisma.metaEvaluation.findFirst({
        where: { project_id: evaluationFlow.projectId },
      });

      expect(evaluationRecord).not.toBeNull();

      const evaluationDetailsResponse = await request(app.getHttpServer())
        .get(`/api/v1/evaluation/${evaluationFlow.projectId}`)
        .set("Authorization", bearerToken(evaluationFlow.accessToken))
        .expect(200);

      expect(evaluationDetailsResponse.body.data.project_id).toBe(
        evaluationFlow.projectId,
      );
      expect(evaluationDetailsResponse.body.data.section_results).toHaveLength(
        3,
      );
      expect(
        evaluationDetailsResponse.body.data.section_results.map(
          (section: { section_name: string; success_label: SuccessLabel }) => ({
            section_name: section.section_name,
            success_label: section.success_label,
          }),
        ),
      ).toEqual([
        {
          section_name: "Technical Viability",
          success_label: SuccessLabel.High,
        },
        {
          section_name: "Financial Viability",
          success_label: SuccessLabel.Medium,
        },
        {
          section_name: "Market Potential",
          success_label: SuccessLabel.High,
        },
      ]);
    });

    it("saves prediction feedback with section classifications", async () => {
      const evaluationFlow = await runEvaluationFlow(
        app.getHttpServer(),
        evaluator,
      );

      const feedbackPayload = {
        marketing_label: SuccessLabel.High,
        technological_label: SuccessLabel.Medium,
        financial_label: SuccessLabel.High,
        management_label: SuccessLabel.High,
        socio_economic_label: SuccessLabel.Medium,
        environmental_label: SuccessLabel.Low,
      };

      const submitFeedbackResponse = await request(app.getHttpServer())
        .post(`/api/v1/evaluation/${evaluationFlow.projectId}/feedback`)
        .set("Authorization", bearerToken(evaluationFlow.accessToken))
        .send(feedbackPayload)
        .expect(201);

      expect(submitFeedbackResponse.body.data).toEqual(
        expect.objectContaining({
          message: "Evaluation feedback submitted successfully",
          project_id: evaluationFlow.projectId,
          feedback_state: {
            submitted: true,
            submitted_at: expect.any(String),
          },
        }),
      );

      const persistedFeedback = await prisma.evaluationFeedback.findMany({
        where: {
          submitted_by: evaluator.id,
          evaluation: {
            project_section: {
              project_id: evaluationFlow.projectId,
            },
          },
        },
        select: {
          marketing_label: true,
          technological_label: true,
          financial_label: true,
          management_label: true,
          socio_economic_label: true,
          environmental_label: true,
          submitted_by: true,
        },
      });

      expect(persistedFeedback).toHaveLength(1);
      expect(persistedFeedback[0]).toEqual({
        ...feedbackPayload,
        submitted_by: evaluator.id,
      });
    });

    it("updates recommendation fields", async () => {
      const evaluationFlow = await runEvaluationFlow(
        app.getHttpServer(),
        evaluator,
      );

      const evaluationDetailsResponse = await request(app.getHttpServer())
        .get(`/api/v1/evaluation/${evaluationFlow.projectId}`)
        .set("Authorization", bearerToken(evaluationFlow.accessToken))
        .expect(200);

      const firstSection = evaluationDetailsResponse.body.data
        .section_results[0] as {
        recommendation: { id: string };
      };

      const recommendationId = firstSection.recommendation.id;

      expect(recommendationId).toEqual(expect.any(String));

      const updatePayload = {
        title: "Refine implementation governance",
        description:
          "Introduce weekly governance checkpoints and risk tracking.",
        impact_level: "Critical Impact",
      };

      const updateRecommendationResponse = await request(app.getHttpServer())
        .patch(`/api/v1/recommendations/${recommendationId}`)
        .set("Authorization", bearerToken(evaluationFlow.accessToken))
        .send(updatePayload)
        .expect(200);

      expect(updateRecommendationResponse.body.data.title).toBe(
        updatePayload.title,
      );
      expect(updateRecommendationResponse.body.data.description).toBe(
        updatePayload.description,
      );
      expect(updateRecommendationResponse.body.data.impact_level).toBe(
        updatePayload.impact_level,
      );

      const persistedRecommendation = await prisma.recommendation.findUnique({
        where: { id: recommendationId },
        select: {
          title: true,
          description: true,
          impact_level: true,
        },
      });

      expect(persistedRecommendation).toEqual({
        title: updatePayload.title,
        description: updatePayload.description,
        impact_level: updatePayload.impact_level,
      });
    });

    it("replaces recommendation action items", async () => {
      const evaluationFlow = await runEvaluationFlow(
        app.getHttpServer(),
        evaluator,
      );

      const evaluationDetailsResponse = await request(app.getHttpServer())
        .get(`/api/v1/evaluation/${evaluationFlow.projectId}`)
        .set("Authorization", bearerToken(evaluationFlow.accessToken))
        .expect(200);

      const firstSection = evaluationDetailsResponse.body.data
        .section_results[0] as {
        recommendation: { id: string };
      };

      const recommendationId = firstSection.recommendation.id;

      expect(recommendationId).toEqual(expect.any(String));

      const actionItemsPayload = {
        action_items: [
          {
            description: "Create a weekly implementation review.",
            display_order: 1,
          },
          {
            description: "Track critical risks with assigned owners.",
            display_order: 2,
          },
        ],
      };

      const updateActionItemsResponse = await request(app.getHttpServer())
        .patch(`/api/v1/recommendations/${recommendationId}/action-items`)
        .set("Authorization", bearerToken(evaluationFlow.accessToken))
        .send(actionItemsPayload)
        .expect(200);

      expect(updateActionItemsResponse.body.data).toHaveLength(2);
      expect(updateActionItemsResponse.body.data).toEqual(
        actionItemsPayload.action_items.map((item) =>
          expect.objectContaining(item),
        ),
      );

      const persistedActionItems = await prisma.actionItem.findMany({
        where: { recommendation_id: recommendationId },
        select: {
          description: true,
          display_order: true,
        },
        orderBy: { display_order: "asc" },
      });

      expect(persistedActionItems).toEqual(actionItemsPayload.action_items);
    });
  });

  describe("Project management", () => {
    it("lists projects in default and minimal views", async () => {
      const evaluationFlow = await runEvaluationFlow(
        app.getHttpServer(),
        evaluator,
      );

      const projectsResponse = await request(app.getHttpServer())
        .get("/api/v1/projects")
        .set("Authorization", bearerToken(evaluationFlow.accessToken))
        .expect(200);

      const projectsPayload = projectsResponse.body.data as
        | Array<{ project_title?: string }>
        | {
            data?: Array<{ project_title?: string }>;
            meta?: {
              page?: number;
              limit?: number;
              totalCount?: number;
            };
          };

      const projectItems = Array.isArray(projectsPayload)
        ? projectsPayload
        : (projectsPayload.data ?? []);

      expect(Array.isArray(projectItems)).toBe(true);
      expect(projectItems).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            project_title: "Solar-Powered Community Water System",
          }),
        ]),
      );

      if (!Array.isArray(projectsPayload) && projectsPayload.meta) {
        expect(projectsPayload.meta).toEqual(
          expect.objectContaining({
            page: expect.any(Number),
            limit: expect.any(Number),
            totalCount: expect.any(Number),
          }),
        );
      }

      const minimalProjectsResponse = await request(app.getHttpServer())
        .get("/api/v1/projects")
        .query({ view: "minimal" })
        .set("Authorization", bearerToken(evaluationFlow.accessToken))
        .expect(200);

      const minimalPayload = minimalProjectsResponse.body.data as
        | Array<{ project_title?: string; proponent_name?: string }>
        | {
            data?: Array<{ project_title?: string; proponent_name?: string }>;
          };

      const minimalItems = Array.isArray(minimalPayload)
        ? minimalPayload
        : (minimalPayload.data ?? []);

      expect(minimalItems).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            project_title: "Solar-Powered Community Water System",
            proponent_name: "Greenfield Waterworks Cooperative",
          }),
        ]),
      );
    });

    it("filters projects by status, proponent, and search query", async () => {
      const evaluationFlow = await runEvaluationFlow(
        app.getHttpServer(),
        evaluator,
      );

      const persistedProject = await prisma.project.findUnique({
        where: { id: evaluationFlow.projectId },
        select: {
          id: true,
          status: true,
          proponent_id: true,
        },
      });

      expect(persistedProject).not.toBeNull();

      const statusFilteredResponse = await request(app.getHttpServer())
        .get("/api/v1/projects")
        .query({
          page: 1,
          limit: 5,
          status: ProjectStatus.INPROGRESS,
        })
        .set("Authorization", bearerToken(evaluationFlow.accessToken))
        .expect(200);

      const statusFilteredPayload = statusFilteredResponse.body.data as
        | Array<{ id?: string; status?: ProjectStatus }>
        | {
            data?: Array<{ id?: string; status?: ProjectStatus }>;
            meta?: { totalCount?: number };
          };

      const statusFilteredItems = Array.isArray(statusFilteredPayload)
        ? statusFilteredPayload
        : (statusFilteredPayload.data ?? []);

      expect(statusFilteredItems).toEqual([
        expect.objectContaining({
          id: persistedProject?.id,
          status: ProjectStatus.INPROGRESS,
        }),
      ]);

      if (!Array.isArray(statusFilteredPayload)) {
        expect(statusFilteredPayload.meta?.totalCount).toBe(1);
      }

      const proponentFilteredResponse = await request(app.getHttpServer())
        .get("/api/v1/projects")
        .query({
          page: 1,
          limit: 5,
          proponent_id: persistedProject?.proponent_id,
        })
        .set("Authorization", bearerToken(evaluationFlow.accessToken))
        .expect(200);

      const proponentFilteredPayload = proponentFilteredResponse.body.data as
        | Array<{ id?: string; project_title?: string }>
        | {
            data?: Array<{ id?: string; project_title?: string }>;
            meta?: { totalCount?: number };
          };

      const proponentFilteredItems = Array.isArray(proponentFilteredPayload)
        ? proponentFilteredPayload
        : (proponentFilteredPayload.data ?? []);

      expect(proponentFilteredItems).toEqual([
        expect.objectContaining({
          id: persistedProject?.id,
          project_title: "Solar-Powered Community Water System",
        }),
      ]);

      if (!Array.isArray(proponentFilteredPayload)) {
        expect(proponentFilteredPayload.meta?.totalCount).toBe(1);
      }

      const searchFilteredResponse = await request(app.getHttpServer())
        .get("/api/v1/projects")
        .query({
          page: 1,
          limit: 5,
          search: "Solar-Powered Community Water System",
        })
        .set("Authorization", bearerToken(evaluationFlow.accessToken))
        .expect(200);

      const searchFilteredPayload = searchFilteredResponse.body.data as
        | Array<{ id?: string; project_title?: string }>
        | {
            data?: Array<{ id?: string; project_title?: string }>;
            meta?: { totalCount?: number };
          };

      const searchFilteredItems = Array.isArray(searchFilteredPayload)
        ? searchFilteredPayload
        : (searchFilteredPayload.data ?? []);

      expect(searchFilteredItems).toEqual([
        expect.objectContaining({
          id: persistedProject?.id,
          project_title: "Solar-Powered Community Water System",
        }),
      ]);

      if (!Array.isArray(searchFilteredPayload)) {
        expect(searchFilteredPayload.meta?.totalCount).toBe(1);
      }
    });

    it("returns project status counts", async () => {
      const evaluationFlow = await runEvaluationFlow(
        app.getHttpServer(),
        evaluator,
      );

      const statusCountsResponse = await request(app.getHttpServer())
        .get("/api/v1/projects/status-counts")
        .set("Authorization", bearerToken(evaluationFlow.accessToken))
        .expect(200);

      expect(statusCountsResponse.body.data).toEqual(
        expect.objectContaining({
          INPROGRESS: expect.any(Number),
          GRADUATED: expect.any(Number),
          TERMINATED: expect.any(Number),
          WITHDRAWN: expect.any(Number),
        }),
      );
      expect(statusCountsResponse.body.data.INPROGRESS).toBeGreaterThan(0);
    });

    it("updates project status endpoint", async () => {
      const evaluationFlow = await runEvaluationFlow(
        app.getHttpServer(),
        evaluator,
      );

      const repaymentRate = 82.5;

      const statusResponse = await request(app.getHttpServer())
        .patch(`/api/v1/projects/${evaluationFlow.projectId}/status`)
        .set("Authorization", bearerToken(evaluationFlow.accessToken))
        .send({
          status: ProjectStatus.GRADUATED,
          repayment_rate: repaymentRate,
        })
        .expect(200);

      expect(statusResponse.body.data.status).toBe(ProjectStatus.GRADUATED);
      expect(statusResponse.body.data.repayment_rate).toBe(repaymentRate);

      const persistedProject = await prisma.project.findUnique({
        where: { id: evaluationFlow.projectId },
        select: { status: true, repayment_rate: true },
      });

      expect(persistedProject?.status).toBe(ProjectStatus.GRADUATED);
      expect(persistedProject?.repayment_rate).toBe(repaymentRate);
    });

    it("updates project summary endpoint", async () => {
      const evaluationFlow = await runEvaluationFlow(
        app.getHttpServer(),
        evaluator,
      );

      const updateSummaryPayload = {
        project_title: "Updated Solar Water System",
        budget: "1500000",
        sector: "Water Infrastructure",
        proponent_name: "Updated Greenfield Cooperative",
      };

      const updateSummaryResponse = await request(app.getHttpServer())
        .patch(`/api/v1/projects/${evaluationFlow.projectId}/summary`)
        .set("Authorization", bearerToken(evaluationFlow.accessToken))
        .send(updateSummaryPayload)
        .expect(200);

      expect(updateSummaryResponse.body.data).toEqual(
        expect.objectContaining(updateSummaryPayload),
      );

      const persistedProject = await prisma.project.findUnique({
        where: { id: evaluationFlow.projectId },
        select: {
          project_title: true,
          budget: true,
          sector: true,
          proponent: {
            select: {
              name: true,
            },
          },
        },
      });

      expect(persistedProject).toEqual({
        project_title: updateSummaryPayload.project_title,
        budget: updateSummaryPayload.budget,
        sector: updateSummaryPayload.sector,
        proponent: {
          name: updateSummaryPayload.proponent_name,
        },
      });
    });

    it("exports projects with and without date range parameters", async () => {
      const evaluationFlow = await runEvaluationFlow(
        app.getHttpServer(),
        evaluator,
      );

      const exportResponse = await request(app.getHttpServer())
        .get("/api/v1/projects/export")
        .set("Authorization", bearerToken(evaluationFlow.accessToken))
        .expect(200);

      expect(exportResponse.body.data).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            project_title: "Solar-Powered Community Water System",
          }),
        ]),
      );

      const persistedProject = await prisma.project.findUnique({
        where: { id: evaluationFlow.projectId },
        select: { created_at: true },
      });

      expect(persistedProject?.created_at).toBeDefined();

      const projectCreatedDate = (persistedProject?.created_at ?? new Date())
        .toISOString()
        .slice(0, 10);

      const rangedExportResponse = await request(app.getHttpServer())
        .get("/api/v1/projects/export")
        .query({ startDate: projectCreatedDate, endDate: projectCreatedDate })
        .set("Authorization", bearerToken(evaluationFlow.accessToken))
        .expect(200);

      expect(rangedExportResponse.body.data).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            project_title: "Solar-Powered Community Water System",
          }),
        ]),
      );
    });

    it("exports a single project by id", async () => {
      const evaluationFlow = await runEvaluationFlow(
        app.getHttpServer(),
        evaluator,
      );

      const exportOneResponse = await request(app.getHttpServer())
        .get(`/api/v1/projects/export/${evaluationFlow.projectId}`)
        .set("Authorization", bearerToken(evaluationFlow.accessToken))
        .expect(200);

      expect(exportOneResponse.body.data).toEqual(
        expect.objectContaining({
          project_title: "Solar-Powered Community Water System",
          company_name: "Greenfield Waterworks Cooperative",
          project_status: ProjectStatus.INPROGRESS,
          section_factors: expect.arrayContaining([
            expect.objectContaining({
              factor_name: "Technical Viability",
              success_label: SuccessLabel.High,
            }),
          ]),
          recommendations: expect.any(Array),
        }),
      );
    });

    it("deletes a project endpoint", async () => {
      const evaluationFlow = await runEvaluationFlow(
        app.getHttpServer(),
        evaluator,
      );

      await request(app.getHttpServer())
        .delete(`/api/v1/projects/${evaluationFlow.projectId}`)
        .set("Authorization", bearerToken(evaluationFlow.accessToken))
        .expect(200);

      const deletedProject = await prisma.project.findUnique({
        where: { id: evaluationFlow.projectId },
      });

      expect(deletedProject).toBeNull();
    });
  });

  describe("User administration", () => {
    it("retrieves users summary and paginated users list", async () => {
      const adminLogin = await loginUser(
        app.getHttpServer(),
        admin.email,
        admin.password,
      );

      const summaryResponse = await request(app.getHttpServer())
        .get("/api/v1/users/summary")
        .set("Authorization", bearerToken(adminLogin.accessToken))
        .expect(200);

      expect(summaryResponse.body.data).toEqual(
        expect.objectContaining({
          total_users: expect.any(Number),
          total_administrators: expect.any(Number),
          total_evaluators: expect.any(Number),
          total_evaluations: expect.any(Number),
        }),
      );

      const allUsersResponse = await request(app.getHttpServer())
        .get("/api/v1/users/all")
        .query({ page: 1, limit: 5, search: "example.com" })
        .set("Authorization", bearerToken(adminLogin.accessToken))
        .expect(200);

      const allUsersPayload = allUsersResponse.body.data as
        | Array<{ email?: string; role?: Role }>
        | {
            data?: Array<{ email?: string; role?: Role }>;
            meta?: {
              page?: number;
              limit?: number;
              totalCount?: number;
            };
          };

      const usersItems = Array.isArray(allUsersPayload)
        ? allUsersPayload
        : (allUsersPayload.data ?? []);

      expect(usersItems).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            email: admin.email,
            role: Role.ADMIN,
          }),
          expect.objectContaining({
            email: evaluator.email,
            role: Role.EVALUATOR,
          }),
        ]),
      );

      const searchUsersResponse = await request(app.getHttpServer())
        .get("/api/v1/users/all")
        .query({ page: 1, limit: 5, search: "Evaluator" })
        .set("Authorization", bearerToken(adminLogin.accessToken))
        .expect(200);

      const searchUsersPayload = searchUsersResponse.body.data as
        | Array<{ email?: string; name?: string }>
        | {
            data?: Array<{ email?: string; name?: string }>;
            meta?: {
              page?: number;
              limit?: number;
              totalCount?: number;
            };
          };

      const searchUsersItems = Array.isArray(searchUsersPayload)
        ? searchUsersPayload
        : (searchUsersPayload.data ?? []);

      expect(searchUsersItems).toHaveLength(1);
      expect(searchUsersItems[0]).toEqual(
        expect.objectContaining({
          email: evaluator.email,
          name: "Evaluator User",
        }),
      );

      if (!Array.isArray(searchUsersPayload)) {
        expect(searchUsersPayload.meta?.totalCount).toBe(1);
      }
      if (!Array.isArray(allUsersPayload) && allUsersPayload.meta) {
        expect(allUsersPayload.meta).toEqual(
          expect.objectContaining({
            page: 1,
            limit: 5,
            totalCount: expect.any(Number),
          }),
        );
      }
    });

    it("updates user status and deletes user", async () => {
      const adminLogin = await loginUser(
        app.getHttpServer(),
        admin.email,
        admin.password,
      );

      const createUserResponse = await request(app.getHttpServer())
        .post("/api/v1/users/new")
        .set("Authorization", bearerToken(adminLogin.accessToken))
        .send({
          name: "Status Target",
          email: "status.target@example.com",
          role: Role.EVALUATOR,
          office: "DOST Region VI",
          position: "Evaluator",
        })
        .expect(201);

      const targetUserId = createUserResponse.body.data.id as string;

      const updateStatusResponse = await request(app.getHttpServer())
        .patch(`/api/v1/users/${targetUserId}/status`)
        .set("Authorization", bearerToken(adminLogin.accessToken))
        .send({ status: UserStatus.DEACTIVATED })
        .expect(200);

      expect(updateStatusResponse.body.data.status).toBe(
        UserStatus.DEACTIVATED,
      );

      const deactivatedUser = await prisma.user.findUnique({
        where: { id: targetUserId },
        select: { status: true },
      });

      expect(deactivatedUser?.status).toBe(UserStatus.DEACTIVATED);

      await request(app.getHttpServer())
        .delete(`/api/v1/users/${targetUserId}/delete`)
        .set("Authorization", bearerToken(adminLogin.accessToken))
        .expect(200);

      const deletedUser = await prisma.user.findUnique({
        where: { id: targetUserId },
      });

      expect(deletedUser).toBeNull();
    });

    it("creates users with email delivery and resends temporary passwords for expired users", async () => {
      const adminLogin = await loginUser(
        app.getHttpServer(),
        admin.email,
        admin.password,
      );

      const createUserResponse = await request(app.getHttpServer())
        .post("/api/v1/users/new")
        .set("Authorization", bearerToken(adminLogin.accessToken))
        .send({
          name: "Email Recipient",
          email: "email.recipient@example.com",
          role: Role.EVALUATOR,
          office: "DOST Region VI",
          position: "Evaluator",
        })
        .expect(201);

      const firstTemporaryPasswordCall =
        mockMailService.sendTemporaryPasswordEmail.mock.calls.find(
          ([recipient, , , isResend]) =>
            recipient === "email.recipient@example.com" && isResend === false,
        );

      expect(firstTemporaryPasswordCall).toBeDefined();

      const firstTemporaryPassword = firstTemporaryPasswordCall?.[1] as string;

      expect(createUserResponse.body.data.status).toBe(UserStatus.PENDING);
      expect(
        mockMailService.sendTemporaryPasswordEmail,
      ).toHaveBeenNthCalledWith(
        1,
        "email.recipient@example.com",
        expect.any(String),
        expect.any(Date),
        false,
      );
      expect(mockMailService.sendTemporaryPasswordEmail).toHaveBeenCalledWith(
        "email.recipient@example.com",
        firstTemporaryPassword,
        expect.any(Date),
        false,
      );

      const createdUser = await prisma.user.findUnique({
        where: { email: "email.recipient@example.com" },
        select: { id: true, status: true, password_must_change: true },
      });

      expect(createdUser).not.toBeNull();
      expect(createdUser?.status).toBe(UserStatus.PENDING);
      expect(createdUser?.password_must_change).toBe(true);

      await prisma.user.update({
        where: { id: createdUser!.id },
        data: { status: UserStatus.EXPIRED },
      });

      await request(app.getHttpServer())
        .post("/api/v1/auth/login")
        .send({
          email: "email.recipient@example.com",
          password: firstTemporaryPassword,
        })
        .expect(401)
        .expect((response) => {
          expect(response.body.message).toBe(
            "Your temporary password has expired. Please contact your administrator to request a new temporary password.",
          );
        });

      await request(app.getHttpServer())
        .patch(`/api/v1/users/${createdUser!.id}/resend-temp-password`)
        .set("Authorization", bearerToken(adminLogin.accessToken))
        .expect(200);

      const resentTemporaryPasswordCall =
        mockMailService.sendTemporaryPasswordEmail.mock.calls.find(
          ([recipient, , , isResend]) =>
            recipient === "email.recipient@example.com" && isResend === true,
        );

      expect(resentTemporaryPasswordCall).toBeDefined();

      const resentTemporaryPassword =
        resentTemporaryPasswordCall?.[1] as string;

      expect(resentTemporaryPassword).not.toBe(firstTemporaryPassword);
      expect(
        mockMailService.sendTemporaryPasswordEmail,
      ).toHaveBeenNthCalledWith(
        2,
        "email.recipient@example.com",
        expect.any(String),
        expect.any(Date),
        true,
      );
      expect(mockMailService.sendTemporaryPasswordEmail).toHaveBeenCalledWith(
        "email.recipient@example.com",
        resentTemporaryPassword,
        expect.any(Date),
        true,
      );

      const resentUser = await prisma.user.findUnique({
        where: { id: createdUser!.id },
        select: {
          status: true,
          password_must_change: true,
        },
      });

      expect(resentUser).toEqual({
        status: UserStatus.PENDING,
        password_must_change: true,
      });
    });
  });

  describe("Settings flow", () => {
    it("retrieves profile info for authenticated user", async () => {
      const evaluatorLogin = await loginUser(
        app.getHttpServer(),
        evaluator.email,
        evaluator.password,
      );

      const profileInfoResponse = await request(app.getHttpServer())
        .get("/api/v1/users/profile-info")
        .set("Authorization", bearerToken(evaluatorLogin.accessToken))
        .expect(200);

      expect(profileInfoResponse.body.data).toEqual(
        expect.objectContaining({
          name: "Evaluator User",
          email: evaluator.email,
          office: "DOST Region VI",
          position: "Evaluator",
          is_first_login: false,
        }),
      );
    });

    it("updates profile info for authenticated user", async () => {
      const evaluatorLogin = await loginUser(
        app.getHttpServer(),
        evaluator.email,
        evaluator.password,
      );

      await request(app.getHttpServer())
        .patch("/api/v1/users/change-profile-info")
        .set("Authorization", bearerToken(evaluatorLogin.accessToken))
        .send({
          new_name: "Evaluator Updated",
          new_office: "DOST Region VI - Updated",
          new_position: "Senior Evaluator",
        })
        .expect(200);

      const updatedEvaluator = await prisma.user.findUnique({
        where: { id: evaluator.id },
        select: {
          name: true,
          office: true,
          position: true,
        },
      });

      expect(updatedEvaluator).toEqual({
        name: "Evaluator Updated",
        office: "DOST Region VI - Updated",
        position: "Senior Evaluator",
      });
    });

    it("completes first-login tour", async () => {
      await prisma.user.update({
        where: { id: evaluator.id },
        data: { is_first_login: true },
      });

      const evaluatorLogin = await loginUser(
        app.getHttpServer(),
        evaluator.email,
        evaluator.password,
      );

      await request(app.getHttpServer())
        .patch("/api/v1/users/complete-tour")
        .set("Authorization", bearerToken(evaluatorLogin.accessToken))
        .expect(200);

      const updatedEvaluator = await prisma.user.findUnique({
        where: { id: evaluator.id },
        select: { is_first_login: true },
      });

      expect(updatedEvaluator?.is_first_login).toBe(false);
    });

    it("changes password for authenticated user", async () => {
      const evaluatorLogin = await loginUser(
        app.getHttpServer(),
        evaluator.email,
        evaluator.password,
      );

      const newPassword = "EvaluatorChanged123!";

      const changePasswordResponse = await request(app.getHttpServer())
        .patch("/api/v1/users/change-password")
        .set("Authorization", bearerToken(evaluatorLogin.accessToken))
        .send({
          current_password: evaluator.password,
          new_password: newPassword,
        })
        .expect(200);

      expect(changePasswordResponse.body.data).toEqual(
        expect.objectContaining({
          access_token: expect.any(String),
          password_change_required: false,
        }),
      );

      await request(app.getHttpServer())
        .post("/api/v1/auth/login")
        .send({
          email: evaluator.email,
          password: evaluator.password,
        })
        .expect(401);

      const relogin = await loginUser(
        app.getHttpServer(),
        evaluator.email,
        newPassword,
      );

      expect(relogin.passwordChangeRequired).toBe(false);

      const profileResponse = await request(app.getHttpServer())
        .get("/api/v1/users/profile-info")
        .set("Authorization", bearerToken(relogin.accessToken))
        .expect(200);

      expect(profileResponse.body.data).toEqual(
        expect.objectContaining({
          name: "Evaluator User",
          email: evaluator.email,
        }),
      );
    });
  });
});
