import * as amqp from 'amqplib';
import { EventType, LibraryEvent } from '@library-service/common';
import { EmailServiceImpl } from '../services/email.service';
import { container } from '../startup/container';
import { TYPES } from '../startup/types';
import { EmailService } from '@library-service/common';

export class NotificationConsumer {
  private connection: amqp.Connection | null = null;
  private channel: amqp.Channel | null = null;
  private emailService: EmailService;

  constructor() {
    this.emailService = container.get<EmailService>(TYPES.EmailService);
  }

  async start() {
    try {
      const rabbitmqUrl = process.env['RABBITMQ_URL'] || 'amqp://localhost:5672';
      const exchange = process.env['RABBITMQ_EXCHANGE'] || 'library_events';

      const connection = (await amqp.connect(rabbitmqUrl)) as unknown as amqp.Connection;
      this.connection = connection;
      const channel = await (connection as any).createChannel();
      this.channel = channel;

      await channel.assertExchange(exchange, 'topic', { durable: true });

      // Create queues for different event types
      const queues = [
        EventType.LOW_STOCK_ALERT,
        EventType.RETURN_REMINDER,
        EventType.WALLET_THRESHOLD_ALERT,
      ];

      for (const queueName of queues) {
        const queue = await channel.assertQueue(queueName, { durable: true });
        await channel.bindQueue(queue.queue, exchange, queueName);

        await channel.consume(
          queue.queue,
          async (msg) => {
            if (msg) {
              try {
                const event: LibraryEvent = JSON.parse(msg.content.toString());
                await this.handleEvent(event);
                channel.ack(msg);
              } catch (error) {
                console.error('Error processing message:', error);
                channel.nack(msg, false, false);
              }
            }
          },
          { noAck: false }
        );
      }

      console.log('Notification consumer started and listening for events');
    } catch (error) {
      console.error('Failed to start notification consumer:', error);
      throw error;
    }
  }

  private async handleEvent(event: LibraryEvent) {
    switch (event.type) {
      case EventType.LOW_STOCK_ALERT:
        await this.handleLowStockAlert(event.payload);
        break;
      case EventType.RETURN_REMINDER:
        await this.handleReturnReminder(event.payload);
        break;
      case EventType.WALLET_THRESHOLD_ALERT:
        await this.handleWalletThresholdAlert(event.payload);
        break;
      default:
        console.log('Unknown event type:', event.type);
    }
  }

  private async handleLowStockAlert(payload: any) {
    const { bookId, bookTitle, currentStock } = payload;
    const subject = `Low Stock Alert: ${bookTitle}`;
    const body = `Book "${bookTitle}" (ID: ${bookId}) is running low on stock. Current stock: ${currentStock} copies.\n\nPlease restock as soon as possible.`;

    await this.emailService.sendEmail('supply@library.com', subject, body);
  }

  private async handleReturnReminder(payload: any) {
    const { userId, bookTitle, borrowedAt } = payload;
    const subject = `Return Reminder: ${bookTitle}`;
    const body = `Dear User,\n\nThis is a reminder that you borrowed "${bookTitle}" on ${new Date(
      borrowedAt
    ).toLocaleDateString()}.\n\nPlease return the book as soon as possible.\n\nThank you!`;

    await this.emailService.sendEmail(userId, subject, body);
  }

  private async handleWalletThresholdAlert(payload: any) {
    const { walletId, balance, threshold } = payload;
    const subject = 'Wallet Threshold Alert';
    const body = `The library wallet (ID: ${walletId}) has exceeded the threshold of $${threshold}.\n\nCurrent balance: $${balance.toFixed(
      2
    )}`;

    await this.emailService.sendEmail('management@dummy-library.com', subject, body);
  }

  async stop() {
    try {
      if (this.channel) {
        await this.channel.close();
        this.channel = null;
      }
      if (this.connection) {
        await (this.connection as any).close();
        this.connection = null;
      }
    } catch (error) {
      console.error('Error closing RabbitMQ connection:', error);
    }
  }
}
