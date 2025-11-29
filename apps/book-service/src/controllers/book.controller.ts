import { Router, Request, Response } from 'express';
import { BookService } from '../services/book.service';
import { adminMiddleware, userMiddleware, validateDto } from '@library-service/middleware';
import { BorrowBookDto } from './dto/borrow-book.dto';
import { ReturnBookDto } from './dto/return-book.dto';
import { BuyBookDto } from './dto/buy-book.dto';
import { injectable, inject } from 'inversify';
import { TYPES } from '../startup/types';

@injectable()
export class BookController {
  public router: Router;

  constructor(@inject(TYPES.BookService) private readonly bookService: BookService) {
    this.router = Router();
    this.setupRoutes();
  }

  private setupRoutes() {
    // Admin routes (must come before /:id to avoid route conflicts)
    this.router.get('/search', adminMiddleware, this.searchBooks.bind(this));

    // User routes
    this.router.get('/:id', userMiddleware, this.getBookById.bind(this));
    this.router.get('/', userMiddleware, this.getAllBooks.bind(this));

    // User routes
    this.router.post(
      '/borrow',
      userMiddleware,
      validateDto(BorrowBookDto),
      this.borrowBook.bind(this)
    );
    this.router.post(
      '/return',
      userMiddleware,
      validateDto(ReturnBookDto),
      this.returnBook.bind(this)
    );
    this.router.post('/buy', userMiddleware, validateDto(BuyBookDto), this.buyBook.bind(this));
  }

  async getAllBooks(req: Request, res: Response) {
    try {
      const books = await this.bookService.getAllBooks();
      res.json(books);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getBookById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const book = await this.bookService.getBookById(id);
      if (!book) {
        res.status(404).json({ error: 'Book not found' });
        return;
      }
      res.json(book);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async searchBooks(req: Request, res: Response): Promise<void> {
    try {
      const { query, title, author, genre } = req.query;
      let searchQuery = query as string;

      if (!searchQuery) {
        if (title) searchQuery = title as string;
        else if (author) searchQuery = author as string;
        else if (genre) searchQuery = genre as string;
        else {
          res.status(400).json({ error: 'Search query is required' });
          return;
        }
      }

      const books = await this.bookService.searchBooks(searchQuery);
      res.json(books);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async borrowBook(req: Request, res: Response) {
    try {
      const userEmail = req.headers['x-user-email'] as string;
      const { bookId, quantity } = req.body;

      const result = await this.bookService.borrowBook(bookId, userEmail, quantity);
      res.status(201).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async returnBook(req: Request, res: Response) {
    try {
      const userEmail = req.headers['x-user-email'] as string;
      const { borrowId } = req.body;

      const result = await this.bookService.returnBook(borrowId, userEmail);
      res.json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  async buyBook(req: Request, res: Response) {
    try {
      const userEmail = req.headers['x-user-email'] as string;
      const { bookId, quantity } = req.body;

      const result = await this.bookService.buyBook(bookId, userEmail, quantity);
      res.status(201).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
}
