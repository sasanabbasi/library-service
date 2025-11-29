import { User as PrismaUser } from '../.generated';
import { User, BookAction, ActionType, Borrow, Purchase, Wallet } from '@library-service/common';
import { BaseRepository } from './base.repository';

export class UserRepository extends BaseRepository<User, PrismaUser> {
  constructor() {
    super('user');
  }

  async getByIdWithDependencies(id: string): Promise<User | null> {
    const prismaUser = await this.prisma.user.findUnique({
      where: { id },
      include: {
        wallet: true,
        actions: true,
        borrows: true,
        purchases: true,
      },
    });

    if (!prismaUser) {
      return null;
    }

    const baseUser = this.mapToEntity(prismaUser);
    
    if (prismaUser.wallet) {
      baseUser.wallet = {
        id: prismaUser.wallet.id,
        userId: prismaUser.wallet.userId,
        balance: prismaUser.wallet.balance,
        createdAt: prismaUser.wallet.createdAt,
        updatedAt: prismaUser.wallet.updatedAt,
      };
    }

    baseUser.actions = prismaUser.actions.map(
      (action) =>
        new BookAction(
          action.id,
          action.bookId,
          action.userId,
          action.actionType as ActionType,
          action.quantity,
          action.price ?? undefined,
          action.createdAt
        )
    );

    baseUser.borrows = prismaUser.borrows.map(
      (borrow) =>
        new Borrow(
          borrow.id,
          borrow.bookId,
          borrow.userId,
          borrow.quantity,
          borrow.borrowedAt,
          borrow.dueDate,
          borrow.reminderSent,
          borrow.returnedAt ?? undefined
        )
    );

    baseUser.purchases = prismaUser.purchases.map(
      (purchase) =>
        new Purchase(
          purchase.id,
          purchase.bookId,
          purchase.userId,
          purchase.quantity,
          purchase.price,
          purchase.purchasedAt
        )
    );

    return baseUser;
  }

  async findByEmail(email: string): Promise<User | null> {
    const result = await this.prisma.user.findUnique({ where: { email } });
    return result ? this.mapToEntity(result) : null;
  }

  protected mapToEntity(user: PrismaUser): User {
    return new User(
      user.id,
      user.email,
      user.firstName,
      user.lastName,
      user.createdAt,
      user.updatedAt
    );
  }
}

