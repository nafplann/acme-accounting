import { Injectable } from '@nestjs/common';
import { Company } from '../../../db/models/Company';
import { Ticket } from '../../../db/models/Ticket';
import { ICompanyRepository } from '../interfaces/company-repository.interface';

@Injectable()
export class CompanyRepository implements ICompanyRepository {
  async findAll(): Promise<Company[]> {
    return await Company.findAll();
  }

  async findById(id: number): Promise<Company | null> {
    return await Company.findByPk(id);
  }

  async findByIdWithTickets(id: number): Promise<Company | null> {
    return await Company.findByPk(id, {
      include: [Ticket],
    });
  }
}
