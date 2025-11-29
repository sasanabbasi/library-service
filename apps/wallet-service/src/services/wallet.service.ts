import {
  WalletService as DbWalletService,
  TransactionService,
} from '@library-service/database-client';
import { Wallet, Transaction } from '@library-service/common';
import { injectable, inject } from 'inversify';
import { TYPES } from '../startup/types';

@injectable()
export class WalletService {
  constructor(
    @inject(TYPES.DbWalletService) private readonly dbWalletService: DbWalletService,
    @inject(TYPES.TransactionService) private readonly transactionService: TransactionService
  ) {}

  async getWalletByUserId(userId: string): Promise<Wallet | null> {
    return this.dbWalletService.getWalletByUserId(userId);
  }

  async getWalletById(id: string): Promise<Wallet | null> {
    return this.dbWalletService.getWalletById(id);
  }

  async getTransactionsByWalletId(walletId: string): Promise<Transaction[]> {
    return this.transactionService.getTransactionsByWalletId(walletId);
  }

  async getAllTransactions(): Promise<Transaction[]> {
    return this.transactionService.getAllTransactions();
  }

  async getLibraryWallet(): Promise<Wallet | null> {
    return this.dbWalletService.getLibraryWallet();
  }
}
