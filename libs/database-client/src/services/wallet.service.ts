import { WalletRepository } from '../repositories/wallet.repository';
import { TransactionRepository } from '../repositories/transaction.repository';
import { Wallet } from '@library-service/common';
import { getPrismaClient } from '../prisma.service';
import { UserRepository } from '../repositories/user.repository';

export class WalletService {
  private walletRepository: WalletRepository;
  private transactionRepository: TransactionRepository;
  private userRepository: UserRepository;
  private prisma = getPrismaClient();

  constructor() {
    this.walletRepository = new WalletRepository();
    this.transactionRepository = new TransactionRepository();
    this.userRepository = new UserRepository();
  }

  async createWallet(userId: string, initialBalance: number = 0): Promise<Wallet> {
    return this.walletRepository.create({ userId, balance: initialBalance });
  }

  async getWalletByUserId(userId: string): Promise<Wallet | null> {
    const wallets = await this.walletRepository.findMany({ userId });
    return wallets[0] || null;
  }

  async getWalletById(id: string): Promise<Wallet | null> {
    return this.walletRepository.findById(id);
  }

  async getOrCreateWallet(userId: string, initialBalance: number = 0): Promise<Wallet> {
    let wallet = await this.getWalletByUserId(userId);
    if (!wallet) {
      wallet = await this.walletRepository.create({ userId, balance: initialBalance });
    }
    return wallet;
  }

  async updateBalance(id: string, balance: number): Promise<Wallet> {
    return this.walletRepository.update(id, { balance });
  }

  async incrementBalance(id: string, amount: number): Promise<Wallet> {
    const wallet = await this.walletRepository.findById(id);
    if (!wallet) {
      throw new Error('Wallet not found');
    }
    return this.walletRepository.update(id, {
      balance: {
        increment: amount,
      },
    });
  }

  async decrementBalance(id: string, amount: number): Promise<Wallet> {
    const wallet = await this.walletRepository.findById(id);
    if (!wallet) {
      throw new Error('Wallet not found');
    }
    return this.walletRepository.update(id, {
      balance: {
        decrement: amount,
      },
    });
  }

  async getWalletsAboveThreshold(threshold: number): Promise<Wallet[]> {
    return this.walletRepository.findMany({
      balance: {
        gt: threshold,
      },
    });
  }

  async getWalletByUserEmail(email: string): Promise<Wallet | null> {
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      return null;
    }
    return this.getWalletByUserId(user.id);
  }

  async getLibraryWallet(): Promise<Wallet | null> {
    return this.getWalletByUserEmail('library@library-service.com');
  }

  async processTransaction(
    walletId: string,
    amount: number,
    type: 'CREDIT' | 'DEBIT',
    description: string,
    relatedEntityId?: string,
    relatedEntityType?: string
  ): Promise<Wallet> {
    return this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({ where: { id: walletId } });
      if (!wallet) {
        throw new Error('Wallet not found');
      }

      if (type === 'DEBIT' && wallet.balance < amount) {
        throw new Error('Insufficient balance');
      }

      const newBalance = type === 'CREDIT' ? wallet.balance + amount : wallet.balance - amount;

      const updatedWallet = await tx.wallet.update({
        where: { id: walletId },
        data: { balance: newBalance },
      });

      await tx.transaction.create({
        data: {
          walletId,
          amount,
          type: type as any,
          description,
          relatedEntityId,
          relatedEntityType,
        },
      });

      return {
        id: updatedWallet.id,
        userId: updatedWallet.userId,
        balance: updatedWallet.balance,
        createdAt: updatedWallet.createdAt,
        updatedAt: updatedWallet.updatedAt,
      };
    });
  }
}
