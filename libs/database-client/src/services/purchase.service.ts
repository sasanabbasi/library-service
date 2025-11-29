import { PurchaseRepository } from '../repositories/purchase.repository';
import { Purchase } from '@library-service/common';

export class PurchaseService {
  private purchaseRepository: PurchaseRepository;

  constructor() {
    this.purchaseRepository = new PurchaseRepository();
  }

  async createPurchase(
    bookId: string,
    userId: string,
    quantity: number,
    price: number
  ): Promise<Purchase> {
    return this.purchaseRepository.create({
      bookId,
      userId,
      quantity,
      price,
    });
  }

  async getPurchaseById(id: string): Promise<Purchase | null> {
    return this.purchaseRepository.findById(id);
  }

  async getPurchasesByUserId(userId: string): Promise<Purchase[]> {
    return this.purchaseRepository.findMany(
      { userId },
      { purchasedAt: 'desc' }
    );
  }

  async getPurchasesByBookId(bookId: string): Promise<Purchase[]> {
    return this.purchaseRepository.findMany(
      { bookId },
      { purchasedAt: 'desc' }
    );
  }

  async countPurchasesByUserIdAndBookId(
    userId: string,
    bookId: string
  ): Promise<number> {
    return this.purchaseRepository.count({
      userId,
      bookId,
    });
  }

  async countTotalPurchasesByUserId(userId: string): Promise<number> {
    const result = await this.purchaseRepository.aggregate({ userId });
    return result._sum.quantity || 0;
  }
}
