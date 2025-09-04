/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-return */

import { Test, TestingModule } from '@nestjs/testing';
import { CompanyRepository } from './company.repository';
import { Company } from '../../../db/models/Company';
import {
  Ticket,
  TicketType,
  TicketStatus,
  TicketCategory,
} from '../../../db/models/Ticket';

// Mock only the Company class methods, not the entire module
jest.mock('../../../db/models/Company', () => ({
  ...jest.requireActual('../../../db/models/Company'),
  Company: {
    findAll: jest.fn(),
    findByPk: jest.fn(),
  },
}));

const mockCompany = Company as any;
jest.mock('../../../db/models/Ticket');

describe('CompanyRepository', () => {
  let repository: CompanyRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CompanyRepository],
    }).compile();

    repository = module.get<CompanyRepository>(CompanyRepository);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all companies', async () => {
      // Arrange
      const mockCompanies = [
        {
          id: 1,
          name: 'Acme Corp',
          createdAt: new Date('2023-01-01'),
          updatedAt: new Date('2023-01-01'),
        },
        {
          id: 2,
          name: 'Tech Solutions Ltd',
          createdAt: new Date('2023-02-01'),
          updatedAt: new Date('2023-02-01'),
        },
        {
          id: 3,
          name: 'Global Enterprises',
          createdAt: new Date('2023-03-01'),
          updatedAt: new Date('2023-03-01'),
        },
      ];
      mockCompany.findAll.mockResolvedValue(mockCompanies as any);

      // Act
      const result = await repository.findAll();

      // Assert
      expect(result).toEqual(mockCompanies);
      expect(mockCompany.findAll).toHaveBeenCalledWith();
      expect(mockCompany.findAll).toHaveBeenCalledTimes(1);
    });

    it('should return empty array when no companies exist', async () => {
      // Arrange
      mockCompany.findAll.mockResolvedValue([]);

      // Act
      const result = await repository.findAll();

      // Assert
      expect(result).toEqual([]);
      expect(mockCompany.findAll).toHaveBeenCalledWith();
    });

    it('should handle large number of companies', async () => {
      // Arrange
      const mockCompanies = Array.from({ length: 100 }, (_, i) => ({
        id: i + 1,
        name: `Company ${i + 1}`,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      mockCompany.findAll.mockResolvedValue(mockCompanies as any);

      // Act
      const result = await repository.findAll();

      // Assert
      expect(result).toHaveLength(100);
      expect(result).toEqual(mockCompanies);
    });

    it('should propagate database errors', async () => {
      // Arrange
      mockCompany.findAll.mockRejectedValue(
        new Error('Database connection failed'),
      );

      // Act & Assert
      await expect(repository.findAll()).rejects.toThrow(
        'Database connection failed',
      );
    });
  });

  describe('findById', () => {
    it('should return company by id when found', async () => {
      // Arrange
      const mockCompanyData = {
        id: 1,
        name: 'Acme Corp',
        createdAt: new Date('2023-01-01'),
        updatedAt: new Date('2023-01-01'),
      };
      mockCompany.findByPk.mockResolvedValue(mockCompanyData as any);

      // Act
      const result = await repository.findById(1);

      // Assert
      expect(result).toEqual(mockCompanyData);
      expect(mockCompany.findByPk).toHaveBeenCalledWith(1);
      expect(mockCompany.findByPk).toHaveBeenCalledTimes(1);
    });

    it('should return null when company is not found', async () => {
      // Arrange
      mockCompany.findByPk.mockResolvedValue(null);

      // Act
      const result = await repository.findById(999);

      // Assert
      expect(result).toBeNull();
      expect(mockCompany.findByPk).toHaveBeenCalledWith(999);
    });

    it('should handle different company ids correctly', async () => {
      // Arrange
      const testCases = [
        { id: 1, name: 'Company 1' },
        { id: 100, name: 'Company 100' },
        { id: 5, name: 'Company 5' },
      ];

      // Act & Assert
      for (const testCase of testCases) {
        mockCompany.findByPk.mockResolvedValue(testCase as any);
        const result = await repository.findById(testCase.id);
        expect(result).toEqual(testCase);
        expect(mockCompany.findByPk).toHaveBeenCalledWith(testCase.id);
      }
    });

    it('should handle edge cases with ids', async () => {
      // Test edge cases
      const edgeCases = [0, -1, 1.5, Number.MAX_SAFE_INTEGER];

      for (const id of edgeCases) {
        mockCompany.findByPk.mockResolvedValue(null);
        const result = await repository.findById(id);
        expect(result).toBeNull();
        expect(mockCompany.findByPk).toHaveBeenCalledWith(id);
      }
    });

    it('should propagate database errors', async () => {
      // Arrange
      mockCompany.findByPk.mockRejectedValue(new Error('Database error'));

      // Act & Assert
      await expect(repository.findById(1)).rejects.toThrow('Database error');
    });
  });

  describe('findByIdWithTickets', () => {
    it('should return company with associated tickets when found', async () => {
      // Arrange
      const mockCompanyWithTickets = {
        id: 1,
        name: 'Acme Corp',
        createdAt: new Date('2023-01-01'),
        updatedAt: new Date('2023-01-01'),
        Tickets: [
          {
            id: 1,
            type: TicketType.managementReport,
            status: TicketStatus.open,
            category: TicketCategory.accounting,
            companyId: 1,
            assigneeId: 1,
          },
          {
            id: 2,
            type: TicketType.registrationAddressChange,
            status: TicketStatus.resolved,
            category: TicketCategory.corporate,
            companyId: 1,
            assigneeId: 2,
          },
        ],
      };
      mockCompany.findByPk.mockResolvedValue(mockCompanyWithTickets as any);

      // Act
      const result = await repository.findByIdWithTickets(1);

      // Assert
      expect(result).toEqual(mockCompanyWithTickets);
      expect(mockCompany.findByPk).toHaveBeenCalledWith(1, {
        include: [Ticket],
      });
      expect(mockCompany.findByPk).toHaveBeenCalledTimes(1);
    });

    it('should return company with empty tickets array when no tickets exist', async () => {
      // Arrange
      const mockCompanyWithoutTickets = {
        id: 1,
        name: 'New Company',
        createdAt: new Date(),
        updatedAt: new Date(),
        Tickets: [],
      };
      mockCompany.findByPk.mockResolvedValue(mockCompanyWithoutTickets as any);

      // Act
      const result = await repository.findByIdWithTickets(1);

      // Assert
      expect(result).toEqual(mockCompanyWithoutTickets);
      expect((result as any)!.Tickets).toEqual([]);
      expect(mockCompany.findByPk).toHaveBeenCalledWith(1, {
        include: [Ticket],
      });
    });

    it('should return null when company is not found', async () => {
      // Arrange
      mockCompany.findByPk.mockResolvedValue(null);

      // Act
      const result = await repository.findByIdWithTickets(999);

      // Assert
      expect(result).toBeNull();
      expect(mockCompany.findByPk).toHaveBeenCalledWith(999, {
        include: [Ticket],
      });
    });

    it('should handle company with many tickets', async () => {
      // Arrange
      const manyTickets = Array.from({ length: 50 }, (_, i) => ({
        id: i + 1,
        type: TicketType.managementReport,
        status: TicketStatus.open,
        category: TicketCategory.accounting,
        companyId: 1,
        assigneeId: 1,
      }));

      const mockCompanyWithManyTickets = {
        id: 1,
        name: 'Busy Company',
        Tickets: manyTickets,
      };
      mockCompany.findByPk.mockResolvedValue(mockCompanyWithManyTickets as any);

      // Act
      const result = await repository.findByIdWithTickets(1);

      // Assert
      expect(result).toEqual(mockCompanyWithManyTickets);
      expect((result as any)!.Tickets).toHaveLength(50);
    });

    it('should handle different ticket types and statuses', async () => {
      // Arrange
      const diverseTickets = [
        {
          id: 1,
          type: TicketType.managementReport,
          status: TicketStatus.open,
          category: TicketCategory.accounting,
        },
        {
          id: 2,
          type: TicketType.registrationAddressChange,
          status: TicketStatus.resolved,
          category: TicketCategory.corporate,
        },
        {
          id: 3,
          type: TicketType.strikeOff,
          status: TicketStatus.open,
          category: TicketCategory.management,
        },
      ];

      const mockCompanyData = {
        id: 1,
        name: 'Diverse Company',
        Tickets: diverseTickets,
      };
      mockCompany.findByPk.mockResolvedValue(mockCompanyData as any);

      // Act
      const result = await repository.findByIdWithTickets(1);

      // Assert
      expect(result).toEqual(mockCompanyData);
      expect((result as any)!.Tickets).toHaveLength(3);
      expect((result as any)!.Tickets[0].type).toBe(
        TicketType.managementReport,
      );
      expect((result as any)!.Tickets[1].type).toBe(
        TicketType.registrationAddressChange,
      );
      expect((result as any)!.Tickets[2].type).toBe(TicketType.strikeOff);
    });

    it('should propagate database errors', async () => {
      // Arrange
      mockCompany.findByPk.mockRejectedValue(new Error('Database join failed'));

      // Act & Assert
      await expect(repository.findByIdWithTickets(1)).rejects.toThrow(
        'Database join failed',
      );
    });

    it('should include correct associations in the query', async () => {
      // Arrange
      mockCompany.findByPk.mockResolvedValue(null);

      // Act
      await repository.findByIdWithTickets(1);

      // Assert
      expect(mockCompany.findByPk).toHaveBeenCalledWith(1, {
        include: [Ticket],
      });
    });

    it('should handle concurrent requests correctly', async () => {
      // Arrange
      const mockCompany1 = { id: 1, name: 'Company 1', Tickets: [] };
      const mockCompany2 = { id: 2, name: 'Company 2', Tickets: [] };

      mockCompany.findByPk
        .mockResolvedValueOnce(mockCompany1 as any)
        .mockResolvedValueOnce(mockCompany2 as any);

      // Act
      const [result1, result2] = await Promise.all([
        repository.findByIdWithTickets(1),
        repository.findByIdWithTickets(2),
      ]);

      // Assert
      expect(result1).toEqual(mockCompany1);
      expect(result2).toEqual(mockCompany2);
      expect(mockCompany.findByPk).toHaveBeenCalledTimes(2);
    });
  });

  describe('comparison between findById and findByIdWithTickets', () => {
    it('should use different include options', async () => {
      // Arrange
      const mockCompanyData = { id: 1, name: 'Test Company' };
      mockCompany.findByPk.mockResolvedValue(mockCompanyData as any);

      // Act
      await repository.findById(1);
      await repository.findByIdWithTickets(1);

      // Assert
      expect(mockCompany.findByPk).toHaveBeenNthCalledWith(1, 1);
      expect(mockCompany.findByPk).toHaveBeenNthCalledWith(2, 1, {
        include: [Ticket],
      });
    });

    it('should handle the same company id differently based on method', async () => {
      // Arrange
      const companyWithoutTickets = { id: 1, name: 'Test Company' };
      const companyWithTickets = {
        id: 1,
        name: 'Test Company',
        Tickets: [{ id: 1, type: TicketType.managementReport }],
      };

      mockCompany.findByPk
        .mockResolvedValueOnce(companyWithoutTickets as any)
        .mockResolvedValueOnce(companyWithTickets as any);

      // Act
      const resultWithoutTickets = await repository.findById(1);
      const resultWithTickets = await repository.findByIdWithTickets(1);

      // Assert
      expect(resultWithoutTickets).toEqual(companyWithoutTickets);
      expect(resultWithTickets).toEqual(companyWithTickets);
      expect((resultWithTickets as any)!.Tickets).toBeDefined();
      expect((resultWithoutTickets as any).Tickets).toBeUndefined();
    });
  });

  describe('error handling', () => {
    it('should handle connection timeout errors', async () => {
      // Arrange
      mockCompany.findAll.mockRejectedValue(new Error('Connection timeout'));

      // Act & Assert
      await expect(repository.findAll()).rejects.toThrow('Connection timeout');
    });

    it('should handle authentication errors', async () => {
      // Arrange
      mockCompany.findByPk.mockRejectedValue(
        new Error('Authentication failed'),
      );

      // Act & Assert
      await expect(repository.findById(1)).rejects.toThrow(
        'Authentication failed',
      );
    });

    it('should handle foreign key constraint errors', async () => {
      // Arrange
      mockCompany.findByPk.mockRejectedValue(
        new Error('Foreign key constraint violation'),
      );

      // Act & Assert
      await expect(repository.findByIdWithTickets(1)).rejects.toThrow(
        'Foreign key constraint violation',
      );
    });

    it('should handle network errors', async () => {
      // Arrange
      mockCompany.findAll.mockRejectedValue(new Error('Network unreachable'));

      // Act & Assert
      await expect(repository.findAll()).rejects.toThrow('Network unreachable');
    });
  });

  describe('data integrity', () => {
    it('should maintain consistent company data across methods', async () => {
      // Arrange
      const baseCompanyData = {
        id: 1,
        name: 'Consistent Company',
        createdAt: new Date('2023-01-01'),
        updatedAt: new Date('2023-01-01'),
      };

      mockCompany.findByPk
        .mockResolvedValueOnce(baseCompanyData as any)
        .mockResolvedValueOnce({ ...baseCompanyData, Tickets: [] } as any);

      // Act
      const basicResult = await repository.findById(1);
      const withTicketsResult = await repository.findByIdWithTickets(1);

      // Assert
      expect(basicResult!.id).toBe(withTicketsResult!.id);
      expect(basicResult!.name).toBe(withTicketsResult!.name);
      expect(basicResult!.createdAt).toEqual(withTicketsResult!.createdAt);
      expect(basicResult!.updatedAt).toEqual(withTicketsResult!.updatedAt);
    });

    it('should handle edge cases with company names', async () => {
      // Arrange
      const edgeCaseNames = [
        '',
        ' ',
        'Very Long Company Name That Exceeds Normal Limits',
        'Special!@#$%^&*()Characters',
        '12345',
        'αβγδε', // Unicode characters
      ];

      for (const name of edgeCaseNames) {
        const mockCompanyData = { id: 1, name };
        mockCompany.findByPk.mockResolvedValue(mockCompanyData as any);

        // Act
        const result = await repository.findById(1);

        // Assert
        expect(result!.name).toBe(name);

        mockCompany.findByPk.mockReset();
      }
    });
  });
});
