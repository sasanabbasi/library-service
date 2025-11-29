import { Book as PrismaBook } from '../.generated';
import { Book, BookAction, ActionType, Borrow, Purchase } from '@library-service/common';
import { BaseRepository } from './base.repository';

export class BookRepository extends BaseRepository<Book, PrismaBook> {
  constructor() {
    super('book');
  }

  async getByIdWithDependencies(id: string): Promise<Book | null> {
    const prismaBook = await this.prisma.book.findUnique({
      where: { id },
      include: {
        actions: true,
        borrows: true,
        purchases: true,
      },
    });

    if (!prismaBook) {
      return null;
    }

    const baseBook = this.mapToEntity(prismaBook);
    baseBook.actions = prismaBook.actions.map(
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
    baseBook.borrows = prismaBook.borrows.map(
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
    baseBook.purchases = prismaBook.purchases.map(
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
    return baseBook;
  }

  async getOriginalCopies(id: string): Promise<number | null> {
    const book = await this.prisma.book.findUnique({
      where: { id },
      select: { originalCopies: true },
    });
    return book?.originalCopies ?? null;
  }

  protected mapToEntity(book: PrismaBook): Book {
    return new Book(
      book.id,
      book.title,
      book.authors,
      { sell: book.sellPrice, stock: book.stockPrice, borrow: book.borrowPrice },
      book.year,
      book.pages,
      book.publisher,
      book.isbn,
      book.genres,
      book.copies,
      book.createdAt,
      book.updatedAt
    );
  }
}
