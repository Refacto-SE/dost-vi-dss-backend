import { Test, TestingModule } from "@nestjs/testing";
import { EvaluationController } from "@/evaluation/evaluation.controller";
import { EvaluationService } from "@/evaluation/evaluation.service";

describe("EvaluationController", () => {
  let controller: EvaluationController;

  beforeEach(async () => {
    const mockEvaluationService = {
      evaluateProject: jest.fn(),
      getEvaluation: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [EvaluationController],
      providers: [
        {
          provide: EvaluationService,
          useValue: mockEvaluationService,
        },
      ],
    }).compile();

    controller = module.get<EvaluationController>(EvaluationController);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });
});
