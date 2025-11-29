import { Container } from 'inversify';
import {
  WalletService as DbWalletService,
  TransactionService,
} from '@library-service/database-client';
import { WalletService } from '../services/wallet.service';
import { WalletController } from '../controllers/wallet.controller';
import { WalletTransactionConsumer } from '../consumers/wallet-transaction.consumer';
import { TYPES } from './types';

export const container = new Container();

// Bind database services
container.bind<DbWalletService>(TYPES.DbWalletService).to(DbWalletService);
container.bind<TransactionService>(TYPES.TransactionService).to(TransactionService);

// Bind application service
container.bind<WalletService>(TYPES.WalletService).to(WalletService);

// Bind controllers
container.bind<WalletController>(WalletController).to(WalletController);

// Bind consumers
container
  .bind<WalletTransactionConsumer>(TYPES.WalletTransactionConsumer)
  .to(WalletTransactionConsumer);
