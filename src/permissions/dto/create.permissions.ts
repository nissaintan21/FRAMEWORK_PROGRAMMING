import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  IsUUID,
  IsDate,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePermissionDto {
  @IsOptional()
  @IsUUID()
  id?: string;

  @IsNotEmpty({ message: 'Nama tidak boleh kosong' })
  @IsString({ message: 'Nama harus berupa teks' })
  @MaxLength(150, { message: 'Nama tidak boleh lebih dari 150 karakter' })
  name: string;

  @IsOptional()
  @IsString({ message: 'Deskripsi harus berupa teks' })
  description?: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate({ message: 'Created At harus berupa tanggal yang valid' })
  createdAt?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate({ message: 'Updated At harus berupa tanggal yang valid' })
  updatedAt?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate({ message: 'Deleted At harus berupa tanggal yang valid' })
  deletedAt?: Date;
}