/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-return */

import { Test, TestingModule } from '@nestjs/testing';
import { TicketRepository } from './ticket.repository';
import {
  Ticket,
  TicketType,
  TicketStatus,
  TicketCategory,
} from '../../../db/models/Ticket';
import { Company } from '../../../db/models/Company';
import { User } from '../../../db/models/User';

// Mock only the Ticket class methods, not the entire module
jest.mock('../../../db/models/Ticket', () => ({
  ...jest.requireActual('../../../db/models/Ticket'),
  Ticket: {
    findAll: jest.fn(),
    findByPk: jest.fn(),
    update: jest.fn(),
    create: jest.fn(),
    destroy: jest.fn(),
  },
}));

const mockTicket = Ticket as any;
jest.mock('../../../db/models/Company');
jest.mock('../../../db/models/User');

describe('TicketRepository', () => {
  let repository: TicketRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TicketRepository],
    }).compile();

    repository = module.get<TicketRepository>(TicketRepository);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(repository).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all tickets without associations by default', async () => {
      // Arrange
      const mockTickets = [
        {
          id: 1,
          type: TicketType.managementReport,
          status: TicketStatus.open,
          companyId: 1,
          assigneeId: 1,
        },
        {
          id: 2,
          type: TicketType.registrationAddressChange,
          status: TicketStatus.open,
          companyId: 2,
          assigneeId: 2,
        },
      ];
      mockTicket.findAll.mockResolvedValue(mockTickets as any);

      // Act
      const result = await repository.findAll();

      // Assert
      expect(result).toEqual(mockTickets);
      expect(mockTicket.findAll).toHaveBeenCalledWith({ include: [] });
      expect(mockTicket.findAll).toHaveBeenCalledTimes(1);
    });

    it('should return all tickets with associations when includeAssociations is true', async () => {
      // Arrange
      const mockTickets = [
        {
          id: 1,
          type: TicketType.managementReport,
          status: TicketStatus.open,
          companyId: 1,
          assigneeId: 1,
          Company: { id: 1, name: 'Test Company' },
          User: { id: 1, name: 'Test User' },
        },
      ];
      mockTicket.findAll.mockResolvedValue(mockTickets as any);

      // Act
      const result = await repository.findAll(true);

      // Assert
      expect(result).toEqual(mockTickets);
      expect(mockTicket.findAll).toHaveBeenCalledWith({
        include: [Company, User],
      });
      expect(mockTicket.findAll).toHaveBeenCalledTimes(1);
    });

    it('should handle empty results', async () => {
      // Arrange
      mockTicket.findAll.mockResolvedValue([]);

      // Act
      const result = await repository.findAll();

      // Assert
      expect(result).toEqual([]);
      expect(mockTicket.findAll).toHaveBeenCalledWith({ include: [] });
    });

    it('should propagate database errors', async () => {
      // Arrange
      mockTicket.findAll.mockRejectedValue(new Error('Database error'));

      // Act & Assert
      await expect(repository.findAll()).rejects.toThrow('Database error');
    });
  });

  describe('findById', () => {
    it('should return ticket by id without associations by default', async () => {
      // Arrange
      const mockTicketData = {
        id: 1,
        type: TicketType.managementReport,
        status: TicketStatus.open,
        companyId: 1,
        assigneeId: 1,
      };
      mockTicket.findByPk.mockResolvedValue(mockTicketData as any);

      // Act
      const result = await repository.findById(1);

      // Assert
      expect(result).toEqual(mockTicketData);
      expect(mockTicket.findByPk).toHaveBeenCalledWith(1, {
        include: [],
      });
      expect(mockTicket.findByPk).toHaveBeenCalledTimes(1);
    });

    it('should return ticket by id with associations when includeAssociations is true', async () => {
      // Arrange
      const mockTicketData = {
        id: 1,
        type: TicketType.managementReport,
        status: TicketStatus.open,
        companyId: 1,
        assigneeId: 1,
        Company: { id: 1, name: 'Test Company' },
        User: { id: 1, name: 'Test User' },
      };
      mockTicket.findByPk.mockResolvedValue(mockTicketData as any);

      // Act
      const result = await repository.findById(1, true);

      // Assert
      expect(result).toEqual(mockTicketData);
      expect(mockTicket.findByPk).toHaveBeenCalledWith(1, {
        include: [Company, User],
      });
    });

    it('should return null when ticket is not found', async () => {
      // Arrange
      mockTicket.findByPk.mockResolvedValue(null);

      // Act
      const result = await repository.findById(999);

      // Assert
      expect(result).toBeNull();
      expect(mockTicket.findByPk).toHaveBeenCalledWith(999, {
        include: [],
      });
    });

    it('should propagate database errors', async () => {
      // Arrange
      mockTicket.findByPk.mockRejectedValue(new Error('Database error'));

      // Act & Assert
      await expect(repository.findById(1)).rejects.toThrow('Database error');
    });
  });

  describe('findByCompanyAndType', () => {
    it('should return tickets for specific company and type', async () => {
      // Arrange
      const mockTickets = [
        {
          id: 1,
          type: TicketType.managementReport,
          status: TicketStatus.open,
          companyId: 1,
          assigneeId: 1,
        },
        {
          id: 2,
          type: TicketType.managementReport,
          status: TicketStatus.resolved,
          companyId: 1,
          assigneeId: 1,
        },
      ];
      mockTicket.findAll.mockResolvedValue(mockTickets as any);

      // Act
      const result = await repository.findByCompanyAndType(
        1,
        TicketType.managementReport,
      );

      // Assert
      expect(result).toEqual(mockTickets);
      expect(mockTicket.findAll).toHaveBeenCalledWith({
        where: { companyId: 1, type: TicketType.managementReport },
      });
      expect(mockTicket.findAll).toHaveBeenCalledTimes(1);
    });

    it('should return empty array when no tickets match criteria', async () => {
      // Arrange
      mockTicket.findAll.mockResolvedValue([]);

      // Act
      const result = await repository.findByCompanyAndType(
        1,
        TicketType.strikeOff,
      );

      // Assert
      expect(result).toEqual([]);
      expect(mockTicket.findAll).toHaveBeenCalledWith({
        where: { companyId: 1, type: TicketType.strikeOff },
      });
    });

    it('should handle different ticket types correctly', async () => {
      // Arrange
      const mockTicketData = {
        id: 3,
        type: TicketType.registrationAddressChange,
        companyId: 2,
      };
      mockTicket.findAll.mockResolvedValue([mockTicketData] as any);

      // Act
      const result = await repository.findByCompanyAndType(
        2,
        TicketType.registrationAddressChange,
      );

      // Assert
      expect(result).toEqual([mockTicketData]);
      expect(mockTicket.findAll).toHaveBeenCalledWith({
        where: { companyId: 2, type: TicketType.registrationAddressChange },
      });
    });

    it('should propagate database errors', async () => {
      // Arrange
      mockTicket.findAll.mockRejectedValue(new Error('Database error'));

      // Act & Assert
      await expect(
        repository.findByCompanyAndType(1, TicketType.managementReport),
      ).rejects.toThrow('Database error');
    });
  });

  describe('resolveAllActiveTicketsForCompany', () => {
    it('should update all open tickets to resolved status', async () => {
      // Arrange
      const mockResult: [number, Ticket[]] = [
        2,
        [
          { id: 1, status: TicketStatus.resolved } as Ticket,
          { id: 2, status: TicketStatus.resolved } as Ticket,
        ],
      ];
      mockTicket.update.mockResolvedValue(mockResult as any);

      // Act
      const result = await repository.resolveAllActiveTicketsForCompany(1);

      // Assert
      expect(result).toEqual(mockResult);
      expect(mockTicket.update).toHaveBeenCalledWith(
        { status: TicketStatus.resolved },
        {
          where: {
            companyId: 1,
            status: TicketStatus.open,
          },
          returning: true,
        },
      );
      expect(mockTicket.update).toHaveBeenCalledTimes(1);
    });

    it('should return zero count when no active tickets exist', async () => {
      // Arrange
      const mockResult: [number, Ticket[]] = [0, []];
      mockTicket.update.mockResolvedValue(mockResult as any);

      // Act
      const result = await repository.resolveAllActiveTicketsForCompany(1);

      // Assert
      expect(result).toEqual(mockResult);
      expect(result[0]).toBe(0);
      expect(result[1]).toHaveLength(0);
    });

    it('should only target open status tickets', async () => {
      // Arrange
      const mockResult: [number, Ticket[]] = [
        1,
        [{ id: 1, status: TicketStatus.resolved } as Ticket],
      ];
      mockTicket.update.mockResolvedValue(mockResult as any);

      // Act
      await repository.resolveAllActiveTicketsForCompany(1);

      // Assert
      expect(mockTicket.update).toHaveBeenCalledWith(
        { status: TicketStatus.resolved },
        {
          where: {
            companyId: 1,
            status: TicketStatus.open, // Only open tickets
          },
          returning: true,
        },
      );
    });

    it('should propagate database errors', async () => {
      // Arrange
      mockTicket.update.mockRejectedValue(new Error('Update failed'));

      // Act & Assert
      await expect(
        repository.resolveAllActiveTicketsForCompany(1),
      ).rejects.toThrow('Update failed');
    });
  });

  describe('create', () => {
    it('should create a new ticket with provided data', async () => {
      // Arrange
      const ticketData = {
        companyId: 1,
        assigneeId: 1,
        category: TicketCategory.accounting,
        type: TicketType.managementReport,
        status: TicketStatus.open,
      };
      const mockCreatedTicket = { id: 1, ...ticketData };
      mockTicket.create.mockResolvedValue(mockCreatedTicket as any);

      // Act
      const result = await repository.create(ticketData);

      // Assert
      expect(result).toEqual(mockCreatedTicket);
      expect(mockTicket.create).toHaveBeenCalledWith(ticketData);
      expect(mockTicket.create).toHaveBeenCalledTimes(1);
    });

    it('should create ticket with partial data', async () => {
      // Arrange
      const partialData = { companyId: 1, type: TicketType.strikeOff };
      const mockCreatedTicket = { id: 2, ...partialData };
      mockTicket.create.mockResolvedValue(mockCreatedTicket as any);

      // Act
      const result = await repository.create(partialData);

      // Assert
      expect(result).toEqual(mockCreatedTicket);
      expect(mockTicket.create).toHaveBeenCalledWith(partialData);
    });

    it('should propagate validation errors', async () => {
      // Arrange
      mockTicket.create.mockRejectedValue(new Error('Validation error'));

      // Act & Assert
      await expect(repository.create({ companyId: 1 })).rejects.toThrow(
        'Validation error',
      );
    });

    it('should propagate database constraint errors', async () => {
      // Arrange
      mockTicket.create.mockRejectedValue(
        new Error('Foreign key constraint failed'),
      );

      // Act & Assert
      await expect(
        repository.create({ companyId: 999, assigneeId: 999 }),
      ).rejects.toThrow('Foreign key constraint failed');
    });
  });

  describe('update', () => {
    it('should update ticket and return affected count and updated records', async () => {
      // Arrange
      const updateData = { status: TicketStatus.resolved };
      const mockResult: [number, Ticket[]] = [
        1,
        [{ id: 1, status: TicketStatus.resolved } as Ticket],
      ];
      mockTicket.update.mockResolvedValue(mockResult as any);

      // Act
      const result = await repository.update(1, updateData);

      // Assert
      expect(result).toEqual(mockResult);
      expect(mockTicket.update).toHaveBeenCalledWith(updateData, {
        where: { id: 1 },
        returning: true,
      });
      expect(mockTicket.update).toHaveBeenCalledTimes(1);
    });

    it('should return zero count when no ticket is found to update', async () => {
      // Arrange
      const updateData = { status: TicketStatus.resolved };
      const mockResult: [number, Ticket[]] = [0, []];
      mockTicket.update.mockResolvedValue(mockResult as any);

      // Act
      const result = await repository.update(999, updateData);

      // Assert
      expect(result).toEqual(mockResult);
      expect(result[0]).toBe(0);
    });

    it('should handle partial updates', async () => {
      // Arrange
      const partialUpdate = { assigneeId: 2 };
      const mockResult: [number, Ticket[]] = [
        1,
        [{ id: 1, assigneeId: 2 } as Ticket],
      ];
      mockTicket.update.mockResolvedValue(mockResult as any);

      // Act
      const result = await repository.update(1, partialUpdate);

      // Assert
      expect(result).toEqual(mockResult);
      expect(mockTicket.update).toHaveBeenCalledWith(partialUpdate, {
        where: { id: 1 },
        returning: true,
      });
    });

    it('should propagate database errors', async () => {
      // Arrange
      mockTicket.update.mockRejectedValue(new Error('Update failed'));

      // Act & Assert
      await expect(
        repository.update(1, { status: TicketStatus.resolved }),
      ).rejects.toThrow('Update failed');
    });
  });

  describe('delete', () => {
    it('should delete ticket and return count of deleted records', async () => {
      // Arrange
      mockTicket.destroy.mockResolvedValue(1);

      // Act
      const result = await repository.delete(1);

      // Assert
      expect(result).toBe(1);
      expect(mockTicket.destroy).toHaveBeenCalledWith({
        where: { id: 1 },
      });
      expect(mockTicket.destroy).toHaveBeenCalledTimes(1);
    });

    it('should return zero when no ticket is found to delete', async () => {
      // Arrange
      mockTicket.destroy.mockResolvedValue(0);

      // Act
      const result = await repository.delete(999);

      // Assert
      expect(result).toBe(0);
      expect(mockTicket.destroy).toHaveBeenCalledWith({
        where: { id: 999 },
      });
    });

    it('should propagate database errors', async () => {
      // Arrange
      mockTicket.destroy.mockRejectedValue(new Error('Delete failed'));

      // Act & Assert
      await expect(repository.delete(1)).rejects.toThrow('Delete failed');
    });
  });
});
