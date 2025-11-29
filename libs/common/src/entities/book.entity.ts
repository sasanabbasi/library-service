import { Borrow } from './borrow.entity';
import { BookAction } from './action.entity';
import { Purchase } from './purchase.entity';

export class Book {
  constructor(
    public id: string,
    public title: string,
    public authors: string[],
    public prices: { sell: number; stock: number; borrow: number },
    public year: number,
    public pages: number,
    public publisher: string,
    public isbn: string,
    public genres: string[],
    public copies: number,
    public createdAt: Date,
    public updatedAt: Date,
    public actions?: BookAction[],
    public borrows?: Borrow[],
    public purchases?: Purchase[]
  ) {}

  get totalCopies(): number {
    return this.copies;
  }

  get availableCopies(): number {
    return (
      this.copies -
      (this.borrows
        ?.filter((borrow) => !borrow.returnedAt)
        .reduce((acc, borrow) => acc + borrow.quantity, 0) ?? 0)
    );
  }

  get totalBorrowedCopies(): number {
    return (
      this.borrows
        ?.filter((borrow) => !borrow.returnedAt)
        .reduce((acc, borrow) => acc + borrow.quantity, 0) ?? 0
    );
  }

  get totalPurchasedCopies(): number {
    return this.purchases?.reduce((acc, purchase) => acc + purchase.quantity, 0) ?? 0;
  }

  getActiveBorrows(): Borrow[] {
    return this.borrows?.filter((borrow) => !borrow.returnedAt) ?? [];
  }

  getActiveBorrowers(): string[] {
    return this.getActiveBorrows().map((borrow) => borrow.userId);
  }

  getUserAlreadyBorrowing(userId: string): boolean {
    return this.getActiveBorrowers().includes(userId);
  }

  countActiveBorrowsByUserId(userId: string): number {
    return this.getActiveBorrows().filter((borrow) => borrow.userId === userId).length;
  }

  decrementStock(quantity: number): void {
    this.copies -= quantity;
  }

  getPurchasesByUserId(userId: string): Purchase[] {
    return this.purchases?.filter((purchase) => purchase.userId === userId) ?? [];
  }
}
