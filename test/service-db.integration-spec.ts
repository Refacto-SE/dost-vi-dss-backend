import * as bcrypt from "bcrypt";
import * as dotenv from "dotenv";
import {
  InternalServerErrorException,
  UnauthorizedException,
} from "@nestjs/common";
import * as path from "path";
import { PrismaService } from "@/prisma/prisma.service";
import { UsersRepository } from "@/users/repositories";
import { UserPasswordHelperService } from "@/users/services/user-password-helper.service";
import { UserAdminAccountService } from "@/users/services/user-admin-account.service";
import { UserProfileService } from "@/users/services/user-profile.service";
import { UserMaintenanceService } from "@/users/services/user-maintenance.service";
import { MailService } from "@/users/mail/mail.service";
import { UserSessionRepository } from "@/auth/repositories/user-session.repository";
import { AuthSessionService } from "@/auth/services/auth-session.service";
import { SystemConfigService } from "@/system-config/system-config.service";
import { ProponentRepository } from "@/project-proposal/repositories/proponent.repository";
import { ProjectRepository } from "@/project-proposal/repositories/project.repository";
import { ProjectCreationService } from "@/project-proposal/services/project-creation.service";
import { ProjectUpdateService } from "@/project-proposal/services/project-update.service";
import { ProponentManagementService } from "@/project-proposal/services/proponent-management.service";
import { ProjectProposalService } from "@/project-proposal/project-proposal.service";
import { ProjectValidator } from "@/project-proposal/validators/project.validator";
import { TrainingDataRepository } from "@/evaluation/repositories/training-data.repository";
import { EvaluationAggregateRepository } from "@/evaluation/repositories/evaluation-aggregate.repository";
import { RecommendationRepository } from "@/evaluation/repositories/recommendation.repository";
import { EvaluationStorageService } from "@/evaluation/services/evaluation-storage.service";
import { FeedbackService } from "@/evaluation/services/feedback.service";
import { StatusLabelClassifierService } from "@/evaluation/services/status-label-classifier.service";
import { TrainingDataService } from "@/evaluation/services/training-data.service";
import { DashboardService } from "@/analytics/services/dashboard.service";
import { AnalyticsRepository } from "@/analytics/repositories";
import { MLResponseDto } from "@/ml-client/dto/ml-response.dto";
import {
  Role,
  ProjectStatus,
  SuccessLabel,
  UserStatus,
} from "@/generated/prisma/enums";

const SECTION_ROWS = [
  {
    id: "550e8400-e29b-41d4-a716-446655440001",
    name: "Technical Viability",
    description:
      "Evaluates technical feasibility, innovation level, and implementation readiness of the proposed project",
    display_order: 1,
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440002",
    name: "Financial Viability",
    description:
      "Assesses budget adequacy, financial sustainability, and resource allocation efficiency",
    display_order: 2,
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440003",
    name: "Market Potential",
    description:
      "Analyzes market opportunity, competitive landscape, and commercialization potential",
    display_order: 3,
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440004",
    name: "Management Capability",
    description:
      "Assesses leadership quality, decision-making processes, and strategic planning capabilities",
    display_order: 4,
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440005",
    name: "Socio-Economic Impact",
    description:
      "Evaluates potential social benefits, economic contributions, and community development impact",
    display_order: 5,
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440006",
    name: "Environmental and Health Impact & Gender Sensitivity",
    description:
      "Assesses environmental sustainability, health and safety considerations, and gender inclusivity",
    display_order: 6,
  },
] as const;

dotenv.config({ path: path.join(process.cwd(), ".env.test") });

function getRequiredTestEnvVar(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is not defined in .env.test`);
  }

  return value;
}

const TEST_DATABASE_URL = getRequiredTestEnvVar("DATABASE_URL_TEST");
const TEST_DIRECT_URL = getRequiredTestEnvVar("DIRECT_URL_TEST");

function loadTestEnv() {
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  process.env.DIRECT_URL = TEST_DIRECT_URL;

  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is required for integration tests. Set it in .env.test variable.",
    );
  }
}

async function resetDatabase(prisma: PrismaService) {
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE
      "action_item",
      "recommendation",
      "explanation",
      "evaluation_feedback",
      "evaluation",
      "training_data",
      "project_section",
      "analysis_summary",
      "ai_summary",
      "meta_evaluation",
      "model_version",
      "project",
      "proponent",
      "user_session",
      "user",
      "section",
      "system_config"
    RESTART IDENTITY CASCADE;
  `);

  await prisma.section.createMany({
    data: SECTION_ROWS.map((section) => ({ ...section })),
  });
}

function buildMlResponse(sectionId: string): MLResponseDto {
  return {
    proponent: {
      name: "Northwind Ventures",
      email: "northwind@example.com",
      address: "Iloilo City",
      contact_number: "09171234567",
    },
    project: {
      project_title: "Smart Agri Hub",
      budget: "2500000",
      sector: "Agriculture",
    },
    meta_evaluation: {
      overall_success_rate: 82,
      overall_confidence: 88,
      status_label: "Will be recomputed",
      recommendationSummary: "Proceed with phase one implementation.",
    },
    analysis_summary: {
      strengths: "Strong technical team and validated pilot.",
      areas_for_attention: "Improve market onboarding playbook.",
      market_assessment: "High demand in adjacent municipalities.",
    },
    record: {
      profit_status: "For Profit",
      organization_type: "Cooperative",
      enterprise_type: "Micro",
      years_operated: 7,
      total_workers: 18,
      ifund: 500000,
      total_project_cost: 2500000,
      proponent_equity: 600000,
      marketing_aspect: "Strong demand from local farming groups.",
      technological_aspect: "Pilot uses proven automation and storage systems.",
      financial_aspect: "Budget is balanced with contingency allocations.",
      management_aspect: "Management structure is defined and accountable.",
      socio_economic_aspect:
        "Project supports local livelihoods and food security.",
      environmental_aspect:
        "Project has low environmental impact with efficiency gains.",
    },
    sections: [
      {
        section_name: "Technical Viability",
        section_id: sectionId,
        success_label: SuccessLabel.High,
        confidence_score: 91,
        explanation: {
          reasoning: "Architecture and roadmap are complete.",
          key_insights: "Implementation risks are low.",
        },
        recommendations: [
          {
            category: "Technical",
            impact_level: "High Impact",
            title: "Formalize rollout checkpoints",
            description: "Add measurable technical milestones by quarter.",
            display_order: 1,
            action_items: [
              {
                description: "Publish acceptance criteria for pilot sites.",
                display_order: 1,
              },
              {
                description: "Finalize disaster recovery runbook.",
                display_order: 2,
              },
            ],
          },
        ],
        model_version: {
          model_name: "tech-viability-model",
          version_tag: "v1.0.0",
          storage_path: "models/tech/v1.0.0",
        },
      },
    ],
  };
}

describe("Service Layer DB Integration", () => {
  let prisma: PrismaService;
  let usersRepository: UsersRepository;
  let userAdminAccountService: UserAdminAccountService;
  let userProfileService: UserProfileService;
  let userMaintenanceService: UserMaintenanceService;
  let userSessionRepository: UserSessionRepository;
  let systemConfigService: SystemConfigService;
  let authSessionService: AuthSessionService;
  let proponentRepository: ProponentRepository;
  let projectRepository: ProjectRepository;
  let projectCreationService: ProjectCreationService;
  let projectProposalService: ProjectProposalService;
  let trainingDataRepository: TrainingDataRepository;
  let evaluationAggregateRepository: EvaluationAggregateRepository;
  let recommendationRepository: RecommendationRepository;
  let evaluationStorageService: EvaluationStorageService;
  let feedbackService: FeedbackService;
  let trainingDataService: TrainingDataService;
  let dashboardService: DashboardService;
  let mailServiceMock: {
    sendTemporaryPasswordEmail: jest.Mock;
  };

  beforeAll(async () => {
    loadTestEnv();
    prisma = new PrismaService();
    await prisma.$connect();

    usersRepository = new UsersRepository(prisma);
    const passwordHelper = new UserPasswordHelperService();
    mailServiceMock = {
      sendTemporaryPasswordEmail: jest.fn().mockResolvedValue(undefined),
    };

    userAdminAccountService = new UserAdminAccountService(
      usersRepository,
      mailServiceMock as unknown as MailService,
      passwordHelper,
    );
    userProfileService = new UserProfileService(
      usersRepository,
      passwordHelper,
    );
    userMaintenanceService = new UserMaintenanceService(usersRepository);

    userSessionRepository = new UserSessionRepository(prisma);
    systemConfigService = new SystemConfigService(prisma);
    authSessionService = new AuthSessionService(
      userSessionRepository,
      systemConfigService,
    );

    proponentRepository = new ProponentRepository(prisma);
    projectRepository = new ProjectRepository(prisma);
    projectCreationService = new ProjectCreationService(projectRepository);
    const proponentManagementService = new ProponentManagementService(
      proponentRepository,
    );
    const projectUpdateService = new ProjectUpdateService(projectRepository);
    const projectValidator = new ProjectValidator(projectRepository);
    trainingDataRepository = new TrainingDataRepository(prisma);
    projectProposalService = new ProjectProposalService(
      projectRepository,
      trainingDataRepository,
      prisma,
      projectValidator,
      proponentManagementService,
      projectUpdateService,
      projectCreationService,
    );

    evaluationAggregateRepository = new EvaluationAggregateRepository();
    recommendationRepository = new RecommendationRepository(prisma);
    trainingDataService = new TrainingDataService(
      trainingDataRepository,
      projectRepository,
    );
    evaluationStorageService = new EvaluationStorageService(
      prisma,
      projectRepository,
      proponentRepository,
      evaluationAggregateRepository,
      systemConfigService,
      new StatusLabelClassifierService(),
      trainingDataService,
    );
    feedbackService = new FeedbackService(prisma);

    dashboardService = new DashboardService(new AnalyticsRepository(prisma));
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.onModuleDestroy();
  });

  it("creates pending users with temporary-password metadata (users module)", async () => {
    let temporaryPasswordFromMail = "";

    mailServiceMock.sendTemporaryPasswordEmail.mockImplementation(
      (_email: string, temporaryPassword: string) => {
        temporaryPasswordFromMail = temporaryPassword;
      },
    );

    const created = await userAdminAccountService.adminAddUser(
      "Evaluator One",
      "evaluator.one@example.com",
      Role.EVALUATOR,
      "DOST Region VI",
      "Evaluator",
    );

    const stored = await prisma.user.findUnique({
      where: { email: "evaluator.one@example.com" },
    });

    expect(created.email).toBe("evaluator.one@example.com");
    expect(created.status).toBe(UserStatus.PENDING);
    expect(stored).toBeTruthy();
    expect(stored?.password_must_change).toBe(true);
    expect(stored?.temporary_password_issued_at).toBeInstanceOf(Date);
    expect(stored?.password_change_deadline_at).toBeInstanceOf(Date);
    expect(stored?.password_hash).not.toBe(temporaryPasswordFromMail);
    expect(mailServiceMock.sendTemporaryPasswordEmail).toHaveBeenCalledTimes(1);
  });

  it("rolls back user creation when temporary-password email send fails", async () => {
    mailServiceMock.sendTemporaryPasswordEmail.mockRejectedValue(
      new Error("smtp down"),
    );

    await expect(
      userAdminAccountService.adminAddUser(
        "Evaluator Two",
        "evaluator.two@example.com",
        Role.EVALUATOR,
        "DOST Region VI",
        "Evaluator",
      ),
    ).rejects.toThrow(InternalServerErrorException);

    const stored = await prisma.user.findUnique({
      where: { email: "evaluator.two@example.com" },
    });

    expect(stored).toBeNull();
  });

  it("transitions user from PENDING to ACTIVE after temporary password change", async () => {
    let temporaryPasswordFromMail = "";

    mailServiceMock.sendTemporaryPasswordEmail.mockImplementation(
      (_email: string, temporaryPassword: string) => {
        temporaryPasswordFromMail = temporaryPassword;
      },
    );

    await userAdminAccountService.adminAddUser(
      "Evaluator Three",
      "evaluator.three@example.com",
      Role.EVALUATOR,
      "DOST Region VI",
      "Evaluator",
    );

    const pendingUser = await prisma.user.findUnique({
      where: { email: "evaluator.three@example.com" },
    });

    expect(pendingUser?.status).toBe(UserStatus.PENDING);
    expect(temporaryPasswordFromMail).not.toBe("");

    await userProfileService.changePassword(
      pendingUser!.id,
      temporaryPasswordFromMail,
      "NewSecurePass!123",
    );

    const activatedUser = await prisma.user.findUnique({
      where: { id: pendingUser!.id },
    });

    expect(activatedUser?.status).toBe(UserStatus.ACTIVE);
    expect(activatedUser?.password_must_change).toBe(false);
    expect(activatedUser?.password_change_deadline_at).toBeNull();
    expect(activatedUser?.temporary_password_issued_at).toBeNull();
    expect(activatedUser?.password_hash).not.toBe(pendingUser?.password_hash);
  });

  it("transitions overdue user from PENDING to EXPIRED", async () => {
    await userAdminAccountService.adminAddUser(
      "Evaluator Four",
      "evaluator.four@example.com",
      Role.EVALUATOR,
      "DOST Region VI",
      "Evaluator",
    );

    const pendingUser = await prisma.user.findUnique({
      where: { email: "evaluator.four@example.com" },
    });

    expect(pendingUser?.status).toBe(UserStatus.PENDING);

    await authSessionService.createSession(
      pendingUser!.id,
      "22222222-2222-4222-8222-222222222222",
      "refresh-token-for-expiry",
    );

    await prisma.user.update({
      where: { id: pendingUser!.id },
      data: {
        password_change_deadline_at: new Date(Date.now() - 60 * 1000),
      },
    });

    await userMaintenanceService.expireOverduePendingUsers();

    const expiredUser = await prisma.user.findUnique({
      where: { id: pendingUser!.id },
    });
    const revokedSession = await prisma.userSession.findUnique({
      where: { id: "22222222-2222-4222-8222-222222222222" },
    });

    expect(expiredUser?.status).toBe(UserStatus.EXPIRED);
    expect(revokedSession?.revoked_at).toBeInstanceOf(Date);
  });

  it("creates, validates, and revokes refresh sessions (auth module)", async () => {
    const user = await prisma.user.create({
      data: {
        name: "Session User",
        email: "session.user@example.com",
        password_hash: await bcrypt.hash("secret-pass", 10),
        role: Role.EVALUATOR,
        status: UserStatus.ACTIVE,
        office: "DOST Region VI",
        position: "Evaluator",
      },
    });

    await authSessionService.createSession(
      user.id,
      "11111111-1111-4111-8111-111111111111",
      "raw-refresh-token",
    );

    const savedSession = await prisma.userSession.findUnique({
      where: { id: "11111111-1111-4111-8111-111111111111" },
    });

    expect(savedSession).toBeTruthy();
    expect(savedSession?.refresh_token_hash).not.toBe("raw-refresh-token");

    await expect(
      authSessionService.validateRefreshSession(
        user.id,
        "11111111-1111-4111-8111-111111111111",
        "raw-refresh-token",
      ),
    ).resolves.toBeUndefined();

    await authSessionService.revokeSession(
      "11111111-1111-4111-8111-111111111111",
    );

    await expect(
      authSessionService.validateRefreshSession(
        user.id,
        "11111111-1111-4111-8111-111111111111",
        "raw-refresh-token",
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it("creates projects linked to proponents (project-proposal module)", async () => {
    const proponent = await proponentRepository.create({
      name: "ACME Cooperative",
      email: "acme@example.com",
      address: "Bacolod City",
      contact_number: "09000000000",
    });

    const created = await projectCreationService.createProject({
      proponent_id: proponent.id,
      project_title: "Cold Storage Expansion",
      budget: "1400000",
      sector: "Agriculture",
      status: ProjectStatus.INPROGRESS,
    });

    expect(created.proponent?.id).toBe(proponent.id);

    const persisted = await prisma.project.findUnique({
      where: { id: created.id },
      include: { proponent: true },
    });

    expect(persisted?.proponent.email).toBe("acme@example.com");
    expect(persisted?.status).toBe(ProjectStatus.INPROGRESS);
  });

  it("updates project status and reflects the change in status counts", async () => {
    const proponent = await proponentRepository.create({
      name: "Status Test Proponent",
      email: "status-test@example.com",
      address: "Iloilo City",
      contact_number: "09170000000",
    });

    const projectOne = await projectCreationService.createProject({
      proponent_id: proponent.id,
      project_title: "Project One",
      budget: "1000000",
      sector: "Agriculture",
      status: ProjectStatus.INPROGRESS,
    });

    const projectTwo = await projectCreationService.createProject({
      proponent_id: proponent.id,
      project_title: "Project Two",
      budget: "2000000",
      sector: "Health",
      status: ProjectStatus.INPROGRESS,
    });

    const initialCounts = await projectProposalService.getStatusCounts();

    expect(initialCounts).toEqual({
      INPROGRESS: 2,
      GRADUATED: 0,
      TERMINATED: 0,
      WITHDRAWN: 0,
    });

    const updatedProject = await projectProposalService.updateStatus(
      projectOne.id,
      {
        status: ProjectStatus.GRADUATED,
        repayment_rate: 100,
      },
    );

    expect(updatedProject.status).toBe(ProjectStatus.GRADUATED);
    expect(updatedProject.repayment_rate).toBe(100);

    const updatedCounts = await projectProposalService.getStatusCounts();

    expect(updatedCounts).toEqual({
      INPROGRESS: 1,
      GRADUATED: 1,
      TERMINATED: 0,
      WITHDRAWN: 0,
    });

    const persistedProject = await prisma.project.findUnique({
      where: { id: projectTwo.id },
    });

    expect(persistedProject?.status).toBe(ProjectStatus.INPROGRESS);
  });

  it("stores complete evaluation aggregate atomically (evaluation module)", async () => {
    const evaluator = await prisma.user.create({
      data: {
        name: "Evaluator Three",
        email: "evaluator.three@example.com",
        password_hash: await bcrypt.hash("secret-pass", 10),
        role: Role.EVALUATOR,
        status: UserStatus.ACTIVE,
        office: "DOST Region VI",
        position: "Evaluator",
      },
    });

    const mlResponse = buildMlResponse(SECTION_ROWS[0].id);

    const result = await evaluationStorageService.storeEvaluationResults(
      evaluator.id,
      mlResponse,
    );

    expect(result.message).toBe("Evaluation completed successfully");

    const meta = await prisma.metaEvaluation.findUnique({
      where: { project_id: result.projectId },
    });
    const analysis = await prisma.analysisSummary.findFirst({
      where: { meta_evaluation_id: meta?.id },
    });
    const aiSummary = await prisma.aISummary.findFirst({
      where: { meta_evaluation_id: meta?.id },
    });
    const projectSections = await prisma.project_Section.findMany({
      where: { project_id: result.projectId },
    });
    const evaluations = await prisma.evaluation.findMany({
      where: { project_section_id: projectSections[0]?.id },
    });
    const recommendationCount = await prisma.recommendation.count();
    const actionItemCount = await prisma.actionItem.count();

    expect(meta?.status_label).toBe("Likely Successful");
    expect(analysis?.strengths).toContain("Strong technical team");
    expect(aiSummary?.content).toContain("Proceed with phase one");
    expect(projectSections).toHaveLength(1);
    expect(evaluations).toHaveLength(1);
    expect(recommendationCount).toBe(1);
    expect(actionItemCount).toBe(2);
  });

  it("stores feedback and derives training-data labels for evaluated projects", async () => {
    const evaluator = await prisma.user.create({
      data: {
        name: "Evaluator Feedback",
        email: "evaluator.feedback@example.com",
        password_hash: await bcrypt.hash("secret-pass", 10),
        role: Role.EVALUATOR,
        status: UserStatus.ACTIVE,
        office: "DOST Region VI",
        position: "Evaluator",
      },
    });

    const result = await evaluationStorageService.storeEvaluationResults(
      evaluator.id,
      buildMlResponse(SECTION_ROWS[0].id),
    );

    const feedbackPayload = {
      marketing_label: SuccessLabel.High,
      technological_label: SuccessLabel.Medium,
      financial_label: SuccessLabel.High,
      management_label: SuccessLabel.High,
      socio_economic_label: SuccessLabel.Medium,
      environmental_label: SuccessLabel.Low,
    };

    await feedbackService.submitEvaluationFeedback(
      result.projectId,
      feedbackPayload,
      evaluator.id,
    );

    const persistedFeedback = await prisma.evaluationFeedback.findMany({
      where: {
        submitted_by: evaluator.id,
        evaluation: {
          project_section: {
            project_id: result.projectId,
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
      },
    });

    expect(persistedFeedback).toHaveLength(1);
    expect(persistedFeedback[0]).toEqual(feedbackPayload);

    const persistedTrainingData = await prisma.training_Data.findUnique({
      where: { project_id: result.projectId },
      select: {
        project_id: true,
        marketing_aspect: true,
      },
    });

    expect(persistedTrainingData).not.toBeNull();
    expect(persistedTrainingData?.project_id).toBe(result.projectId);
    expect(typeof persistedTrainingData?.marketing_aspect).toBe("string");

    const modeLabels = await feedbackService.getModeLabelsForProject(
      result.projectId,
    );

    expect(modeLabels).toEqual(feedbackPayload);
  });

  it("creates singleton config and validates threshold updates (system-config module)", async () => {
    const created = await systemConfigService.getSystemConfig();
    const existingRows = await prisma.systemConfig.findMany();

    expect(created.id).toBe(1);
    expect(existingRows).toHaveLength(1);

    const updated = await systemConfigService.updateThresholdSettings({
      likelySuccessfulMin: 85,
      moderateRiskMin: 65,
      atRiskMin: 45,
    });

    expect(updated.likelySuccessfulMin).toBe(85);

    await expect(
      systemConfigService.updateThresholdSettings({
        likelySuccessfulMin: 70,
        moderateRiskMin: 65,
        atRiskMin: 66,
      }),
    ).rejects.toThrow("Invalid threshold order");

    const unchanged = await systemConfigService.getThresholdSettings();
    expect(unchanged).toEqual({
      likelySuccessfulMin: 85,
      moderateRiskMin: 65,
      atRiskMin: 45,
    });
  });

  it("saves thresholds without retroactively reclassifying existing project status labels", async () => {
    const proponent = await proponentRepository.create({
      name: "Threshold Reclass Proponent",
      email: "threshold.reclass@example.com",
      address: "Iloilo City",
      contact_number: "09173334444",
    });

    const projectA = await projectCreationService.createProject({
      proponent_id: proponent.id,
      project_title: "Threshold Project A",
      budget: "1000000",
      sector: "Agriculture",
      status: "INPROGRESS",
    });
    const projectB = await projectCreationService.createProject({
      proponent_id: proponent.id,
      project_title: "Threshold Project B",
      budget: "2000000",
      sector: "Health",
      status: "INPROGRESS",
    });

    await prisma.metaEvaluation.create({
      data: {
        project_id: projectA.id,
        overall_success_rate: 70,
        overall_confidence: 90,
        status_label: "placeholder",
      },
    });
    await prisma.metaEvaluation.create({
      data: {
        project_id: projectB.id,
        overall_success_rate: 40,
        overall_confidence: 80,
        status_label: "placeholder",
      },
    });

    await systemConfigService.updateThresholdSettings({
      likelySuccessfulMin: 65,
      moderateRiskMin: 50,
      atRiskMin: 35,
    });

    const refreshedMeta = await prisma.metaEvaluation.findMany({
      where: {
        project_id: {
          in: [projectA.id, projectB.id],
        },
      },
      select: {
        project_id: true,
        status_label: true,
      },
    });

    expect(refreshedMeta).toHaveLength(2);
    expect(refreshedMeta).toEqual(
      expect.arrayContaining([
        {
          project_id: projectA.id,
          status_label: "placeholder",
        },
        {
          project_id: projectB.id,
          status_label: "placeholder",
        },
      ]),
    );
  });

  it("returns evaluated projects in dashboard shape (analytics module)", async () => {
    const evaluator = await prisma.user.create({
      data: {
        name: "Evaluator Four",
        email: "evaluator.four@example.com",
        password_hash: await bcrypt.hash("secret-pass", 10),
        role: Role.EVALUATOR,
        status: UserStatus.ACTIVE,
        office: "DOST Region VI",
        position: "Evaluator",
      },
    });

    await evaluationStorageService.storeEvaluationResults(
      evaluator.id,
      buildMlResponse(SECTION_ROWS[1].id),
    );

    const dashboard = await dashboardService.getDashboard();

    expect(dashboard).toHaveLength(1);
    expect(dashboard[0]).toMatchObject({
      project_title: "Smart Agri Hub",
      proponent_name: "Northwind Ventures",
      status_label: "Likely Successful",
    });
    expect(dashboard[0].section_factors).toHaveLength(1);
    expect(dashboard[0].section_factors[0]).toEqual({
      factor_name: "Financial Viability",
      success_label: SuccessLabel.High,
    });
  });

  it("deactivates user and revokes all active sessions atomically", async () => {
    // Create a user with ACTIVE status
    const user = await prisma.user.create({
      data: {
        name: "Evaluator Five",
        email: "evaluator.five@example.com",
        password_hash: await bcrypt.hash("secret-pass", 10),
        role: Role.EVALUATOR,
        status: UserStatus.ACTIVE,
        office: "DOST Region VI",
        position: "Evaluator",
      },
    });

    // Create multiple active sessions for this user
    await prisma.userSession.create({
      data: {
        user_id: user.id,
        refresh_token_hash: await bcrypt.hash("session-token-1", 10),
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      },
    });

    await prisma.userSession.create({
      data: {
        user_id: user.id,
        refresh_token_hash: await bcrypt.hash("session-token-2", 10),
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      },
    });

    // Verify both sessions are active (revoked_at is null)
    let activeSessions = await prisma.userSession.findMany({
      where: { user_id: user.id, revoked_at: null },
    });
    expect(activeSessions).toHaveLength(2);

    // Execute deactivation which should revoke sessions AND change status atomically
    const deactivatedUser =
      await usersRepository.executeDeactivationWithSessionRevoke(user.id);

    // Verify user status changed to DEACTIVATED
    expect(deactivatedUser.status).toBe(UserStatus.DEACTIVATED);

    // Verify all sessions are now revoked (revoked_at is set)
    activeSessions = await prisma.userSession.findMany({
      where: { user_id: user.id, revoked_at: null },
    });
    expect(activeSessions).toHaveLength(0);

    // Verify revoked_at was set on both sessions
    const revokedSessions = await prisma.userSession.findMany({
      where: { user_id: user.id },
    });
    expect(revokedSessions).toHaveLength(2);
    expect(revokedSessions.every((s) => s.revoked_at !== null)).toBe(true);
  });

  it("replaces recommendation action items atomically", async () => {
    // Create evaluation with recommendation and action items
    const evaluator = await prisma.user.create({
      data: {
        name: "Evaluator Six",
        email: "evaluator.six@example.com",
        password_hash: await bcrypt.hash("secret-pass", 10),
        role: Role.EVALUATOR,
        status: UserStatus.ACTIVE,
        office: "DOST Region VI",
        position: "Evaluator",
      },
    });

    await evaluationStorageService.storeEvaluationResults(
      evaluator.id,
      buildMlResponse(SECTION_ROWS[2].id),
    );

    // Get the created meta evaluation and project
    const metaEvaluation = await prisma.metaEvaluation.findFirst();
    const projectId = metaEvaluation!.project_id;

    // Query project sections and evaluations to find recommendation
    const projectSections = await prisma.project_Section.findMany({
      where: { project_id: projectId },
      include: {
        evaluations: {
          include: {
            recommendations: {
              include: { action_items: { orderBy: { display_order: "asc" } } },
            },
          },
        },
      },
    });

    const recommendation = projectSections[0].evaluations[0].recommendations;
    const originalActionItems = recommendation!.action_items;
    expect(originalActionItems).toHaveLength(2);

    // Replace action items with new ones using RecommendationRepository
    const newActionItems = await recommendationRepository.replaceActionItems(
      recommendation!.id,
      [
        { description: "New action item one", display_order: 1 },
        { description: "New action item two", display_order: 2 },
        { description: "New action item three", display_order: 3 },
      ],
    );

    // Verify new action items are created and old ones deleted
    expect(newActionItems).toHaveLength(3);
    expect(newActionItems[0].description).toBe("New action item one");
    expect(newActionItems[1].description).toBe("New action item two");
    expect(newActionItems[2].description).toBe("New action item three");

    // Verify old action items are gone
    const allActionItems = await prisma.actionItem.findMany({
      where: { recommendation_id: recommendation!.id },
    });
    expect(allActionItems).toHaveLength(3);
    expect(
      allActionItems.every(
        (ai) => !originalActionItems.map((oa) => oa.id).includes(ai.id),
      ),
    ).toBe(true);
  });

  it("removes user with cascading deletions", async () => {
    // Create a user
    const user = await prisma.user.create({
      data: {
        name: "User To Delete",
        email: "delete.user@example.com",
        password_hash: await bcrypt.hash("secret-pass", 10),
        role: Role.EVALUATOR,
        status: UserStatus.ACTIVE,
        office: "DOST Region VI",
        position: "Evaluator",
      },
    });

    const userId = user.id;

    // Create sessions for the user
    await prisma.userSession.create({
      data: {
        user_id: userId,
        refresh_token_hash: await bcrypt.hash("session-token", 10),
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      },
    });

    // Verify user and session exist
    let existingUser = await prisma.user.findUnique({ where: { id: userId } });
    let existingSessions = await prisma.userSession.findMany({
      where: { user_id: userId },
    });
    expect(existingUser).not.toBeNull();
    expect(existingSessions).toHaveLength(1);

    // Remove user
    await userAdminAccountService.removeUser(userId);

    // Verify user is deleted
    existingUser = await prisma.user.findUnique({ where: { id: userId } });
    expect(existingUser).toBeNull();

    // Verify sessions are cascaded deleted
    existingSessions = await prisma.userSession.findMany({
      where: { user_id: userId },
    });
    expect(existingSessions).toHaveLength(0);
  });
});
