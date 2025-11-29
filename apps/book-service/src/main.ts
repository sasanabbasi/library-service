import express from 'express';
import 'reflect-metadata';
import dotenv from 'dotenv';
import { BookController } from './controllers/book.controller';
import { ActionController } from './controllers/action.controller';
import { errorHandler } from '@library-service/middleware';
import { container } from './startup/container';
import { TYPES } from './startup/types';
import { RestockConsumer } from './consumers/restock.consumer';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = process.env['BOOK_SERVICE_PORT'] || 3001;

  app.use(express.json());

  // Initialize controllers using dependency injection
  const bookController = container.get<BookController>(BookController);
  const actionController = container.get<ActionController>(ActionController);

  app.use('/api/books', bookController.router);
  app.use('/api/actions', actionController.router);

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'book-service' });
  });

  app.use(errorHandler);

  // Start RabbitMQ consumer for restock requests
  const restockConsumer = container.get<RestockConsumer>(TYPES.RestockConsumer);
  await restockConsumer.start();

  app.listen(PORT, () => {
    console.log(`Book Service running on port ${PORT}`);
  });

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down gracefully...');
    await restockConsumer.stop();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    console.log('SIGINT received, shutting down gracefully...');
    await restockConsumer.stop();
    process.exit(0);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
