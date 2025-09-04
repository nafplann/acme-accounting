import { Injectable } from '@nestjs/common';
import { User, UserRole } from '../../../db/models/User';
import { IUserRepository } from '../interfaces/user-repository.interface';

@Injectable()
export class UserRepository implements IUserRepository {
  async findAll(): Promise<User[]> {
    return await User.findAll();
  }

  async findById(id: number): Promise<User | null> {
    return await User.findByPk(id);
  }

  async findByCompanyAndRole(
    companyId: number,
    role: UserRole,
  ): Promise<User[]> {
    return await User.findAll({
      where: { companyId, role },
      order: [['createdAt', 'DESC']],
    });
  }
}
