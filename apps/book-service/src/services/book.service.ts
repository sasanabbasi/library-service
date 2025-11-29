import {
  BookService as DbBookService,
  BorrowService,
  PurchaseService,
  ActionService,
  UserService,
  WalletService as DbWalletService,
} from '@library-service/database-client';
import { Book, ActionType } from '@library-service/common';
import * as amqp from 'amqplib';
import { EventType } from '@library-service/common';
import { injectable, inject } from 'inversify';
import { TYPES } from '../startup/types';

@injectable()
export class BookService {
  private rabbitmqChannel: amqp.Channel | null = null;
  private readonly RABBITMQ_URL = process.env['RABBITMQ_URL'] || 'amqp://localhost:5672';
  private readonly RABBITMQ_EXCHANGE = process.env['RABBITMQ_EXCHANGE'] || 'library_events';
  private readonly BORROW_DURATION_DAYS = 7;
  private readonly MAX_BORROWS_PER_BOOK = 1;
  private readonly MAX_TOTAL_BORROWS = 3;
  private readonly MAX_PURCHASES_PER_BOOK = 2;
  private readonly MAX_TOTAL_PURCHASES = 10;
  private readonly LOW_STOCK_THRESHOLD = 1;

  constructor(
    @inject(TYPES.DbBookService) private readonly dbBookService: DbBookService,
    @inject(TYPES.BorrowService) private readonly borrowService: BorrowService,
    @inject(TYPES.PurchaseService) private readonly purchaseService: PurchaseService,
    @inject(TYPES.ActionService) private readonly actionService: ActionService,
    @inject(TYPES.UserService) private readonly userService: UserService,
    @inject(TYPES.WalletService) private readonly walletService: DbWalletService
  ) {
    this.initRabbitMQ();
  }

  private async initRabbitMQ(): Promise<void> {
    try {
      const connection = await amqp.connect(this.RABBITMQ_URL);
      this.rabbitmqChannel = await connection.createChannel();
      await this.rabbitmqChannel.assertExchange(this.RABBITMQ_EXCHANGE, 'topic', { durable: true });
    } catch (error) {
      console.error('Failed to connect to RabbitMQ:', error);
    }
  }

  private async publishEvent(eventType: EventType, payload: any): Promise<void> {
    if (!this.rabbitmqChannel && eventType === EventType.WALLET_TRANSACTION_REQUEST) {
      try {
        const { walletId, amount, type, description, relatedEntityId, relatedEntityType } = payload;
        let resolvedWalletId = walletId;

        if (walletId === 'library') {
          const libraryWallet = await this.walletService.getLibraryWallet();
          if (!libraryWallet) {
            throw new Error('Library wallet not found');
          }
          resolvedWalletId = libraryWallet.id;
        }

        await this.walletService.processTransaction(
          resolvedWalletId,
          amount,
          type,
          description,
          relatedEntityId,
          relatedEntityType
        );
        return;
      } catch (error) {
        console.error('Failed to process wallet transaction directly:', error);
        return;
      }
    }

    if (!this.rabbitmqChannel) {
      console.warn('RabbitMQ channel not available, skipping event publish');
      return;
    }

    try {
      const message = JSON.stringify({
        type: eventType,
        payload,
        timestamp: new Date(),
      });
      this.rabbitmqChannel.publish(this.RABBITMQ_EXCHANGE, eventType, Buffer.from(message));
    } catch (error) {
      console.error('Failed to publish event:', error);
    }
  }

  async getAllBooks(): Promise<Book[]> {
    return this.dbBookService.getAllBooks();
  }

  async getBookById(id: string): Promise<Book | null> {
    return this.dbBookService.getBookById(id);
  }

  async findBookWithAvailableCopies(minCopies: number = 1): Promise<Book | null> {
    const books = await this.dbBookService.getAllBooks();
    for (const book of books) {
      if (book.copies >= minCopies) {
        const bookWithDeps = await this.dbBookService.getBookByIdWithDependencies(book.id);
        if (bookWithDeps && bookWithDeps.availableCopies >= minCopies) {
          return bookWithDeps;
        }
      }
    }
    return null;
  }

  async searchBooks(query: string): Promise<Book[]> {
    return this.dbBookService.searchBooks(query);
  }

  async borrowBook(
    bookId: string,
    userEmail: string,
    quantity: number
  ): Promise<{ borrow: any; book: Book }> {
    const user = await this.userService.getUserByEmail(userEmail);
    if (!user) {
      throw new Error('User not found');
    }

    const userId = user.id;
    const book = await this.dbBookService.getBookByIdWithDependencies(bookId);
    const userWithDeps = await this.userService.getUserByIdWithDependencies(userId);

    if (!book) {
      throw new Error('Book not found');
    }

    if (!userWithDeps) {
      throw new Error('User not found');
    }

    const activeBorrowsForBook = book.countActiveBorrowsByUserId(userId);
    if (activeBorrowsForBook + quantity > this.MAX_BORROWS_PER_BOOK) {
      throw new Error('Cannot borrow more than 1 copy per book title');
    }

    if (userWithDeps.activeBorrows.length + quantity > this.MAX_TOTAL_BORROWS) {
      throw new Error('Cannot borrow more than 3 copies total');
    }

    if (book.availableCopies < quantity) {
      throw new Error('Insufficient stock');
    }

    const totalPrice = book.prices.borrow * quantity;

    await this.publishEvent(EventType.WALLET_TRANSACTION_REQUEST, {
      walletId: 'library',
      amount: totalPrice,
      type: 'CREDIT',
      description: `Book borrowed: ${book.title}`,
      relatedEntityId: bookId,
      relatedEntityType: 'BOOK',
    });

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + this.BORROW_DURATION_DAYS);
    const borrow = await this.borrowService.createBorrow(bookId, userId, quantity, dueDate);

    await this.actionService.createAction(
      bookId,
      userId,
      ActionType.BORROW,
      quantity,
      book.prices.borrow
    );

    if (book.availableCopies <= this.LOW_STOCK_THRESHOLD) {
      await this.publishEvent(EventType.LOW_STOCK_ALERT, {
        bookId: book.id,
        bookTitle: book.title,
        currentStock: book.availableCopies,
      });
    }

    await this.publishEvent(EventType.BOOK_BORROWED, {
      bookId,
      userId,
      quantity,
      price: totalPrice,
    });

    return { borrow, book };
  }

  async returnBook(borrowId: string, userEmail: string): Promise<{ book: Book }> {
    const user = await this.userService.getUserByEmail(userEmail);
    if (!user) {
      throw new Error('User not found');
    }

    const userId = user.id;
    const borrow = await this.borrowService.getBorrowById(borrowId);
    if (!borrow) {
      throw new Error('Borrow record not found');
    }

    if (borrow.userId !== userId) {
      throw new Error('Unauthorized: This borrow does not belong to you');
    }

    if (borrow.returnedAt) {
      throw new Error('Book already returned');
    }

    await this.borrowService.returnBorrow(borrowId);

    const book = await this.dbBookService.getBookById(borrow.bookId);
    if (!book) {
      throw new Error('Book not found');
    }

    await this.actionService.createAction(
      borrow.bookId,
      userId,
      ActionType.RETURN,
      borrow.quantity
    );

    await this.publishEvent(EventType.BOOK_RETURNED, {
      bookId: borrow.bookId,
      userId,
      quantity: borrow.quantity,
    });

    return { book };
  }

  async buyBook(
    bookId: string,
    userEmail: string,
    quantity: number
  ): Promise<{ purchase: any; book: Book }> {
    const user = await this.userService.getUserByEmail(userEmail);
    if (!user) {
      throw new Error('User not found');
    }

    const userId = user.id;
    const book = await this.dbBookService.getBookByIdWithDependencies(bookId);
    const userWithDeps = await this.userService.getUserByIdWithDependencies(userId);

    if (!userWithDeps) {
      throw new Error('User not found');
    }

    if (!book) {
      throw new Error('Book not found');
    }

    const existingPurchases = book.getPurchasesByUserId(userId);
    if (existingPurchases.length + quantity > this.MAX_PURCHASES_PER_BOOK) {
      throw new Error('Cannot buy more than 2 copies per book');
    }

    if (userWithDeps.totalPurchases + quantity > this.MAX_TOTAL_PURCHASES) {
      throw new Error('Cannot buy more than 10 copies total');
    }

    if (book.copies < quantity) {
      throw new Error('Insufficient stock');
    }

    const totalPrice = book.prices.sell * quantity;

    await this.publishEvent(EventType.WALLET_TRANSACTION_REQUEST, {
      walletId: 'library',
      amount: totalPrice,
      type: 'CREDIT',
      description: `Book sold: ${book.title}`,
      relatedEntityId: bookId,
      relatedEntityType: 'BOOK',
    });

    await this.dbBookService.decrementStock(bookId, quantity);

    const purchase = await this.purchaseService.createPurchase(
      bookId,
      userId,
      quantity,
      totalPrice
    );

    await this.actionService.createAction(
      bookId,
      userId,
      ActionType.BUY,
      quantity,
      book.prices.sell
    );

    const updatedBook = await this.dbBookService.getBookById(bookId);
    if (updatedBook && updatedBook.copies <= this.LOW_STOCK_THRESHOLD) {
      await this.publishEvent(EventType.LOW_STOCK_ALERT, {
        bookId: updatedBook.id,
        bookTitle: updatedBook.title,
        currentStock: updatedBook.copies,
      });
    }

    await this.publishEvent(EventType.BOOK_BOUGHT, {
      bookId,
      userId,
      quantity,
      price: totalPrice,
    });

    return { purchase, book: updatedBook || book };
  }

  async getActions(filters?: {
    bookId?: string;
    userId?: string;
    actionType?: ActionType;
  }): Promise<any[]> {
    return this.actionService.getAllActions(filters);
  }

  async getUserBorrows(userId: string): Promise<any[]> {
    return this.borrowService.getBorrowsByUserId(userId);
  }

  async getUserPurchases(userId: string): Promise<any[]> {
    return this.purchaseService.getPurchasesByUserId(userId);
  }
}
