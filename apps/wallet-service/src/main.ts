import express from 'express';
import 'reflect-metadata';
import dotenv from 'dotenv';
import { WalletController } from './controllers/wallet.controller';
import { errorHandler } from '@library-service/middleware';
import { container } from './startup/container';
import { TYPES } from './startup/types';
import { WalletTransactionConsumer } from './consumers/wallet-transaction.consumer';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = process.env['WALLET_SERVICE_PORT'] || 3002;

  app.use(express.json());

  // Initialize controller using dependency injection
  const walletController = container.get<WalletController>(WalletController);

  app.use('/api/wallet', walletController.router);

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'wallet-service' });
  });

  app.use(errorHandler);

  // Start RabbitMQ consumer for wallet transaction requests
  const walletTransactionConsumer = container.get<WalletTransactionConsumer>(
    TYPES.WalletTransactionConsumer
  );
  await walletTransactionConsumer.start();

  app.listen(PORT, () => {
    console.log(`Wallet Service running on port ${PORT}`);
  });

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down gracefully...');
    await walletTransactionConsumer.stop();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    console.log('SIGINT received, shutting down gracefully...');
    await walletTransactionConsumer.stop();
    process.exit(0);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
