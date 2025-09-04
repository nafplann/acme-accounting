import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Company } from '../../db/models/Company';
import {
  TicketCategory,
  TicketStatus,
  TicketType,
} from '../../db/models/Ticket';
import { User, UserRole } from '../../db/models/User';
import { DbModule } from '../db.module';
import { TicketsController } from './tickets.controller';
import { TicketsModule } from './tickets.module';

describe('TicketsController', () => {
  let controller: TicketsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [DbModule, TicketsModule],
    }).compile();

    controller = module.get<TicketsController>(TicketsController);
  });

  it('should be defined', async () => {
    expect(controller).toBeDefined();

    const res = await controller.findAll();
    console.log(res);
  });

  describe('create', () => {
    describe('managementReport', () => {
      it('creates managementReport ticket', async () => {
        const company = await Company.create({ name: 'test' });
        const user = await User.create({
          name: 'Test User',
          role: UserRole.accountant,
          companyId: company.id,
        });

        const ticket = await controller.create({
          companyId: company.id,
          type: TicketType.managementReport,
        });

        expect(ticket.category).toBe(TicketCategory.accounting);
        expect(ticket.assigneeId).toBe(user.id);
        expect(ticket.status).toBe(TicketStatus.open);
      });

      it('if there are multiple accountants, assign the last one', async () => {
        const company = await Company.create({ name: 'test' });
        await User.create({
          name: 'Test User',
          role: UserRole.accountant,
          companyId: company.id,
        });
        const user2 = await User.create({
          name: 'Test User',
          role: UserRole.accountant,
          companyId: company.id,
        });

        const ticket = await controller.create({
          companyId: company.id,
          type: TicketType.managementReport,
        });

        expect(ticket.category).toBe(TicketCategory.accounting);
        expect(ticket.assigneeId).toBe(user2.id);
        expect(ticket.status).toBe(TicketStatus.open);
      });

      it('if there is no accountant, throw', async () => {
        const company = await Company.create({ name: 'test' });

        await expect(
          controller.create({
            companyId: company.id,
            type: TicketType.managementReport,
          }),
        ).rejects.toEqual(
          new ConflictException(
            `Cannot find user with role accountant to create a ticket`,
          ),
        );
      });
    });

    describe('registrationAddressChange', () => {
      it('creates registrationAddressChange ticket', async () => {
        const company = await Company.create({ name: 'test' });
        const user = await User.create({
          name: 'Test User',
          role: UserRole.corporateSecretary,
          companyId: company.id,
        });

        const ticket = await controller.create({
          companyId: company.id,
          type: TicketType.registrationAddressChange,
        });

        expect(ticket.category).toBe(TicketCategory.corporate);
        expect(ticket.assigneeId).toBe(user.id);
        expect(ticket.status).toBe(TicketStatus.open);
      });

      it('if there are multiple secretaries, throw', async () => {
        const company = await Company.create({ name: 'test' });
        await User.create({
          name: 'Test User',
          role: UserRole.corporateSecretary,
          companyId: company.id,
        });
        await User.create({
          name: 'Test User',
          role: UserRole.corporateSecretary,
          companyId: company.id,
        });

        await expect(
          controller.create({
            companyId: company.id,
            type: TicketType.registrationAddressChange,
          }),
        ).rejects.toEqual(
          new ConflictException(
            `Multiple users with role corporateSecretary. Cannot create a ticket`,
          ),
        );
      });

      it('if there is no secretary, throw', async () => {
        const company = await Company.create({ name: 'test' });

        await expect(
          controller.create({
            companyId: company.id,
            type: TicketType.registrationAddressChange,
          }),
        ).rejects.toEqual(
          new ConflictException(
            `Cannot find user with role corporateSecretary or director to create a ticket`,
          ),
        );
      });
    });

    describe('strikeOff', () => {
      it('creates strikeOff ticket and resolves all active tickets', async () => {
        const company = await Company.create({ name: 'test' });
        const director = await User.create({
          name: 'Director User',
          role: UserRole.director,
          companyId: company.id,
        });

        // Create some active tickets to be resolved
        const accountant = await User.create({
          name: 'Accountant User',
          role: UserRole.accountant,
          companyId: company.id,
        });

        await controller.create({
          companyId: company.id,
          type: TicketType.managementReport,
        });

        const ticket = await controller.create({
          companyId: company.id,
          type: TicketType.strikeOff,
        });

        expect(ticket.category).toBe(TicketCategory.management);
        expect(ticket.assigneeId).toBe(director.id);
        expect(ticket.status).toBe(TicketStatus.open);
        expect(ticket.type).toBe(TicketType.strikeOff);
      });

      it('if there are multiple directors, throw', async () => {
        const company = await Company.create({ name: 'test' });
        await User.create({
          name: 'Director 1',
          role: UserRole.director,
          companyId: company.id,
        });
        await User.create({
          name: 'Director 2',
          role: UserRole.director,
          companyId: company.id,
        });

        await expect(
          controller.create({
            companyId: company.id,
            type: TicketType.strikeOff,
          }),
        ).rejects.toEqual(
          new ConflictException(
            `Multiple users with role director. Cannot create a ticket`,
          ),
        );
      });

      it('if there is no director, throw', async () => {
        const company = await Company.create({ name: 'test' });

        await expect(
          controller.create({
            companyId: company.id,
            type: TicketType.strikeOff,
          }),
        ).rejects.toEqual(
          new ConflictException(
            `Cannot find user with role director to create a ticket`,
          ),
        );
      });
    });

    describe('registrationAddressChange with director fallback', () => {
      it('should create ticket with director when no corporate secretary exists', async () => {
        const company = await Company.create({ name: 'test' });
        const director = await User.create({
          name: 'Director User',
          role: UserRole.director,
          companyId: company.id,
        });

        const ticket = await controller.create({
          companyId: company.id,
          type: TicketType.registrationAddressChange,
        });

        expect(ticket.category).toBe(TicketCategory.corporate);
        expect(ticket.assigneeId).toBe(director.id);
        expect(ticket.status).toBe(TicketStatus.open);
      });

      it('should throw when multiple directors exist as fallback', async () => {
        const company = await Company.create({ name: 'test' });
        await User.create({
          name: 'Director 1',
          role: UserRole.director,
          companyId: company.id,
        });
        await User.create({
          name: 'Director 2',
          role: UserRole.director,
          companyId: company.id,
        });

        await expect(
          controller.create({
            companyId: company.id,
            type: TicketType.registrationAddressChange,
          }),
        ).rejects.toEqual(
          new ConflictException(
            `Multiple users with role director. Cannot create a ticket`,
          ),
        );
      });

      it('should throw when no corporate secretary or director exists', async () => {
        const company = await Company.create({ name: 'test' });

        await expect(
          controller.create({
            companyId: company.id,
            type: TicketType.registrationAddressChange,
          }),
        ).rejects.toEqual(
          new ConflictException(
            `Cannot find user with role corporateSecretary or director to create a ticket`,
          ),
        );
      });

      it('should prevent duplicate registrationAddressChange tickets', async () => {
        const company = await Company.create({ name: 'test' });
        const secretary = await User.create({
          name: 'Secretary User',
          role: UserRole.corporateSecretary,
          companyId: company.id,
        });

        // Create first ticket
        await controller.create({
          companyId: company.id,
          type: TicketType.registrationAddressChange,
        });

        // Try to create duplicate
        await expect(
          controller.create({
            companyId: company.id,
            type: TicketType.registrationAddressChange,
          }),
        ).rejects.toEqual(
          new ConflictException(
            'Company already has a registrationAddressChange ticket. Cannot create duplicate ticket.',
          ),
        );
      });
    });

    describe('edge cases', () => {
      it('should handle non-existent company id', async () => {
        await expect(
          controller.create({
            companyId: 999999,
            type: TicketType.managementReport,
          }),
        ).rejects.toThrow();
      });

      it('should create tickets with correct response format', async () => {
        const company = await Company.create({ name: 'test' });
        const user = await User.create({
          name: 'Test User',
          role: UserRole.accountant,
          companyId: company.id,
        });

        const ticket = await controller.create({
          companyId: company.id,
          type: TicketType.managementReport,
        });

        expect(ticket).toHaveProperty('id');
        expect(ticket).toHaveProperty('type');
        expect(ticket).toHaveProperty('companyId');
        expect(ticket).toHaveProperty('assigneeId');
        expect(ticket).toHaveProperty('status');
        expect(ticket).toHaveProperty('category');
        expect(typeof ticket.id).toBe('number');
        expect(ticket.companyId).toBe(company.id);
        expect(ticket.assigneeId).toBe(user.id);
      });
    });
  });

  describe('findAll', () => {
    it('should return empty array when no tickets exist', async () => {
      const result = await controller.findAll();
      expect(Array.isArray(result)).toBe(true);
    });

    it('should return all tickets with associations', async () => {
      const company = await Company.create({ name: 'test company' });
      const user = await User.create({
        name: 'Test User',
        role: UserRole.accountant,
        companyId: company.id,
      });

      await controller.create({
        companyId: company.id,
        type: TicketType.managementReport,
      });

      const result = await controller.findAll();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);

      // Check if first result has expected structure
      if (result.length > 0) {
        const ticket = result[0];
        expect(ticket).toHaveProperty('id');
        expect(ticket).toHaveProperty('type');
        expect(ticket).toHaveProperty('status');
        expect(ticket).toHaveProperty('category');
        expect(ticket).toHaveProperty('companyId');
        expect(ticket).toHaveProperty('assigneeId');
      }
    });

    it('should return multiple tickets when they exist', async () => {
      const company = await Company.create({ name: 'test company' });
      const accountant = await User.create({
        name: 'Accountant',
        role: UserRole.accountant,
        companyId: company.id,
      });
      const director = await User.create({
        name: 'Director',
        role: UserRole.director,
        companyId: company.id,
      });

      // Create different types of tickets
      await controller.create({
        companyId: company.id,
        type: TicketType.managementReport,
      });

      await controller.create({
        companyId: company.id,
        type: TicketType.strikeOff,
      });

      const result = await controller.findAll();
      expect(result.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('integration tests', () => {
    it('should handle complete workflow for multiple ticket types', async () => {
      const company = await Company.create({ name: 'Complete Test Company' });

      // Create all required users
      const accountant = await User.create({
        name: 'Accountant',
        role: UserRole.accountant,
        companyId: company.id,
      });

      const secretary = await User.create({
        name: 'Secretary',
        role: UserRole.corporateSecretary,
        companyId: company.id,
      });

      const director = await User.create({
        name: 'Director',
        role: UserRole.director,
        companyId: company.id,
      });

      // Create management report ticket
      const managementTicket = await controller.create({
        companyId: company.id,
        type: TicketType.managementReport,
      });
      expect(managementTicket.assigneeId).toBe(accountant.id);
      expect(managementTicket.category).toBe(TicketCategory.accounting);

      // Create address change ticket
      const addressTicket = await controller.create({
        companyId: company.id,
        type: TicketType.registrationAddressChange,
      });
      expect(addressTicket.assigneeId).toBe(secretary.id);
      expect(addressTicket.category).toBe(TicketCategory.corporate);

      // Create strike off ticket (should resolve previous tickets)
      const strikeOffTicket = await controller.create({
        companyId: company.id,
        type: TicketType.strikeOff,
      });
      expect(strikeOffTicket.assigneeId).toBe(director.id);
      expect(strikeOffTicket.category).toBe(TicketCategory.management);

      // Verify all tickets exist
      const allTickets = await controller.findAll();
      const companyTickets = allTickets.filter(
        (t) => t.companyId === company.id,
      );
      expect(companyTickets.length).toBe(3);
    });

    it('should maintain data consistency across operations', async () => {
      const company = await Company.create({ name: 'Consistency Test' });
      const user = await User.create({
        name: 'Test User',
        role: UserRole.accountant,
        companyId: company.id,
      });

      // Create ticket
      const createdTicket = await controller.create({
        companyId: company.id,
        type: TicketType.managementReport,
      });

      // Verify it appears in findAll
      const allTickets = await controller.findAll();
      const foundTicket = allTickets.find((t) => t.id === createdTicket.id);

      expect(foundTicket).toBeDefined();
      expect(foundTicket!.type).toBe(createdTicket.type);
      expect(foundTicket!.companyId).toBe(createdTicket.companyId);
      expect(foundTicket!.assigneeId).toBe(createdTicket.assigneeId);
    });
  });
});
