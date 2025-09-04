import { Injectable } from '@nestjs/common';
import { Ticket, TicketType, TicketStatus } from '../../../db/models/Ticket';
import { Company } from '../../../db/models/Company';
import { User } from '../../../db/models/User';
import { ITicketRepository } from '../interfaces/ticket-repository.interface';

@Injectable()
export class TicketRepository implements ITicketRepository {
  async findAll(includeAssociations: boolean = false): Promise<Ticket[]> {
    const include = includeAssociations ? [Company, User] : [];
    return await Ticket.findAll({ include });
  }

  async findById(
    id: number,
    includeAssociations: boolean = false,
  ): Promise<Ticket | null> {
    const include = includeAssociations ? [Company, User] : [];
    return await Ticket.findByPk(id, { include });
  }

  async findByCompanyAndType(
    companyId: number,
    type: TicketType,
  ): Promise<Ticket[]> {
    return await Ticket.findAll({
      where: { companyId, type },
    });
  }

  async resolveAllActiveTicketsForCompany(
    companyId: number,
  ): Promise<[number, Ticket[]]> {
    return await Ticket.update(
      { status: TicketStatus.resolved },
      {
        where: {
          companyId,
          status: TicketStatus.open,
        },
        returning: true,
      },
    );
  }

  async create(ticketData: Partial<Ticket>): Promise<Ticket> {
    return await Ticket.create(ticketData);
  }

  async update(
    id: number,
    ticketData: Partial<Ticket>,
  ): Promise<[number, Ticket[]]> {
    return await Ticket.update(ticketData, {
      where: { id },
      returning: true,
    });
  }

  async delete(id: number): Promise<number> {
    return await Ticket.destroy({ where: { id } });
  }
}
