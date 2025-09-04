/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-return */

import { Test, TestingModule } from '@nestjs/testing';
import { UserRepository } from './user.repository';
import { User, UserRole } from '../../../db/models/User';

// Mock only the User class methods, not the entire module
jest.mock('../../../db/models/User', () => ({
  ...jest.requireActual('../../../db/models/User'),
  User: {
    findAll: jest.fn(),
    findByPk: jest.fn(),
  },
}));

const mockUser = User as any;

describe('UserRepository', () => {
  let repository: UserRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [UserRepository],
    }).compile();

    repository = module.get<UserRepository>(UserRepository);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all users', async () => {
      // Arrange
      const mockUsers = [
        {
          id: 1,
          name: 'John Doe',
          role: UserRole.accountant,
          companyId: 1,
        },
        {
          id: 2,
          name: 'Jane Smith',
          role: UserRole.director,
          companyId: 1,
        },
        {
          id: 3,
          name: 'Bob Wilson',
          role: UserRole.corporateSecretary,
          companyId: 2,
        },
      ];
      mockUser.findAll.mockResolvedValue(mockUsers as any);

      // Act
      const result = await repository.findAll();

      // Assert
      expect(result).toEqual(mockUsers);
      expect(mockUser.findAll).toHaveBeenCalledWith();
      expect(mockUser.findAll).toHaveBeenCalledTimes(1);
    });

    it('should return empty array when no users exist', async () => {
      // Arrange
      mockUser.findAll.mockResolvedValue([]);

      // Act
      const result = await repository.findAll();

      // Assert
      expect(result).toEqual([]);
      expect(mockUser.findAll).toHaveBeenCalledWith();
    });

    it('should propagate database errors', async () => {
      // Arrange
      mockUser.findAll.mockRejectedValue(
        new Error('Database connection failed'),
      );

      // Act & Assert
      await expect(repository.findAll()).rejects.toThrow(
        'Database connection failed',
      );
    });
  });

  describe('findById', () => {
    it('should return user by id when found', async () => {
      // Arrange
      const mockUserData = {
        id: 1,
        name: 'John Doe',
        role: UserRole.accountant,
        companyId: 1,
      };
      mockUser.findByPk.mockResolvedValue(mockUserData as any);

      // Act
      const result = await repository.findById(1);

      // Assert
      expect(result).toEqual(mockUserData);
      expect(mockUser.findByPk).toHaveBeenCalledWith(1);
      expect(mockUser.findByPk).toHaveBeenCalledTimes(1);
    });

    it('should return null when user is not found', async () => {
      // Arrange
      mockUser.findByPk.mockResolvedValue(null);

      // Act
      const result = await repository.findById(999);

      // Assert
      expect(result).toBeNull();
      expect(mockUser.findByPk).toHaveBeenCalledWith(999);
    });

    it('should handle different user ids correctly', async () => {
      // Arrange
      const mockUsers = [
        { id: 1, name: 'User 1' },
        { id: 100, name: 'User 100' },
        { id: 5, name: 'User 5' },
      ];

      // Act & Assert
      for (const user of mockUsers) {
        mockUser.findByPk.mockResolvedValue(user as any);
        const result = await repository.findById(user.id);
        expect(result).toEqual(user);
        expect(mockUser.findByPk).toHaveBeenCalledWith(user.id);
      }
    });

    it('should propagate database errors', async () => {
      // Arrange
      mockUser.findByPk.mockRejectedValue(new Error('Database error'));

      // Act & Assert
      await expect(repository.findById(1)).rejects.toThrow('Database error');
    });
  });

  describe('findByCompanyAndRole', () => {
    it('should return users for specific company and role', async () => {
      // Arrange
      const mockUsers = [
        {
          id: 1,
          name: 'Accountant 1',
          role: UserRole.accountant,
          companyId: 1,
          createdAt: new Date('2023-01-01'),
        },
        {
          id: 2,
          name: 'Accountant 2',
          role: UserRole.accountant,
          companyId: 1,
          createdAt: new Date('2023-02-01'),
        },
      ];
      mockUser.findAll.mockResolvedValue(mockUsers as any);

      // Act
      const result = await repository.findByCompanyAndRole(
        1,
        UserRole.accountant,
      );

      // Assert
      expect(result).toEqual(mockUsers);
      expect(mockUser.findAll).toHaveBeenCalledWith({
        where: { companyId: 1, role: UserRole.accountant },
        order: [['createdAt', 'DESC']],
      });
      expect(mockUser.findAll).toHaveBeenCalledTimes(1);
    });

    it('should return empty array when no users match criteria', async () => {
      // Arrange
      mockUser.findAll.mockResolvedValue([]);

      // Act
      const result = await repository.findByCompanyAndRole(
        1,
        UserRole.director,
      );

      // Assert
      expect(result).toEqual([]);
      expect(mockUser.findAll).toHaveBeenCalledWith({
        where: { companyId: 1, role: UserRole.director },
        order: [['createdAt', 'DESC']],
      });
    });

    it('should handle different user roles correctly', async () => {
      // Test each user role
      const roleTestCases = [
        {
          role: UserRole.accountant,
          mockUsers: [
            {
              id: 1,
              name: 'Accountant',
              role: UserRole.accountant,
              companyId: 1,
            },
          ],
        },
        {
          role: UserRole.corporateSecretary,
          mockUsers: [
            {
              id: 2,
              name: 'Secretary',
              role: UserRole.corporateSecretary,
              companyId: 1,
            },
          ],
        },
        {
          role: UserRole.director,
          mockUsers: [
            { id: 3, name: 'Director', role: UserRole.director, companyId: 1 },
          ],
        },
      ];

      for (const testCase of roleTestCases) {
        // Arrange
        mockUser.findAll.mockResolvedValue(testCase.mockUsers as any);

        // Act
        const result = await repository.findByCompanyAndRole(1, testCase.role);

        // Assert
        expect(result).toEqual(testCase.mockUsers);
        expect(mockUser.findAll).toHaveBeenCalledWith({
          where: { companyId: 1, role: testCase.role },
          order: [['createdAt', 'DESC']],
        });

        // Reset for next iteration
        mockUser.findAll.mockReset();
      }
    });

    it('should handle different company ids correctly', async () => {
      // Arrange
      const companyTestCases = [1, 5, 100, 999];
      const mockUserData = { id: 1, role: UserRole.accountant };

      for (const companyId of companyTestCases) {
        mockUser.findAll.mockResolvedValue([
          { ...mockUserData, companyId },
        ] as any);

        // Act
        const result = await repository.findByCompanyAndRole(
          companyId,
          UserRole.accountant,
        );

        // Assert
        expect(result).toHaveLength(1);
        expect(mockUser.findAll).toHaveBeenCalledWith({
          where: { companyId, role: UserRole.accountant },
          order: [['createdAt', 'DESC']],
        });

        // Reset for next iteration
        mockUser.findAll.mockReset();
      }
    });

    it('should order results by createdAt DESC (most recent first)', async () => {
      // Arrange
      const mockUsers = [
        {
          id: 2,
          name: 'Newer User',
          role: UserRole.accountant,
          companyId: 1,
          createdAt: new Date('2023-12-01'),
        },
        {
          id: 1,
          name: 'Older User',
          role: UserRole.accountant,
          companyId: 1,
          createdAt: new Date('2023-01-01'),
        },
      ];
      mockUser.findAll.mockResolvedValue(mockUsers as any);

      // Act
      await repository.findByCompanyAndRole(1, UserRole.accountant);

      // Assert
      expect(mockUser.findAll).toHaveBeenCalledWith({
        where: { companyId: 1, role: UserRole.accountant },
        order: [['createdAt', 'DESC']],
      });
    });

    it('should return multiple users when they exist', async () => {
      // Arrange
      const mockUsers = [
        { id: 1, name: 'User 1', role: UserRole.accountant, companyId: 1 },
        { id: 2, name: 'User 2', role: UserRole.accountant, companyId: 1 },
        { id: 3, name: 'User 3', role: UserRole.accountant, companyId: 1 },
      ];
      mockUser.findAll.mockResolvedValue(mockUsers as any);

      // Act
      const result = await repository.findByCompanyAndRole(
        1,
        UserRole.accountant,
      );

      // Assert
      expect(result).toHaveLength(3);
      expect(result).toEqual(mockUsers);
    });

    it('should return single user when only one exists', async () => {
      // Arrange
      const mockUserData = {
        id: 1,
        name: 'Only User',
        role: UserRole.director,
        companyId: 1,
      };
      mockUser.findAll.mockResolvedValue([mockUserData] as any);

      // Act
      const result = await repository.findByCompanyAndRole(
        1,
        UserRole.director,
      );

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual(mockUserData);
    });

    it('should propagate database errors', async () => {
      // Arrange
      mockUser.findAll.mockRejectedValue(new Error('Database query failed'));

      // Act & Assert
      await expect(
        repository.findByCompanyAndRole(1, UserRole.accountant),
      ).rejects.toThrow('Database query failed');
    });

    it('should handle concurrent requests correctly', async () => {
      // Arrange
      const mockUsersList1 = [
        { id: 1, role: UserRole.accountant, companyId: 1 },
      ];
      const mockUsersList2 = [{ id: 2, role: UserRole.director, companyId: 2 }];

      mockUser.findAll
        .mockResolvedValueOnce(mockUsersList1 as any)
        .mockResolvedValueOnce(mockUsersList2 as any);

      // Act
      const [result1, result2] = await Promise.all([
        repository.findByCompanyAndRole(1, UserRole.accountant),
        repository.findByCompanyAndRole(2, UserRole.director),
      ]);

      // Assert
      expect(result1).toEqual(mockUsersList1);
      expect(result2).toEqual(mockUsersList2);
      expect(mockUser.findAll).toHaveBeenCalledTimes(2);
    });
  });

  describe('error handling', () => {
    it('should handle connection timeout errors', async () => {
      // Arrange
      mockUser.findAll.mockRejectedValue(new Error('Connection timeout'));

      // Act & Assert
      await expect(repository.findAll()).rejects.toThrow('Connection timeout');
    });

    it('should handle authentication errors', async () => {
      // Arrange
      mockUser.findByPk.mockRejectedValue(new Error('Authentication failed'));

      // Act & Assert
      await expect(repository.findById(1)).rejects.toThrow(
        'Authentication failed',
      );
    });

    it('should handle constraint errors', async () => {
      // Arrange
      mockUser.findAll.mockRejectedValue(new Error('Invalid constraint'));

      // Act & Assert
      await expect(
        repository.findByCompanyAndRole(1, UserRole.accountant),
      ).rejects.toThrow('Invalid constraint');
    });
  });

  describe('data integrity', () => {
    it('should maintain referential integrity with company ids', async () => {
      // Arrange
      const validCompanyIds = [1, 2, 3];

      for (const companyId of validCompanyIds) {
        const mockUsers = [{ id: 1, companyId, role: UserRole.accountant }];
        mockUser.findAll.mockResolvedValue(mockUsers as any);

        // Act
        const result = await repository.findByCompanyAndRole(
          companyId,
          UserRole.accountant,
        );

        // Assert
        expect(result[0].companyId).toBe(companyId);

        mockUser.findAll.mockReset();
      }
    });

    it('should handle edge case with zero company id', async () => {
      // Arrange
      mockUser.findAll.mockResolvedValue([]);

      // Act
      const result = await repository.findByCompanyAndRole(
        0,
        UserRole.accountant,
      );

      // Assert
      expect(result).toEqual([]);
      expect(mockUser.findAll).toHaveBeenCalledWith({
        where: { companyId: 0, role: UserRole.accountant },
        order: [['createdAt', 'DESC']],
      });
    });

    it('should handle edge case with negative company id', async () => {
      // Arrange
      mockUser.findAll.mockResolvedValue([]);

      // Act
      const result = await repository.findByCompanyAndRole(
        -1,
        UserRole.accountant,
      );

      // Assert
      expect(result).toEqual([]);
      expect(mockUser.findAll).toHaveBeenCalledWith({
        where: { companyId: -1, role: UserRole.accountant },
        order: [['createdAt', 'DESC']],
      });
    });
  });
});
