import { BookService, BorrowService } from '@library-service/database-client';
import { EventType } from '@library-service/common';
import * as amqp from 'amqplib';

export class CronJobs {
  private bookService: BookService;
  private borrowService: BorrowService;
  private rabbitmqChannel: amqp.Channel | null = null;

  constructor() {
    this.bookService = new BookService();
    this.borrowService = new BorrowService();
    this.initRabbitMQ();
  }

  private async initRabbitMQ() {
    try {
      const connection = await amqp.connect(process.env['RABBITMQ_URL'] || 'amqp://localhost:5672');
      this.rabbitmqChannel = await connection.createChannel();
      const exchange = process.env['RABBITMQ_EXCHANGE'] || 'library_events';
      await this.rabbitmqChannel.assertExchange(exchange, 'topic', { durable: true });
    } catch (error) {
      console.error('Failed to connect to RabbitMQ:', error);
    }
  }

  private async publishEvent(eventType: EventType, payload: any) {
    if (!this.rabbitmqChannel) {
      console.warn('RabbitMQ channel not available, skipping event publish');
      return;
    }

    try {
      const exchange = process.env['RABBITMQ_EXCHANGE'] || 'library_events';
      const message = JSON.stringify({
        type: eventType,
        payload,
        timestamp: new Date(),
      });
      this.rabbitmqChannel.publish(exchange, eventType, Buffer.from(message));
    } catch (error) {
      console.error('Failed to publish event:', error);
    }
  }

  async sendReturnReminders() {
    try {
      const overdueBorrows = await this.borrowService.getOverdueBorrows(3);

      for (const borrow of overdueBorrows) {
        if (!borrow.reminderSent) {
          const book = await this.bookService.getBookById(borrow.bookId);
          if (book) {
            await this.publishEvent(EventType.RETURN_REMINDER, {
              borrowId: borrow.id,
              bookId: borrow.bookId,
              userId: borrow.userId,
              bookTitle: book.title,
              borrowedAt: borrow.borrowedAt,
            });

            await this.borrowService.markReminderSent(borrow.id);
          }
        }
      }

      console.log(`Sent ${overdueBorrows.length} return reminders`);
    } catch (error) {
      console.error('Error sending return reminders:', error);
    }
  }
}
