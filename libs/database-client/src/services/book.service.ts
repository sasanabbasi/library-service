import { BookRepository } from '../repositories/book.repository';
import { Book } from '@library-service/common';

export class BookService {
  private bookRepository: BookRepository;

  constructor() {
    this.bookRepository = new BookRepository();
  }

  async getBookById(id: string): Promise<Book | null> {
    return this.bookRepository.findById(id);
  }

  async getBookByIdWithDependencies(id: string): Promise<Book | null> {
    return this.bookRepository.getByIdWithDependencies(id);
  }

  async getBookByIsbn(isbn: string): Promise<Book | null> {
    const books = await this.bookRepository.findMany({ isbn });
    return books[0] || null;
  }

  async getAllBooks(): Promise<Book[]> {
    return this.bookRepository.findMany(undefined, { createdAt: 'desc' });
  }

  async searchBooks(query: string): Promise<Book[]> {
    return this.bookRepository.findMany(
      {
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { authors: { has: query } },
          { genres: { has: query } },
        ],
      },
      { createdAt: 'desc' }
    );
  }

  async updateStock(id: string, copies: number): Promise<Book> {
    return this.bookRepository.update(id, { copies });
  }

  async update(id: string, book: Book): Promise<Book> {
    return this.bookRepository.update(id, book);
  }

  async decrementStock(id: string, quantity: number): Promise<Book> {
    const book = await this.bookRepository.findById(id);
    if (!book) {
      throw new Error('Book not found');
    }
    return this.bookRepository.update(id, {
      copies: {
        decrement: quantity,
      },
    });
  }

  async incrementStock(id: string, quantity: number): Promise<Book> {
    const book = await this.bookRepository.findById(id);
    if (!book) {
      throw new Error('Book not found');
    }
    return this.bookRepository.update(id, {
      copies: {
        increment: quantity,
      },
    });
  }

  async getLowStockBooks(threshold: number = 1): Promise<Book[]> {
    return this.bookRepository.findMany({
      copies: {
        lte: threshold,
      },
    });
  }

  async getOriginalCopies(bookId: string): Promise<number | null> {
    return this.bookRepository.getOriginalCopies(bookId);
  }
}
