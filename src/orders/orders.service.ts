import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { DataSource, Repository } from 'typeorm';
import { CreateOrderDto } from './dto/create.order.js';
import { Order } from './entities/order.entity.js';
import { OrderItem } from './entities/orderItem.entity.js';
import { Book } from '../books/entities/book.entity.js';
import { Customer } from '../customers/entities/customer.entity.js';

const ALLOWED_ORDER_STATUSES = [
  'pending',
  'paid',
  'processing',
  'shipped',
  'completed',
  'cancelled',
] as const;

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    private readonly dataSource: DataSource,
  ) {}

  async findAll(): Promise<Order[]> {
    return await this.orderRepository.find({
      relations: {
        customer: true,
        orderItems: { book: true },
        payment: true,
        shipment: true,
      },
    });
  }

  async findOne(id: string): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: {
        customer: true,
        orderItems: { book: true },
        payment: true,
        shipment: true,
      },
    });

    if (!order) {
      throw new NotFoundException(`Pesanan dengan ID ${id} tidak ditemukan`);
    }

    return order;
  }

  // Membuat pesanan baru dalam satu transaksi ACID (semua berhasil -> COMMIT, 1 gagal -> ROLLBACK)
  async create(createOrderDto: CreateOrderDto): Promise<Order> {
    return await this.dataSource.transaction(async (manager) => {
      const customer = await manager.findOneBy(Customer, {
        id: createOrderDto.customerId,
      });

      if (!customer) {
        throw new NotFoundException(
          `Pelanggan dengan ID ${createOrderDto.customerId} tidak ditemukan`,
        );
      }

      const orderNumber =
        createOrderDto.orderNumber?.trim() ||
        `ORD-${Date.now()}-${randomUUID().slice(0, 6).toUpperCase()}`;

      const order = manager.create(Order, {
        customer,
        orderNumber,
        status: createOrderDto.status ?? 'pending',
        totalAmount: 0,
      });

      const savedOrder = await manager.save(Order, order);

      // Gabungkan item dengan bookId yang sama dan urutkan untuk mencegah deadlock saat row locking
      const mergedItems = new Map<string, number>();
      for (const item of createOrderDto.items) {
        if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
          throw new BadRequestException(
            `Jumlah buku untuk ID ${item.bookId} harus minimal 1`,
          );
        }
        mergedItems.set(
          item.bookId,
          (mergedItems.get(item.bookId) ?? 0) + item.quantity,
        );
      }

      const sortedItems = Array.from(mergedItems.entries()).sort(([a], [b]) =>
        a.localeCompare(b),
      );

      let totalAmount = 0;

      for (const [bookId, quantity] of sortedItems) {
        // Kunci baris buku (SELECT ... FOR UPDATE) untuk menjaga Isolation agar stok tidak race condition
        const book = await manager.findOne(Book, {
          where: { id: bookId },
          lock: { mode: 'pessimistic_write' },
        });

        if (!book) {
          throw new NotFoundException(`Buku dengan ID ${bookId} tidak ditemukan`);
        }

        if (!book.isAvailable) {
          throw new BadRequestException(
            `Buku "${book.title}" sedang tidak tersedia`,
          );
        }

        if (book.stock < quantity) {
          throw new BadRequestException(
            `Stok buku "${book.title}" tidak mencukupi (tersisa ${book.stock}, diminta ${quantity})`,
          );
        }

        book.stock -= quantity;
        await manager.save(Book, book);

        const unitPrice = Number(book.price);
        const subtotal = Number((unitPrice * quantity).toFixed(2));
        totalAmount = Number((totalAmount + subtotal).toFixed(2));

        const orderItem = manager.create(OrderItem, {
          order: savedOrder,
          book,
          quantity,
          price: unitPrice,
          subtotal,
        });

        await manager.save(OrderItem, orderItem);
      }

      savedOrder.totalAmount = totalAmount;
      await manager.save(Order, savedOrder);

      const completeOrder = await manager.findOne(Order, {
        where: { id: savedOrder.id },
        relations: {
          customer: true,
          orderItems: { book: true },
        },
      });

      return completeOrder ?? savedOrder;
    });
  }

  async updateStatus(id: string, status: string): Promise<Order> {
    if (
      !status ||
      !ALLOWED_ORDER_STATUSES.includes(
        status as (typeof ALLOWED_ORDER_STATUSES)[number],
      )
    ) {
      throw new BadRequestException(
        `Status pesanan harus salah satu dari: ${ALLOWED_ORDER_STATUSES.join(', ')}`,
      );
    }

    return await this.dataSource.transaction(async (manager) => {
      const order = await manager.findOne(Order, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!order) {
        throw new NotFoundException(`Pesanan dengan ID ${id} tidak ditemukan`);
      }

      const previousStatus = order.status;
      if (previousStatus !== 'cancelled' && status === 'cancelled') {
        const items = await manager.find(OrderItem, {
          where: { order: { id: order.id } },
          relations: { book: true },
        });

        const sortedItems = [...items].sort((a, b) =>
          a.book.id.localeCompare(b.book.id),
        );

        for (const item of sortedItems) {
          const book = await manager.findOne(Book, {
            where: { id: item.book.id },
            lock: { mode: 'pessimistic_write' },
          });
          if (book) {
            book.stock += item.quantity;
            await manager.save(Book, book);
          }
        }
      }

      order.status = status;
      return await manager.save(Order, order);
    });
  }

  async remove(id: string): Promise<{ message: string; deletedId: string }> {
    const order = await this.findOne(id);
    await this.orderRepository.remove(order);
    return {
      message: 'Pesanan berhasil dihapus',
      deletedId: id,
    };
  }
}
