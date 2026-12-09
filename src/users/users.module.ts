import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { User } from './entities/users.entity.js';
import { Roles } from '../roles/entities/roles.entity.js';
import { UserRoles } from '../roles/entities/user_roles.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([User, Roles, UserRoles])],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}