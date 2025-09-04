import { Module } from '@nestjs/common';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';
import { TicketRepository } from './repositories/ticket.repository';
import { UserRepository } from './repositories/user.repository';
import { CompanyRepository } from './repositories/company.repository';

@Module({
  controllers: [TicketsController],
  providers: [
    TicketsService,
    {
      provide: 'TICKET_REPOSITORY',
      useClass: TicketRepository,
    },
    {
      provide: 'USER_REPOSITORY',
      useClass: UserRepository,
    },
    {
      provide: 'COMPANY_REPOSITORY',
      useClass: CompanyRepository,
    },
  ],
  exports: [TicketsService],
})
export class TicketsModule {}
