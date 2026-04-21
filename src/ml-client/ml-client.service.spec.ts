import { Test, TestingModule } from "@nestjs/testing";
import { ConfigService } from "@nestjs/config";
import { MLClientService } from "@/ml-client/ml-client.service";
import { MLHttpService } from "@/ml-client/services";
import { MLRequestDto, MLResponseDto, MLHealthResponse } from "@/ml-client/dto";
import { SuccessLabel } from "@/generated/prisma/enums";

describe("MLClientService", () => {
  let service: MLClientService;
  let httpService: jest.Mocked<MLHttpService>;

  const createMockMLRequest = (): MLRequestDto => ({
    proposal_content: "QmFzZTY0IGVuY29kZWQgUERGIGNvbnRlbnQgaGVyZQ==", // "Base64 encoded PDF content here"
    tna_content: "QmFzZTY0IGVuY29kZWQgVE5BIGRvY3VtZW50IGhlcmU=", // "Base64 encoded TNA document here"
  });

  const createMockMLResponse = (): MLResponseDto => ({
    proponent: {
      name: "John Doe",
      address: "123 Main St, Manila, PH",
      email: "john@example.com",
      contact_number: "+63912345678",
    },
    project: {
      project_title: "Test Project",
      budget: "500000",
      sector: "Agriculture",
    },
    sections: [
      {
        section_id: "550e8400-e29b-41d4-a716-446655440001",
        section_name: "Technical Viability",
        success_label: SuccessLabel.High,
        confidence_score: 85.5,
        explanation: {
          reasoning: "Project shows good technical capability",
          key_insights: "Strong team with relevant expertise",
        },
        recommendations: [
          {
            category: "Technical",
            impact_level: "High Impact",
            title: "Improve project timeline",
            description: "Add more detailed milestones",
            display_order: 1,
            action_items: [
              {
                description: "Review project scope",
                display_order: 1,
              },
            ],
          },
        ],
        model_version: {
          model_name: "test-model",
          version_tag: "1.0.0",
          storage_path: "/models/test-model-1.0.0",
        },
      },
    ],
    meta_evaluation: {
      overall_success_rate: 85,
      overall_confidence: 82,
      status_label: "Promising",
      recommendationSummary: "Recommended with conditions",
    },
    analysis_summary: {
      strengths: "Strong technical team and adequate budget",
      areas_for_attention: "Risk mitigation strategy needs improvement",
      market_assessment: "Good market potential",
    },
    record: {
      profit_status: "For Profit",
      organization_type: "Cooperative",
      enterprise_type: "Medium",
      years_operated: 5,
      total_workers: 20,
      ifund: 300000,
      total_project_cost: 500000,
      proponent_equity: 200000,
      marketing_aspect: "Strong market demand and distribution channels",
      technological_aspect: "Proven technical stack and deployment process",
      financial_aspect: "Sustainable margins with controlled costs",
      management_aspect: "Experienced leadership with clear governance",
      socio_economic_aspect: "Positive impact on community livelihoods",
      environmental_aspect: "Low environmental risk with mitigation plan",
    },
  });

  const createMockHealthResponse = (): MLHealthResponse => ({
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: 3600,
    version: "1.0.0",
  });

  beforeEach(async () => {
    const mockConfigService = {
      get: jest.fn((key: string) => {
        if (key === "ML_SERVICE_URL") return "http://localhost:5000";
        return null;
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MLClientService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: MLHttpService,
          useValue: {
            postEvaluationRequest: jest.fn(),
            checkHealth: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<MLClientService>(MLClientService);
    httpService = module.get(MLHttpService) as jest.Mocked<MLHttpService>;
  });

  describe("Service instantiation", () => {
    it("should be defined", () => {
      expect(service).toBeDefined();
    });

    it("should have evaluateProject method", () => {
      expect(service.evaluateProject).toBeDefined();
      expect(typeof service.evaluateProject).toBe("function");
    });

    it("should have healthCheck method", () => {
      expect(service.healthCheck).toBeDefined();
      expect(typeof service.healthCheck).toBe("function");
    });
  });

  describe("evaluateProject", () => {
    it("should successfully evaluate a project with valid request", async () => {
      const mockRequest = createMockMLRequest();
      const mockResponse = createMockMLResponse();
      httpService.postEvaluationRequest.mockResolvedValue(mockResponse);

      const result = await service.evaluateProject(mockRequest);

      expect(result).toEqual(mockResponse);
      expect(httpService.postEvaluationRequest).toHaveBeenCalledWith(
        mockRequest,
      );
      expect(httpService.postEvaluationRequest).toHaveBeenCalledTimes(1);
    });

    it("should return response with correct proponent data", async () => {
      const mockRequest = createMockMLRequest();
      const mockResponse = createMockMLResponse();
      httpService.postEvaluationRequest.mockResolvedValue(mockResponse);

      const result = await service.evaluateProject(mockRequest);

      expect(result.proponent).toEqual({
        name: "John Doe",
        address: "123 Main St, Manila, PH",
        email: "john@example.com",
        contact_number: "+63912345678",
      });
    });

    it("should return response with correct project metadata", async () => {
      const mockRequest = createMockMLRequest();
      const mockResponse = createMockMLResponse();
      httpService.postEvaluationRequest.mockResolvedValue(mockResponse);

      const result = await service.evaluateProject(mockRequest);

      expect(result.project).toEqual({
        project_title: "Test Project",
        budget: "500000",
        sector: "Agriculture",
      });
    });

    it("should return response with section evaluations", async () => {
      const mockRequest = createMockMLRequest();
      const mockResponse = createMockMLResponse();
      httpService.postEvaluationRequest.mockResolvedValue(mockResponse);

      const result = await service.evaluateProject(mockRequest);

      expect(result.sections).toBeDefined();
      expect(Array.isArray(result.sections)).toBe(true);
      expect(result.sections.length).toBeGreaterThan(0);
      expect(result.sections[0].section_name).toBe("Technical Viability");
      expect(result.sections[0].success_label).toBe(SuccessLabel.High);
    });

    it("should return response with meta evaluation", async () => {
      const mockRequest = createMockMLRequest();
      const mockResponse = createMockMLResponse();
      httpService.postEvaluationRequest.mockResolvedValue(mockResponse);

      const result = await service.evaluateProject(mockRequest);

      expect(result.meta_evaluation).toEqual({
        overall_success_rate: 85,
        overall_confidence: 82,
        status_label: "Promising",
        recommendationSummary: "Recommended with conditions",
      });
    });

    it("should return response with analysis summary", async () => {
      const mockRequest = createMockMLRequest();
      const mockResponse = createMockMLResponse();
      httpService.postEvaluationRequest.mockResolvedValue(mockResponse);

      const result = await service.evaluateProject(mockRequest);

      expect(result.analysis_summary).toEqual({
        strengths: "Strong technical team and adequate budget",
        areas_for_attention: "Risk mitigation strategy needs improvement",
        market_assessment: "Good market potential",
      });
    });

    it("should throw error when HTTP service fails", async () => {
      const mockRequest = createMockMLRequest();
      const error = new Error("Network error");
      httpService.postEvaluationRequest.mockRejectedValue(error);

      await expect(service.evaluateProject(mockRequest)).rejects.toThrow(
        "Network error",
      );
      expect(httpService.postEvaluationRequest).toHaveBeenCalledWith(
        mockRequest,
      );
    });

    it("should handle ML service validation errors", async () => {
      const mockRequest = createMockMLRequest();
      const validationError = new Error(
        "Invalid request format: missing required fields",
      );
      httpService.postEvaluationRequest.mockRejectedValue(validationError);

      await expect(service.evaluateProject(mockRequest)).rejects.toThrow(
        "Invalid request format: missing required fields",
      );
    });

    it("should handle timeout errors", async () => {
      const mockRequest = createMockMLRequest();
      const timeoutError = new Error(
        "Request timeout: operation took too long",
      );
      httpService.postEvaluationRequest.mockRejectedValue(timeoutError);

      await expect(service.evaluateProject(mockRequest)).rejects.toThrow(
        "Request timeout: operation took too long",
      );
    });

    it("should pass Base64 content to HTTP service unchanged", async () => {
      const mockRequest = createMockMLRequest();
      const mockResponse = createMockMLResponse();
      httpService.postEvaluationRequest.mockResolvedValue(mockResponse);

      const customRequest: MLRequestDto = {
        proposal_content: "VGhpcyBpcyBhIENVU1RPTSBCYXNlNjQgU3RyaW5n", // "This is a CUSTOM Base64 String"
        tna_content: "QW5vdGhlciBDVVNUT00gQmFzZTY0IENvbnRlbnQ=", // "Another CUSTOM Base64 Content"
      };

      await service.evaluateProject(customRequest);

      expect(httpService.postEvaluationRequest).toHaveBeenCalledWith(
        customRequest,
      );
      expect(httpService.postEvaluationRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          proposal_content: "VGhpcyBpcyBhIENVU1RPTSBCYXNlNjQgU3RyaW5n",
          tna_content: "QW5vdGhlciBDVVNUT00gQmFzZTY0IENvbnRlbnQ=",
        }),
      );
    });
  });

  describe("healthCheck", () => {
    it("should successfully check ML service health", async () => {
      const mockHealthResponse = createMockHealthResponse();
      httpService.checkHealth.mockResolvedValue(mockHealthResponse);

      const result = await service.healthCheck();

      expect(result).toEqual(mockHealthResponse);
      expect(httpService.checkHealth).toHaveBeenCalled();
      expect(httpService.checkHealth).toHaveBeenCalledTimes(1);
    });

    it("should return health response with status healthy", async () => {
      const mockHealthResponse = createMockHealthResponse();
      httpService.checkHealth.mockResolvedValue(mockHealthResponse);

      const result = await service.healthCheck();

      expect(result.status).toBe("healthy");
    });

    it("should return health response with valid version", async () => {
      const mockHealthResponse = createMockHealthResponse();
      httpService.checkHealth.mockResolvedValue(mockHealthResponse);

      const result = await service.healthCheck();

      expect(result.version).toBeDefined();
      expect(typeof result.version).toBe("string");
      expect(result.version).toMatch(/^\d+\.\d+\.\d+$/);
    });

    it("should return health response with uptime", async () => {
      const mockHealthResponse = createMockHealthResponse();
      httpService.checkHealth.mockResolvedValue(mockHealthResponse);

      const result = await service.healthCheck();

      expect(result.uptime).toBeDefined();
      expect(typeof result.uptime).toBe("number");
      expect(result.uptime).toBeGreaterThanOrEqual(0);
    });

    it("should return health response with timestamp", async () => {
      const mockHealthResponse = createMockHealthResponse();
      httpService.checkHealth.mockResolvedValue(mockHealthResponse);

      const result = await service.healthCheck();

      expect(result.timestamp).toBeDefined();
      expect(typeof result.timestamp).toBe("string");
      // Check if timestamp is valid ISO string
      expect(Number.isNaN(Date.parse(result.timestamp))).toBe(false);
    });

    it("should throw error when health check fails", async () => {
      const error = new Error("ML Service is unreachable");
      httpService.checkHealth.mockRejectedValue(error);

      await expect(service.healthCheck()).rejects.toThrow(
        "ML Service is unreachable",
      );
      expect(httpService.checkHealth).toHaveBeenCalled();
    });

    it("should throw error when health check times out", async () => {
      const timeoutError = new Error("Health check timeout");
      httpService.checkHealth.mockRejectedValue(timeoutError);

      await expect(service.healthCheck()).rejects.toThrow(
        "Health check timeout",
      );
    });

    it("should handle connection refused errors", async () => {
      const connectionError = new Error("ECONNREFUSED: Connection refused");
      httpService.checkHealth.mockRejectedValue(connectionError);

      await expect(service.healthCheck()).rejects.toThrow(
        "ECONNREFUSED: Connection refused",
      );
    });

    it("should handle service unavailable errors", async () => {
      const unavailableError = new Error("Service unavailable (503)");
      httpService.checkHealth.mockRejectedValue(unavailableError);

      await expect(service.healthCheck()).rejects.toThrow(
        "Service unavailable (503)",
      );
    });
  });
});
