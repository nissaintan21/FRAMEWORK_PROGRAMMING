import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { OrdersService } from './orders.service.js';
import { Order } from './entities/order.entity.js';
import { OrderItem } from './entities/orderItem.entity.js';
import { Book } from '../books/entities/book.entity.js';
import { Customer } from '../customers/entities/customer.entity.js';

describe('OrdersService', () => {
  let service: OrdersService;
  let mockManager: {
    findOneBy: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    find: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    mockManager = {
      findOneBy: vi.fn(),
      findOne: vi.fn(),
      find: vi.fn(),
      create: vi.fn((_entity, data) => data),
      save: vi.fn(async (_entity, data) => data),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        {
          provide: getRepositoryToken(Order),
          useValue: {
            find: vi.fn(),
            findOne: vi.fn(),
            remove: vi.fn(),
          },
        },
        {
          provide: DataSource,
          useValue: {
            transaction: vi.fn(async (cb: (manager: typeof mockManager) => unknown) =>
              cb(mockManager),
            ),
          },
        },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create order, deduct stock, and calculate totalAmount inside transaction', async () => {
    const customer = { id: 'cust-1', name: 'Nissa' } as Customer;
    const book = {
      id: 'book-1',
      title: 'Clean Code',
      price: 100000,
      stock: 5,
      isAvailable: true,
    } as Book;

    mockManager.findOneBy.mockResolvedValue(customer);
    mockManager.findOne
      .mockResolvedValueOnce(book)
      .mockResolvedValueOnce({
        id: 'order-1',
        totalAmount: 200000,
        customer,
        orderItems: [{ book, quantity: 2, price: 100000, subtotal: 200000 }],
      });
    mockManager.save.mockImplementation(async (entity, data) => {
      if (entity === Order && !data.id) {
        return { ...data, id: 'order-1' };
      }
      return data;
    });

    const result = await service.create({
      customerId: 'cust-1',
      items: [{ bookId: 'book-1', quantity: 2 }],
    });

    expect(book.stock).toBe(3);
    expect(result.totalAmount).toBe(200000);
    expect(mockManager.findOne).toHaveBeenCalledWith(Book, {
      where: { id: 'book-1' },
      lock: { mode: 'pessimistic_write' },
    });
    expect(mockManager.create).toHaveBeenCalledWith(
      OrderItem,
      expect.objectContaining({ quantity: 2, price: 100000, subtotal: 200000 }),
    );
  });

  it('should throw NotFoundException when customer does not exist', async () => {
    mockManager.findOneBy.mockResolvedValue(null);

    await expect(
      service.create({
        customerId: 'missing-cust',
        items: [{ bookId: 'book-1', quantity: 1 }],
      }),
    ).rejects.toThrow(NotFoundException);

    expect(mockManager.save).not.toHaveBeenCalled();
  });

  it('should throw BadRequestException when book stock is insufficient', async () => {
    mockManager.findOneBy.mockResolvedValue({ id: 'cust-1' });
    mockManager.findOne.mockResolvedValue({
      id: 'book-1',
      title: 'Clean Code',
      price: 100000,
      stock: 1,
      isAvailable: true,
    });

    await expect(
      service.create({
        customerId: 'cust-1',
        items: [{ bookId: 'book-1', quantity: 3 }],
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
