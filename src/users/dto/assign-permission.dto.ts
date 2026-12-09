// roles/dto/assign-permission.dto.ts
import { IsUUID } from 'class-validator';

export class AssignPermissionDto {
  @IsUUID()
  permission: string;
}