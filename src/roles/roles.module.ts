import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RolesController } from './roles.controller.js';
import { RolesService } from './roles.service.js';
import { Roles } from './entities/roles.entity.js';
import { Permissions } from '../permissions/entities/permissions.entity.js';
import { RolePermissions } from '../permissions/entities/role_permissions.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Roles, Permissions, RolePermissions])],
  controllers: [RolesController],
  providers: [RolesService],
})
export class RolesModule {}