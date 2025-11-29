import { BookAction } from './action.entity';
import { Borrow } from './borrow.entity';
import { Purchase } from './purchase.entity';
import { Wallet } from './wallet.entity';

export class User {
  constructor(
    public id: string,
    public email: string,
    public firstName: string,
    public lastName: string,
    public createdAt: Date,
    public updatedAt: Date,
    public wallet?: Wallet,
    public actions?: BookAction[],
    public borrows?: Borrow[],
    public purchases?: Purchase[]
  ) {}

  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }

  get activeBorrows(): Borrow[] {
    return this.borrows?.filter((borrow) => !borrow.returnedAt) ?? [];
  }

  get totalPurchases(): number {
    return this.purchases?.reduce((acc, purchase) => acc + purchase.quantity, 0) ?? 0;
  }
}
