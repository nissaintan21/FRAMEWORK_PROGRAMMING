import { IsInt, IsNotEmpty, IsUUID, Min } from 'class-validator';

export class CreateOrderItemDto {
  @IsNotEmpty({ message: 'ID buku tidak boleh kosong' })
  @IsUUID('4', { message: 'ID buku harus berupa format UUID yang valid' })
  readonly bookId: string;

  @IsNotEmpty({ message: 'Jumlah buku tidak boleh kosong' })
  @IsInt({ message: 'Jumlah buku harus berupa bilangan bulat' })
  @Min(1, { message: 'Jumlah buku minimal adalah 1' })
  readonly quantity: number;
}
