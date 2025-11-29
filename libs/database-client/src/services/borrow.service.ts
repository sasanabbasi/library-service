import { BorrowRepository } from '../repositories/borrow.repository';
import { Borrow } from '@library-service/common';

export class BorrowService {
  private borrowRepository: BorrowRepository;

  constructor() {
    this.borrowRepository = new BorrowRepository();
  }

  async createBorrow(
    bookId: string,
    userId: string,
    quantity: number,
    dueDate: Date
  ): Promise<Borrow> {
    return this.borrowRepository.create({
      bookId,
      userId,
      quantity,
      dueDate,
    });
  }

  async getBorrowById(id: string): Promise<Borrow | null> {
    return this.borrowRepository.findById(id);
  }

  async getBorrowsByUserId(userId: string): Promise<Borrow[]> {
    return this.borrowRepository.findMany(
      { userId },
      { borrowedAt: 'desc' }
    );
  }

  async getActiveBorrowsByUserId(userId: string): Promise<Borrow[]> {
    return this.borrowRepository.findMany(
      {
        userId,
        returnedAt: null,
      },
      { borrowedAt: 'desc' }
    );
  }

  async getBorrowsByBookId(bookId: string): Promise<Borrow[]> {
    return this.borrowRepository.findMany(
      { bookId },
      { borrowedAt: 'desc' }
    );
  }

  async getActiveBorrowsByBookIdAndUser(
    bookId: string,
    userId: string
  ): Promise<Borrow[]> {
    return this.borrowRepository.findMany({
      bookId,
      userId,
      returnedAt: null,
    });
  }

  async returnBorrow(id: string): Promise<Borrow> {
    return this.borrowRepository.update(id, {
      returnedAt: new Date(),
    });
  }

  async getOverdueBorrows(days: number = 3): Promise<Borrow[]> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    return this.borrowRepository.findMany({
      returnedAt: null,
      borrowedAt: {
        lte: cutoffDate,
      },
      reminderSent: false,
    });
  }

  async markReminderSent(id: string): Promise<Borrow> {
    return this.borrowRepository.update(id, {
      reminderSent: true,
    });
  }

  async countActiveBorrowsByUserId(userId: string): Promise<number> {
    return this.borrowRepository.count({
      userId,
      returnedAt: null,
    });
  }

  async countActiveBorrowsByBookIdAndUser(
    bookId: string,
    userId: string
  ): Promise<number> {
    return this.borrowRepository.count({
      bookId,
      userId,
      returnedAt: null,
    });
  }
}
