import { Router, Request, Response } from 'express';
import { BookService } from '../services/book.service';
import { ActionType } from '@library-service/common';
import { adminMiddleware } from '@library-service/middleware';
import { injectable, inject } from 'inversify';
import { TYPES } from '../startup/types';

@injectable()
export class ActionController {
  public router: Router;

  constructor(@inject(TYPES.BookService) private readonly bookService: BookService) {
    this.router = Router();
    this.setupRoutes();
  }

  private setupRoutes() {
    // Admin only routes
    this.router.get('/', adminMiddleware, this.getAllActions.bind(this));
    this.router.get('/user/:userId', adminMiddleware, this.getUserActions.bind(this));
    this.router.get('/book/:bookId', adminMiddleware, this.getBookActions.bind(this));
    this.router.get('/user/:userId/borrows', adminMiddleware, this.getUserBorrows.bind(this));
    this.router.get('/user/:userId/purchases', adminMiddleware, this.getUserPurchases.bind(this));
  }

  async getAllActions(req: Request, res: Response) {
    try {
      const { bookId, userId, actionType } = req.query;
      const filters: any = {};

      if (bookId) filters.bookId = bookId as string;
      if (userId) filters.userId = userId as string;
      if (actionType) filters.actionType = actionType as ActionType;

      const actions = await this.bookService.getActions(filters);
      res.json(actions);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getUserActions(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const actions = await this.bookService.getActions({ userId });
      res.json(actions);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getBookActions(req: Request, res: Response) {
    try {
      const { bookId } = req.params;
      const actions = await this.bookService.getActions({ bookId });
      res.json(actions);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getUserBorrows(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const borrows = await this.bookService.getUserBorrows(userId);
      res.json(borrows);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getUserPurchases(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const purchases = await this.bookService.getUserPurchases(userId);
      res.json(purchases);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}
