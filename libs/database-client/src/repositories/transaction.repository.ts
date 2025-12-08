import { Transaction as PrismaTransaction } from '../.generated';
import { Transaction, TransactionType } from '@library-service/common';
import { BaseRepository } from './base.repository';

export class TransactionRepository extends BaseRepository<Transaction, PrismaTransaction> {
  constructor() {
    super('transaction');
  }

  async createWithTransaction(data: any, tx: any): Promise<Transaction> {
    const result = await tx.transaction.create({ data });
    return this.mapToEntity(result);
  }

  protected mapToEntity(transaction: PrismaTransaction): Transaction {
    return {
      id: transaction.id,
      walletId: transaction.walletId,
      amount: transaction.amount,
      type: transaction.type as TransactionType,
      description: transaction.description,
      relatedEntityId: transaction.relatedEntityId || undefined,
      relatedEntityType: transaction.relatedEntityType || undefined,
      createdAt: transaction.createdAt,
    };
  }
}
