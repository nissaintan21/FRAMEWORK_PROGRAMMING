// users/dto/assign-role.dto.ts
import { IsUUID } from 'class-validator';

export class AssignRoleDto {
  @IsUUID()
  role: string;
}