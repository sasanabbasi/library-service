import { TransactionRepository } from '../repositories/transaction.repository';
import { Transaction, TransactionType } from '@library-service/common';

export class TransactionService {
  private transactionRepository: TransactionRepository;

  constructor() {
    this.transactionRepository = new TransactionRepository();
  }

  async createTransaction(
    walletId: string,
    amount: number,
    type: TransactionType,
    description: string,
    relatedEntityId?: string,
    relatedEntityType?: string
  ): Promise<Transaction> {
    return this.transactionRepository.create({
      walletId,
      amount,
      type: type as any,
      description,
      relatedEntityId,
      relatedEntityType,
    });
  }

  async getTransactionsByWalletId(walletId: string): Promise<Transaction[]> {
    return this.transactionRepository.findMany(
      { walletId },
      { createdAt: 'desc' }
    );
  }

  async getTransactionById(id: string): Promise<Transaction | null> {
    return this.transactionRepository.findById(id);
  }

  async getAllTransactions(): Promise<Transaction[]> {
    return this.transactionRepository.findMany(undefined, { createdAt: 'desc' });
  }
}
