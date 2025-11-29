import * as amqp from 'amqplib';
import { ChannelModel, Channel } from 'amqplib';
import { EventType, LibraryEvent, LowStockAlertEvent } from '@library-service/common';
import { BookService as DbBookService } from '@library-service/database-client';
import { injectable, inject } from 'inversify';
import { TYPES } from '../startup/types';

interface RestockRequest {
  bookId: string;
  originalQuantity: number;
  requestedAt: Date;
  timeoutId: NodeJS.Timeout;
}

@injectable()
export class RestockConsumer {
  private connection: ChannelModel | null = null;
  private channel: Channel | null = null;
  private restockRequests: Map<string, RestockRequest> = new Map();

  constructor(@inject(TYPES.DbBookService) private readonly dbBookService: DbBookService) {}

  async start() {
    try {
      const rabbitmqUrl = process.env['RABBITMQ_URL'] || 'amqp://localhost:5672';
      const exchange = process.env['RABBITMQ_EXCHANGE'] || 'library_events';

      this.connection = await amqp.connect(rabbitmqUrl);
      this.channel = await this.connection.createChannel();

      await this.channel.assertExchange(exchange, 'topic', { durable: true });

      // Create queue for low stock alerts
      const queue = await this.channel.assertQueue('restock_requests', {
        durable: true,
      });

      await this.channel.bindQueue(queue.queue, exchange, EventType.LOW_STOCK_ALERT);

      // Start consuming messages
      await this.channel.consume(
        queue.queue,
        async (msg) => {
          if (msg) {
            try {
              const event: LibraryEvent = JSON.parse(msg.content.toString());
              await this.handleLowStockAlert(event as LowStockAlertEvent);
              this.channel?.ack(msg);
            } catch (error) {
              console.error('Error processing restock request:', error);
              this.channel?.nack(msg, false, false);
            }
          }
        },
        { noAck: false }
      );

      console.log('Restock consumer started and listening for LOW_STOCK_ALERT events');
    } catch (error) {
      console.error('Failed to start restock consumer:', error);
      throw error;
    }
  }

  private async handleLowStockAlert(event: LowStockAlertEvent) {
    const { bookId } = event.payload;

    try {
      // Get original quantity from database service
      const originalQuantity = await this.dbBookService.getOriginalCopies(bookId);

      if (originalQuantity === null) {
        console.error(`Book ${bookId} not found for restock`);
        return;
      }

      // Check if there's already a pending restock request for this book
      if (this.restockRequests.has(bookId)) {
        console.log(`Restock request already pending for book ${bookId}`);
        return;
      }

      // Schedule restock to happen 1 hour from now
      const oneHour = 60 * 60 * 1000; // 1 hour in milliseconds
      const requestedAt = new Date();

      const timeoutId = setTimeout(async () => {
        await this.performRestock(bookId, originalQuantity);
        this.restockRequests.delete(bookId);
      }, oneHour);

      // Store the restock request
      this.restockRequests.set(bookId, {
        bookId,
        originalQuantity,
        requestedAt,
        timeoutId,
      });

      console.log(
        `Scheduled restock for book ${bookId} (${event.payload.bookTitle}) in 1 hour. Original quantity: ${originalQuantity}`
      );
    } catch (error) {
      console.error('Error handling low stock alert:', error);
      throw error;
    }
  }

  private async performRestock(bookId: string, originalQuantity: number) {
    try {
      // Get current book state
      const book = await this.dbBookService.getBookById(bookId);
      if (!book) {
        console.error(`Book ${bookId} not found for restock`);
        return;
      }

      const restockQuantity = originalQuantity - book.copies;
      if (restockQuantity > 0) {
        await this.dbBookService.incrementStock(bookId, restockQuantity);
        console.log(`Restocked book ${bookId} from ${book.copies} to ${originalQuantity} copies`);

        // Publish restock event
        await this.publishRestockEvent(bookId, originalQuantity);
      } else {
        console.log(
          `Book ${bookId} already has ${book.copies} copies (target: ${originalQuantity}), no restock needed`
        );
      }
    } catch (error) {
      console.error(`Error performing restock for book ${bookId}:`, error);
      throw error;
    }
  }

  private async publishRestockEvent(bookId: string, originalQuantity: number) {
    if (!this.channel) {
      console.warn('RabbitMQ channel not available, skipping restock event publish');
      return;
    }

    try {
      const exchange = process.env['RABBITMQ_EXCHANGE'] || 'library_events';
      const message = JSON.stringify({
        type: EventType.BOOK_RESTOCKED,
        payload: {
          bookId,
          originalQuantity,
        },
        timestamp: new Date(),
      });

      this.channel.publish(exchange, EventType.BOOK_RESTOCKED, Buffer.from(message));
    } catch (error) {
      console.error('Failed to publish restock event:', error);
    }
  }

  async stop() {
    // Clear all pending restock timeouts
    for (const [bookId, request] of this.restockRequests.entries()) {
      clearTimeout(request.timeoutId);
      console.log(`Cancelled pending restock for book ${bookId}`);
    }
    this.restockRequests.clear();

    if (this.channel) {
      await this.channel.close();
    }
    if (this.connection) {
      await this.connection.close();
    }

    console.log('Restock consumer stopped');
  }

  // Method to manually trigger restock (for testing or admin use)
  async triggerRestock(bookId: string) {
    const request = this.restockRequests.get(bookId);
    if (request) {
      clearTimeout(request.timeoutId);
      this.restockRequests.delete(bookId);
      await this.performRestock(bookId, request.originalQuantity);
    } else {
      // If no pending request, get original quantity from database service
      const originalQuantity = await this.dbBookService.getOriginalCopies(bookId);
      if (originalQuantity !== null) {
        await this.performRestock(bookId, originalQuantity);
      }
    }
  }
}
