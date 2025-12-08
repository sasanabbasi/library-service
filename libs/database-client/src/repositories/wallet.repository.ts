import { Wallet as PrismaWallet } from '../.generated';
import { Wallet } from '@library-service/common';
import { BaseRepository } from './base.repository';

export class WalletRepository extends BaseRepository<Wallet, PrismaWallet> {
  constructor() {
    super('wallet');
  }

  async findByIdWithTransaction(id: string, tx: any): Promise<Wallet | null> {
    const result = await tx.wallet.findUnique({ where: { id } });
    return result ? this.mapToEntity(result) : null;
  }

  async updateWithTransaction(id: string, data: any, tx: any): Promise<Wallet> {
    const result = await tx.wallet.update({ where: { id }, data });
    return this.mapToEntity(result);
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
