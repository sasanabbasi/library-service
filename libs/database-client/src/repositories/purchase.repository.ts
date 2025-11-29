import { Purchase as PrismaPurchase } from '../.generated';
import { Purchase } from '@library-service/common';
import { BaseRepository } from './base.repository';

export class PurchaseRepository extends BaseRepository<Purchase, PrismaPurchase> {
  constructor() {
    super('purchase');
  }

  async aggregate(where?: any): Promise<{ _sum: { quantity: number | null } }> {
    return this.getModel().aggregate({
      where,
      _sum: { quantity: true },
    });
  }

  protected mapToEntity(purchase: PrismaPurchase): Purchase {
    return {
      id: purchase.id,
      bookId: purchase.bookId,
      userId: purchase.userId,
      quantity: purchase.quantity,
      price: purchase.price,
      purchasedAt: purchase.purchasedAt,
    };
  }
}
