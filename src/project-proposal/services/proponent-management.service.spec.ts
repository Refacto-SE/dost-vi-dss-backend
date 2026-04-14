import { Test, TestingModule } from "@nestjs/testing";
import { ProponentManagementService } from "@/project-proposal/services/proponent-management.service";
import { ProponentRepository } from "@/project-proposal/repositories";

describe("ProponentManagementService", () => {
  let service: ProponentManagementService;
  let proponentRepo: { create: jest.Mock };

  beforeEach(async () => {
    proponentRepo = {
      create: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProponentManagementService,
        {
          provide: ProponentRepository,
          useValue: proponentRepo,
        },
      ],
    }).compile();

    service = module.get<ProponentManagementService>(
      ProponentManagementService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("createProponent", () => {
    it("should create and return a proponent", async () => {
      const dto = {
        name: "Barangay Farmers Association",
        email: "contact@bfa.org.ph",
        contact_number: "+63-917-123-4567",
        address: "Brgy. San Isidro, Dumaguete City",
      };

      const createdProponent = {
        id: "770e8400-e29b-41d4-a716-446655440002",
        ...dto,
      };

      proponentRepo.create.mockResolvedValue(createdProponent);

      const result = await service.createProponent(dto as any);

      expect(proponentRepo.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual(createdProponent);
    });

    it("should propagate repository errors", async () => {
      const dto = {
        name: "Barangay Farmers Association",
        email: "contact@bfa.org.ph",
        contact_number: "+63-917-123-4567",
        address: "Brgy. San Isidro, Dumaguete City",
      };

      proponentRepo.create.mockRejectedValue(new Error("Create failed"));

      await expect(service.createProponent(dto as any)).rejects.toThrow(
        "Create failed",
      );
    });
  });
});
