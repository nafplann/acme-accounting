import { User, UserRole } from '../../../db/models/User';

export interface IUserRepository {
  findAll(): Promise<User[]>;
  findById(id: number): Promise<User | null>;
  findByCompanyAndRole(companyId: number, role: UserRole): Promise<User[]>;
}
