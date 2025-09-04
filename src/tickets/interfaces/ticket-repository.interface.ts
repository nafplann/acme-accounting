import { Ticket, TicketType } from '../../../db/models/Ticket';

export interface ITicketRepository {
  findAll(includeAssociations?: boolean): Promise<Ticket[]>;
  findById(id: number, includeAssociations?: boolean): Promise<Ticket | null>;
  findByCompanyAndType(companyId: number, type: TicketType): Promise<Ticket[]>;
  resolveAllActiveTicketsForCompany(
    companyId: number,
  ): Promise<[number, Ticket[]]>;
  create(ticketData: Partial<Ticket>): Promise<Ticket>;
  update(id: number, ticketData: Partial<Ticket>): Promise<[number, Ticket[]]>;
  delete(id: number): Promise<number>;
}
