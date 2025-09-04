import {
  TicketType,
  TicketStatus,
  TicketCategory,
} from '../../../db/models/Ticket';

export interface TicketResponseDto {
  id: number;
  type: TicketType;
  companyId: number;
  assigneeId: number;
  status: TicketStatus;
  category: TicketCategory;
}
