import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication, VersioningType } from "@nestjs/common";
import supertest from "supertest";
import { AppModule } from "./../src/app.module";
import { ExpressAdapter } from "@nestjs/platform-express";
import { PrismaService } from "../src/prisma/prisma.service";

describe("AppController (e2e)", () => {
  let app: INestApplication;

  const prismaMock = {
    $queryRaw: jest.fn().mockResolvedValue([{ "?column?": 1 }]),
    section: {
      findMany: jest.fn().mockResolvedValue([]),
    },
    $connect: jest.fn(),
    $disconnect: jest.fn(),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    const expressAdapter = new ExpressAdapter();
    app = moduleFixture.createNestApplication(expressAdapter);
    app.setGlobalPrefix("api");
    app.enableVersioning({
      type: VersioningType.URI,
    });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  }, 10000);

  it("/api/v1/health (GET)", async () => {
    const response = await supertest(app.getHttpServer())
      .get("/api/v1/health")
      .expect(200);

    expect(response.body).toEqual(
      expect.objectContaining({
        success: true,
        statusCode: 200,
        data: expect.objectContaining({
          status: "ok",
          database: "connected",
        }),
      }),
    );
  });
});
