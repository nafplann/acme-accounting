import { Company } from '../../../db/models/Company';

export interface ICompanyRepository {
  findAll(): Promise<Company[]>;
  findById(id: number): Promise<Company | null>;
  findByIdWithTickets(id: number): Promise<Company | null>;
}
