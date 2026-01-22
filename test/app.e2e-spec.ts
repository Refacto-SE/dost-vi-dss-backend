import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication, VersioningType } from "@nestjs/common";
import supertest from "supertest";
import { AppModule } from "./../src/app.module";
import { ExpressAdapter } from "@nestjs/platform-express";

describe("AppController (e2e)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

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

  it("/api/v1/health (GET)", () => {
    return supertest(app.getHttpServer()).get("/api/v1/health").expect(200);
  });
});
