import { Router, Request, Response } from 'express';
import { WalletService } from '../services/wallet.service';
import { adminMiddleware } from '@library-service/middleware';
import { injectable, inject } from 'inversify';
import { TYPES } from '../startup/types';

@injectable()
export class WalletController {
  public router: Router;

  constructor(@inject(TYPES.WalletService) private readonly walletService: WalletService) {
    this.router = Router();
    this.setupRoutes();
  }

  private setupRoutes() {
    // Admin only routes (specific routes before parameterized routes)
    this.router.get('/library', adminMiddleware, this.getLibraryWallet.bind(this));
    this.router.get('/transactions/all', adminMiddleware, this.getAllTransactions.bind(this));
    this.router.get('/:walletId/transactions', adminMiddleware, this.getTransactions.bind(this));
    this.router.get('/:userId', adminMiddleware, this.getWallet.bind(this));
  }

  async getWallet(req: Request, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const wallet = await this.walletService.getWalletByUserId(userId);
      if (!wallet) {
        res.status(404).json({ error: 'Wallet not found' });
        return;
      }
      res.json(wallet);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getLibraryWallet(req: Request, res: Response): Promise<void> {
    try {
      const wallet = await this.walletService.getLibraryWallet();
      if (!wallet) {
        res.status(404).json({ error: 'Library wallet not found' });
        return;
      }
      res.json(wallet);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getTransactions(req: Request, res: Response): Promise<void> {
    try {
      const { walletId } = req.params;
      const transactions = await this.walletService.getTransactionsByWalletId(walletId);
      res.json(transactions);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getAllTransactions(req: Request, res: Response): Promise<void> {
    try {
      const transactions = await this.walletService.getAllTransactions();
      res.json(transactions);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}
