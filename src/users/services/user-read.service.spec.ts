import { NotFoundException } from "@nestjs/common";
import { UserReadService } from "@/users/services/user-read.service";
import { UsersRepository } from "@/users/repositories";

describe("UserReadService", () => {
  let service: UserReadService;
  let usersRepositoryMock: jest.Mocked<UsersRepository>;

  const mockUser = {
    id: "user-1",
    name: "John Admin",
    email: "admin@test.com",
    role: "ADMIN",
    status: "ACTIVE",
    office: "Main Office",
    position: "Administrator",
    created_at: new Date("2026-04-13T00:00:00.000Z"),
  };

  beforeEach(() => {
    usersRepositoryMock = {
      findOneByEmail: jest.fn(),
      findOneById: jest.fn(),
      findUserProfileInfoById: jest.fn(),
      countAllUsers: jest.fn(),
      countUsersByRole: jest.fn(),
      countMetaEvaluations: jest.fn(),
      findUsersForManagement: jest.fn(),
      countUsersForManagement: jest.fn(),
      getDistinctEvaluationCountsByEvaluatorIds: jest.fn(),
    } as any;

    service = new UserReadService(usersRepositoryMock);
    jest.clearAllMocks();
  });

  describe("findOneByEmail", () => {
    it("should delegate findOneByEmail", async () => {
      usersRepositoryMock.findOneByEmail.mockResolvedValueOnce(
        mockUser as never,
      );

      await expect(service.findOneByEmail("admin@test.com")).resolves.toBe(
        mockUser,
      );

      expect(usersRepositoryMock.findOneByEmail).toHaveBeenCalledWith(
        "admin@test.com",
      );
    });
  });

  describe("findOneById", () => {
    it("should delegate findOneById", async () => {
      usersRepositoryMock.findOneById.mockResolvedValueOnce(mockUser as never);

      await expect(service.findOneById("user-1")).resolves.toBe(mockUser);

      expect(usersRepositoryMock.findOneById).toHaveBeenCalledWith("user-1");
    });
  });

  describe("getProfileInfo", () => {
    it("should return profile info or throw when missing", async () => {
      usersRepositoryMock.findUserProfileInfoById.mockResolvedValueOnce({
        name: mockUser.name,
        email: mockUser.email,
        office: mockUser.office,
        position: mockUser.position,
        is_first_login: false,
      } as never);

      await expect(service.getProfileInfo("user-1")).resolves.toEqual({
        name: mockUser.name,
        email: mockUser.email,
        office: mockUser.office,
        position: mockUser.position,
        is_first_login: false,
      });

      usersRepositoryMock.findUserProfileInfoById.mockResolvedValueOnce(
        null as never,
      );

      await expect(service.getProfileInfo("missing")).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe("getUsersSummary", () => {
    it("should map user summary counts", async () => {
      usersRepositoryMock.countAllUsers.mockResolvedValueOnce(12 as never);
      usersRepositoryMock.countUsersByRole
        .mockResolvedValueOnce(3 as never)
        .mockResolvedValueOnce(7 as never);
      usersRepositoryMock.countMetaEvaluations.mockResolvedValueOnce(
        18 as never,
      );

      await expect(service.getUsersSummary()).resolves.toEqual({
        total_users: 12,
        total_administrators: 3,
        total_evaluators: 7,
        total_evaluations: 18,
      });
    });
  });

  describe("getAllUsers", () => {
    it("should build paginated user results with evaluation counts", async () => {
      usersRepositoryMock.findUsersForManagement.mockResolvedValueOnce([
        mockUser,
      ] as never);
      usersRepositoryMock.countUsersForManagement.mockResolvedValueOnce(
        1 as never,
      );
      usersRepositoryMock.getDistinctEvaluationCountsByEvaluatorIds.mockResolvedValueOnce(
        [{ evaluator_id: "user-1", count: BigInt(4) }] as never,
      );

      const result = await service.getAllUsers(
        { page: 2, limit: 10 },
        " admin ",
      );

      expect(usersRepositoryMock.findUsersForManagement).toHaveBeenCalledTimes(
        1,
      );
      expect(usersRepositoryMock.countUsersForManagement).toHaveBeenCalledTimes(
        1,
      );
      expect(
        usersRepositoryMock.getDistinctEvaluationCountsByEvaluatorIds,
      ).toHaveBeenCalledWith(["user-1"]);

      const where = usersRepositoryMock.findUsersForManagement.mock
        .calls[0][0] as any;
      expect(where.role.in).toEqual(["ADMIN", "EVALUATOR"]);
      expect(where.OR).toHaveLength(2);
      expect(where.OR[0].name.contains).toBe("admin");

      expect(result).toEqual({
        data: [
          {
            ...mockUser,
            evaluation_count: 4,
            created_at: mockUser.created_at.toISOString(),
          },
        ],
        meta: {
          page: 2,
          limit: 10,
          itemCount: 1,
          totalCount: 1,
          pageCount: 1,
          hasPreviousPage: true,
          hasNextPage: false,
        },
      });
    });

    it("should handle empty user result sets", async () => {
      usersRepositoryMock.findUsersForManagement.mockResolvedValueOnce(
        [] as never,
      );
      usersRepositoryMock.countUsersForManagement.mockResolvedValueOnce(
        0 as never,
      );
      usersRepositoryMock.getDistinctEvaluationCountsByEvaluatorIds.mockResolvedValueOnce(
        [] as never,
      );

      await expect(service.getAllUsers({})).resolves.toEqual({
        data: [],
        meta: {
          page: 1,
          limit: 5,
          itemCount: 0,
          totalCount: 0,
          pageCount: 0,
          hasPreviousPage: false,
          hasNextPage: false,
        },
      });
    });
  });
});
