import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication } from "@nestjs/common";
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
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("/ (GET)", () => {
    return supertest(app.getHttpServer())
      .get("/")
      .expect(200)
      .expect("Hello World!");
  });
});
