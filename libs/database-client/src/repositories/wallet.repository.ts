import { Wallet as PrismaWallet } from '../.generated';
import { Wallet } from '@library-service/common';
import { BaseRepository } from './base.repository';

export class WalletRepository extends BaseRepository<Wallet, PrismaWallet> {
  constructor() {
    super('wallet');
  }

  protected mapToEntity(wallet: PrismaWallet): Wallet {
    return {
      id: wallet.id,
      userId: wallet.userId,
      balance: wallet.balance,
      createdAt: wallet.createdAt,
      updatedAt: wallet.updatedAt,
    };
  }
}
