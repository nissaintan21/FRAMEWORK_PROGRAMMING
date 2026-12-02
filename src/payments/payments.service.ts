import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Payment } from './entities/payment.entity.js';
import { CreatePaymentDto } from './dto/create.payment.js';
import { Order } from '../orders/entities/order.entity.js';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    private readonly dataSource: DataSource,
  ) {}

  async findAll(): Promise<Payment[]> {
    return await this.paymentRepository.find({
      relations: { order: true },
    });
  }

  async findOne(id: string): Promise<Payment> {
    const payment = await this.paymentRepository.findOne({
      where: { id },
      relations: { order: true },
    });

    if (!payment) {
      throw new NotFoundException(`Pembayaran dengan ID ${id} tidak ditemukan`);
    }

    return payment;
  }

  async create(createPaymentDto: CreatePaymentDto): Promise<Payment> {
    const { orderId, paymentMethod, amount, status = 'pending' } = createPaymentDto;

    return await this.dataSource.transaction(async (manager) => {
      const order = await manager.findOne(Order, {
        where: { id: orderId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!order) {
        throw new NotFoundException(`Pesanan dengan ID ${orderId} tidak ditemukan`);
      }

      const isPaid = status.toLowerCase() === 'paid' || status.toLowerCase() === 'success';

      const payment = manager.create(Payment, {
        order,
        paymentMethod,
        amount,
        status,
        paidAt: isPaid ? new Date() : null,
      });

      if (isPaid) {
        order.status = 'paid';
        await manager.save(Order, order);
      }

      return await manager.save(Payment, payment);
    });
  }

  async remove(id: string): Promise<{ message: string; deletedId: string }> {
    const payment = await this.findOne(id);
    await this.paymentRepository.remove(payment);
    return {
      message: 'Pembayaran berhasil dihapus',
      deletedId: id,
    };
  }
}
