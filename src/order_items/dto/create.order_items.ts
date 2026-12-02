import { IsInt, IsNotEmpty, IsNumber, IsUUID, Min } from "class-validator";

export class CreateOrderItemsDto {
    @IsNotEmpty({ message: "Order ID harus diisi" })
    @IsUUID("4", { message: "Order ID harus berupa UUID" })
    readonly order_id: string;

    @IsNotEmpty({ message: "Book ID harus diisi" })
    @IsUUID("4", { message: "Book ID harus berupa UUID" })
    readonly book_id: string;

    @IsNotEmpty({ message: "Jumlah harus diisi" })
    @IsInt({ message: "Jumlah harus berupa bilangan bulat" })
    @Min(1, { message: "Jumlah minimal 1" })
    readonly quantity: number;

    @IsNotEmpty({ message: "Harga harus diisi" })
    @IsNumber({ maxDecimalPlaces: 2 }, { message: "Harga harus berupa angka (maks 2 desimal)" })
    @Min(0, { message: "Harga tidak boleh negatif" })
    readonly price: number;

    @IsNotEmpty({ message: "Subtotal harus diisi" })
    @IsNumber({ maxDecimalPlaces: 2 }, { message: "Subtotal harus berupa angka (maks 2 desimal)" })
    @Min(0, { message: "Subtotal tidak boleh negatif" })
    readonly subtotal: number;
}