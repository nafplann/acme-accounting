import { ConflictException, Inject, Injectable } from '@nestjs/common';
import {
  TicketCategory,
  TicketStatus,
  TicketType,
} from '../../db/models/Ticket';
import { UserRole } from '../../db/models/User';
import { ITicketRepository } from './interfaces/ticket-repository.interface';
import { IUserRepository } from './interfaces/user-repository.interface';
import { ICompanyRepository } from './interfaces/company-repository.interface';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { TicketResponseDto } from './dto/ticket-response.dto';

@Injectable()
export class TicketsService {
  constructor(
    @Inject('TICKET_REPOSITORY')
    private readonly ticketRepository: ITicketRepository,
    @Inject('USER_REPOSITORY')
    private readonly userRepository: IUserRepository,
    @Inject('COMPANY_REPOSITORY')
    private readonly companyRepository: ICompanyRepository,
  ) {}

  async findAll() {
    return await this.ticketRepository.findAll(true);
  }

  async create(createTicketDto: CreateTicketDto): Promise<TicketResponseDto> {
    const { type, companyId } = createTicketDto;

    // When creating a registrationAddressChange ticket, if the company already has a ticket with this type, throw a duplication error.
    if (type === TicketType.registrationAddressChange) {
      const existingTickets = await this.ticketRepository.findByCompanyAndType(
        companyId,
        type,
      );
      if (existingTickets.length > 0) {
        throw new ConflictException(
          `Company already has a ${type} ticket. Cannot create duplicate ticket.`,
        );
      }
    }

    // Business logic: Determine category based on ticket type
    const category = this.getCategoryForTicketType(type);

    // Business logic: Determine required user role based on ticket type
    const userRole = this.getUserRoleForTicketType(type);

    // Find assignees with the required role
    let assignees = await this.userRepository.findByCompanyAndRole(
      companyId,
      userRole,
    );

    // Special handling for registrationAddressChange tickets
    if (type === TicketType.registrationAddressChange && !assignees.length) {
      // If no corporate secretary found, try to find a director
      const directors = await this.userRepository.findByCompanyAndRole(
        companyId,
        UserRole.director,
      );

      if (directors.length > 1) {
        throw new ConflictException(
          `Multiple users with role ${UserRole.director}. Cannot create a ticket`,
        );
      }

      if (directors.length === 1) {
        assignees = directors;
      }
    }

    // Business validation: Check if assignees exist
    if (!assignees.length) {
      const roleOrFallback =
        type === TicketType.registrationAddressChange
          ? `${userRole} or ${UserRole.director}`
          : userRole;
      throw new ConflictException(
        `Cannot find user with role ${roleOrFallback} to create a ticket`,
      );
    }

    // Business validation: Corporate secretary and director should be unique
    if (
      (userRole === UserRole.corporateSecretary ||
        userRole === UserRole.director) &&
      assignees.length > 1
    ) {
      throw new ConflictException(
        `Multiple users with role ${userRole}. Cannot create a ticket`,
      );
    }

    // Special handling for strikeOff tickets - resolve all active tickets first
    if (type === TicketType.strikeOff) {
      await this.ticketRepository.resolveAllActiveTicketsForCompany(companyId);
    }

    const assignee = assignees[0];

    // Create the ticket
    const ticket = await this.ticketRepository.create({
      companyId,
      assigneeId: assignee.id,
      category,
      type,
      status: TicketStatus.open,
    });

    // Transform to DTO
    return {
      id: ticket.id,
      type: ticket.type,
      assigneeId: ticket.assigneeId,
      status: ticket.status,
      category: ticket.category,
      companyId: ticket.companyId,
    };
  }

  private getCategoryForTicketType(type: TicketType): TicketCategory {
    switch (type) {
      case TicketType.managementReport:
        return TicketCategory.accounting;
      case TicketType.registrationAddressChange:
        return TicketCategory.corporate;
      case TicketType.strikeOff:
        return TicketCategory.management;
      default:
        return TicketCategory.corporate;
    }
  }

  private getUserRoleForTicketType(type: TicketType): UserRole {
    switch (type) {
      case TicketType.managementReport:
        return UserRole.accountant;
      case TicketType.registrationAddressChange:
        return UserRole.corporateSecretary;
      case TicketType.strikeOff:
        return UserRole.director;
      default:
        return UserRole.corporateSecretary;
    }
  }
}
