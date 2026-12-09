import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Roles } from './entities/roles.entity.js';
import { Permissions } from '../permissions/entities/permissions.entity.js';
import { RolePermissions } from '../permissions/entities/role_permissions.entity.js';
import { AssignPermissionDto } from './dto/assign-permission.dto.js';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Roles)
    private readonly rolesRepo: Repository<Roles>,
    @InjectRepository(Permissions)
    private readonly permissionsRepo: Repository<Permissions>,
    @InjectRepository(RolePermissions)
    private readonly rolePermissionsRepo: Repository<RolePermissions>,
  ) {}

 async assignPermission(roleId: string, dto: AssignPermissionDto) {
  const role = await this.rolesRepo.findOneBy({ id: roleId });
  if (!role) throw new NotFoundException('Role not found');

  const permission = await this.permissionsRepo.findOneBy({
    id: dto.permission,
  });
  if (!permission) throw new NotFoundException('Permission not found');

  const exists = await this.rolePermissionsRepo.findOneBy({
    roleId: role.id,
    permissionId: permission.id,
  });
  if (exists) throw new ConflictException('Permission already assigned');

  return this.rolePermissionsRepo.save(
    this.rolePermissionsRepo.create({
      roleId: role.id,
      permissionId: permission.id,
    }),
  );
}
}