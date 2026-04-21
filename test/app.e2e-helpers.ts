import { INestApplication } from "@nestjs/common";
import { PrismaService } from "@/prisma/prisma.service";
import { AUTH_CONSTANTS } from "@/auth/constants/auth.constants";
import { Role, SuccessLabel, UserStatus } from "@/generated/prisma/enums";
import supertest from "supertest";
import * as dotenv from "dotenv";
import * as fs from "fs/promises";
import * as path from "path";
import * as os from "os";

dotenv.config({ path: path.join(process.cwd(), ".env.test") });

export type MockMailService = {
  sendTemporaryPasswordEmail: jest.Mock;
};

export type MockMlClientService = {
  evaluateProject: jest.Mock;
  healthCheck: jest.Mock;
};

export type SeedUserPasswordHashes = {
  adminPassword: string;
  evaluatorPassword: string;
};

const sectionIds = {
  technical: "550e8400-e29b-41d4-a716-446655440001",
  financial: "550e8400-e29b-41d4-a716-446655440002",
  market: "550e8400-e29b-41d4-a716-446655440003",
} as const;

const uploadsDir = path.join(
  os.tmpdir(),
  `dost-vi-dss-backend-e2e-uploads-${process.pid}`,
);

const request = supertest;

export function getRequiredTestEnvVar(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is not defined in .env.test`);
  }

  return value;
}

export const TEST_DATABASE_URL = getRequiredTestEnvVar("DATABASE_URL_TEST");
export const TEST_DIRECT_URL = getRequiredTestEnvVar("DIRECT_URL_TEST");
export const TEST_ACCESS_SECRET = getRequiredTestEnvVar(
  "JWT_ACCESS_SECRET_TEST",
);
export const TEST_REFRESH_SECRET = getRequiredTestEnvVar(
  "JWT_REFRESH_SECRET_TEST",
);

export function bearerToken(token: string) {
  return `Bearer ${token}`;
}

export function extractRefreshCookie(
  setCookieHeader?: string | string[],
): string | null {
  if (!setCookieHeader) {
    return null;
  }

  const cookies = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : [setCookieHeader];

  for (const cookie of cookies) {
    if (!cookie.startsWith(`${AUTH_CONSTANTS.COOKIE_NAME}=`)) {
      continue;
    }

    const cookiePair = cookie.split(";")[0] ?? "";
    const [, value] = cookiePair.split("=");

    if (value) {
      return cookiePair;
    }
  }

  return null;
}

export function buildMlResponse() {
  return {
    proponent: {
      name: "Greenfield Waterworks Cooperative",
      email: "cooperative@example.com",
      address: "Iloilo City, Philippines",
      contact_number: "+63 123 456 7890",
    },
    project: {
      project_title: "Solar-Powered Community Water System",
      budget: "1200000",
      sector: "Renewable Energy",
    },
    sections: [
      {
        section_name: "Technical Viability",
        section_id: sectionIds.technical,
        success_label: SuccessLabel.High,
        confidence_score: 91.5,
        explanation: {
          reasoning:
            "The technical design is feasible and supported by the implementation plan.",
          key_insights:
            "Strong engineering approach and realistic deployment steps.",
        },
        recommendations: [
          {
            category: "Technical",
            impact_level: "High Impact",
            title: "Strengthen technical implementation",
            description:
              "Refine the deployment checklist and commissioning controls.",
            display_order: 1,
            action_items: [
              {
                description: "Document installation milestones",
                display_order: 1,
              },
              {
                description: "Add commissioning validation steps",
                display_order: 2,
              },
            ],
          },
        ],
        model_version: {
          model_name: "technical-model",
          version_tag: "v1",
          storage_path: "/models/technical-model-v1",
        },
      },
      {
        section_name: "Financial Viability",
        section_id: sectionIds.financial,
        success_label: SuccessLabel.Medium,
        confidence_score: 88.2,
        explanation: {
          reasoning:
            "The budget is adequate but contingency planning can be improved.",
          key_insights:
            "Funding is available, but cost controls should be tightened.",
        },
        recommendations: [
          {
            category: "Financial",
            impact_level: "Medium Impact",
            title: "Tighten financial controls",
            description:
              "Strengthen budget tracking and monthly variance review.",
            display_order: 1,
            action_items: [
              {
                description: "Create monthly budget reconciliation reports",
                display_order: 1,
              },
            ],
          },
        ],
        model_version: {
          model_name: "financial-model",
          version_tag: "v1",
          storage_path: "/models/financial-model-v1",
        },
      },
      {
        section_name: "Market Potential",
        section_id: sectionIds.market,
        success_label: SuccessLabel.High,
        confidence_score: 89.7,
        explanation: {
          reasoning:
            "The project addresses a real community need with clear demand.",
          key_insights:
            "Market relevance is strong and adoption risk is manageable.",
        },
        recommendations: [
          {
            category: "Market",
            impact_level: "High Impact",
            title: "Expand stakeholder engagement",
            description:
              "Broaden participation and communication with end users.",
            display_order: 1,
            action_items: [
              {
                description: "Schedule community feedback sessions",
                display_order: 1,
              },
              {
                description: "Prepare rollout communications materials",
                display_order: 2,
              },
            ],
          },
        ],
        model_version: {
          model_name: "market-model",
          version_tag: "v1",
          storage_path: "/models/market-model-v1",
        },
      },
    ],
    meta_evaluation: {
      overall_success_rate: 89.8,
      overall_confidence: 89.2,
      status_label: "Recommended for Approval",
      recommendationSummary:
        "The project is viable with targeted improvements in controls and implementation discipline.",
    },
    analysis_summary: {
      strengths:
        "Strong technical concept, sound community relevance, and workable financial structure.",
      areas_for_attention:
        "Improve documentation around contingency planning and go-live validation.",
      market_assessment:
        "The target beneficiaries show a strong need for the proposed water system.",
    },
    record: {
      profit_status: "For Profit",
      organization_type: "Cooperative",
      enterprise_type: "Micro",
      years_operated: 6,
      total_workers: 14,
      ifund: 400000,
      total_project_cost: 1200000,
      proponent_equity: 300000,
      marketing_aspect: "Strong beneficiary demand and local partnerships.",
      technological_aspect:
        "Implementation plan uses proven technology and phased rollout.",
      financial_aspect:
        "Budget has realistic allocation with room for contingencies.",
      management_aspect:
        "Project leadership has clear roles and reporting lines.",
      socio_economic_aspect:
        "Project improves water access and local productivity.",
      environmental_aspect:
        "Low environmental impact with positive sustainability outcomes.",
    },
  };
}

export async function resetUploadDir() {
  const tempRoot = path.resolve(os.tmpdir());
  const targetDir = path.resolve(uploadsDir);

  if (
    targetDir !== tempRoot &&
    !targetDir.startsWith(`${tempRoot}${path.sep}`)
  ) {
    throw new Error(
      `Refusing to remove non-temporary upload directory: ${targetDir}`,
    );
  }

  await fs.rm(targetDir, { recursive: true, force: true });
  await fs.mkdir(targetDir, { recursive: true });
}

export async function resetDatabase(prisma: PrismaService) {
  await prisma.$transaction(async (tx) => {
    await tx.actionItem.deleteMany();
    await tx.recommendation.deleteMany();
    await tx.explanation.deleteMany();
    await tx.evaluationFeedback.deleteMany();
    await tx.training_Data.deleteMany();
    await tx.evaluation.deleteMany();
    await tx.analysisSummary.deleteMany();
    await tx.aISummary.deleteMany();
    await tx.metaEvaluation.deleteMany();
    await tx.project_Section.deleteMany();
    await tx.project.deleteMany();
    await tx.model_Version.deleteMany();
    await tx.proponent.deleteMany();
    await tx.userSession.deleteMany();
    await tx.user.deleteMany();
    await tx.section.deleteMany();
    await tx.systemConfig.deleteMany();
  });
}

export async function seedCoreData(
  prisma: PrismaService,
  passwordHashes: SeedUserPasswordHashes,
) {
  const { adminPassword, evaluatorPassword } = passwordHashes;

  const [admin, evaluator] = await Promise.all([
    prisma.user.create({
      data: {
        name: "Admin User",
        email: "admin.e2e@example.com",
        password_hash: adminPassword,
        role: Role.ADMIN,
        status: UserStatus.ACTIVE,
        is_first_login: false,
        office: "DOST Region VI",
        position: "Administrator",
        created_at: new Date(),
        password_must_change: false,
        password_change_deadline_at: null,
        temporary_password_issued_at: null,
      },
    }),
    prisma.user.create({
      data: {
        name: "Evaluator User",
        email: "evaluator.e2e@example.com",
        password_hash: evaluatorPassword,
        role: Role.EVALUATOR,
        status: UserStatus.ACTIVE,
        is_first_login: false,
        office: "DOST Region VI",
        position: "Evaluator",
        created_at: new Date(),
        password_must_change: false,
        password_change_deadline_at: null,
        temporary_password_issued_at: null,
      },
    }),
  ]);

  await prisma.section.createMany({
    data: [
      {
        id: sectionIds.technical,
        name: "Technical Viability",
        description: "Technical viability section",
        display_order: 1,
      },
      {
        id: sectionIds.financial,
        name: "Financial Viability",
        description: "Financial viability section",
        display_order: 2,
      },
      {
        id: sectionIds.market,
        name: "Market Potential",
        description: "Market potential section",
        display_order: 3,
      },
    ],
  });

  return { admin, evaluator };
}

export async function loginUser(
  server: INestApplication["getHttpServer"],
  email: string,
  password: string,
) {
  const response = await request(server)
    .post("/api/v1/auth/login")
    .send({ email, password })
    .expect(201);

  const refreshCookie = extractRefreshCookie(response.headers["set-cookie"]);

  const responseBody = response.body as {
    data: {
      access_token: string;
      password_change_required: boolean;
    };
  };

  return {
    accessToken: responseBody.data.access_token,
    passwordChangeRequired: responseBody.data.password_change_required,
    refreshCookie,
    response,
  };
}

export async function createUserWithTemporaryPassword(
  server: INestApplication["getHttpServer"],
  accessToken: string,
  input: {
    name: string;
    email: string;
    role: Role;
    office: string;
    position: string;
  },
  mockMailService: MockMailService,
) {
  const createUserResponse = await request(server)
    .post("/api/v1/users/new")
    .set("Authorization", bearerToken(accessToken))
    .send(input)
    .expect(201);

  const temporaryPasswordCalls = mockMailService.sendTemporaryPasswordEmail.mock
    .calls as Array<[string, string, Date, boolean]>;

  const temporaryPasswordCall = temporaryPasswordCalls.find(
    ([recipient, , , isResend]) =>
      recipient === input.email && isResend === false,
  );

  expect(temporaryPasswordCall).toBeDefined();

  return {
    createUserResponse,
    temporaryPassword: temporaryPasswordCall?.[1] as string,
  };
}

export async function runEvaluationFlow(
  server: INestApplication["getHttpServer"],
  evaluator: { id: string; email: string; password: string },
) {
  const login = await loginUser(server, evaluator.email, evaluator.password);

  const uploadResponse = await request(server)
    .post("/api/v1/files/upload")
    .set("Authorization", bearerToken(login.accessToken))
    .attach("project_proposal", Buffer.from("proposal content"), "proposal.pdf")
    .attach("tna", Buffer.from("tna content"), "tna.pdf")
    .expect(201);

  const uploadedResponseBody = uploadResponse.body as {
    data: Array<{
      file_token: string;
    }>;
  };

  const uploadedFiles = uploadedResponseBody.data;

  expect(uploadedFiles).toHaveLength(2);

  const [proposalFile, tnaFile] = uploadedFiles;

  expect(proposalFile).toBeDefined();
  expect(tnaFile).toBeDefined();

  const evaluationResponse = await request(server)
    .post("/api/v1/evaluate")
    .set("Authorization", bearerToken(login.accessToken))
    .send({
      evaluator_id: evaluator.id,
      proposal_file_token: proposalFile.file_token,
      tna_file_token: tnaFile.file_token,
    })
    .expect(201);

  const evaluationResponseBody = evaluationResponse.body as {
    data: {
      projectId: string;
    };
  };

  return {
    accessToken: login.accessToken,
    projectId: evaluationResponseBody.data.projectId,
    evaluationResponse,
    proposalContent: Buffer.from("proposal content").toString("base64"),
    tnaContent: Buffer.from("tna content").toString("base64"),
  };
}
