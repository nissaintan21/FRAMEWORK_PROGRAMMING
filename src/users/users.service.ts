import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/users.entity.js';
import { CreateUsersDto } from './dto/create-users.dto.js';
import { AssignRoleDto } from './dto/assign-role.dto.js';
import { Roles } from '../roles/entities/roles.entity.js';
import { UserRoles } from '../roles/entities/user_roles.entity.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Roles)
    private readonly rolesRepo: Repository<Roles>,
    @InjectRepository(UserRoles)
    private readonly userRolesRepo: Repository<UserRoles>,
  ) {}

  async findAll(): Promise<User[]> {
    return await this.userRepository.find();
  }

  async findOne(id: number): Promise<User> {
    const user = await this.userRepository.findOneBy({ id });
    if (!user) {
      throw new NotFoundException(`User dengan ID ${id} tidak ditemukan`);
    }
    return user;
  }

  async create(createUsersDto: CreateUsersDto): Promise<User> {
    const user = this.userRepository.create(createUsersDto);
    return await this.userRepository.save(user);
  }

  async remove(id: number): Promise<{ message: string; deletedId: number }> {
    await this.findOne(id);
    await this.userRepository.softDelete(id);
    return { message: 'User berhasil dihapus', deletedId: id };
  }

  async assignRole(userId: number, dto: AssignRoleDto) {
    const user = await this.findOne(userId);

    const role = await this.rolesRepo.findOneBy({ id: dto.role });
    if (!role) throw new NotFoundException('Role not found');

    const exists = await this.userRolesRepo.findOneBy({
      userId: String(user.id),
      roleId: role.id,
    });
    if (exists) throw new ConflictException('Role already assigned');

    return this.userRolesRepo.save(
      this.userRolesRepo.create({
        userId: String(user.id),
        roleId: String(role.id),
      }),
    );
  }
}