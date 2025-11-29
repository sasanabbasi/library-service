import * as amqp from 'amqplib';
import { ChannelModel, Channel } from 'amqplib';
import { EventType, LibraryEvent, WalletTransactionRequestEvent } from '@library-service/common';
import { WalletService as DbWalletService } from '@library-service/database-client';
import { injectable, inject } from 'inversify';
import { TYPES } from '../startup/types';

@injectable()
export class WalletTransactionConsumer {
  private connection: ChannelModel | null = null;
  private channel: Channel | null = null;
  private readonly MAX_RETRIES = 5;
  private readonly RETRY_DELAY = 5000;

  constructor(@inject(TYPES.DbWalletService) private readonly dbWalletService: DbWalletService) {}

  private async connectWithRetry(
    rabbitmqUrl: string,
    retries: number = this.MAX_RETRIES
  ): Promise<void> {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        this.connection = await amqp.connect(rabbitmqUrl);
        this.channel = await this.connection.createChannel();
        return;
      } catch (error) {
        if (attempt === retries) {
          throw new Error(`Failed to connect to RabbitMQ after ${retries} attempts: ${error}`);
        }
        console.warn(
          `RabbitMQ connection attempt ${attempt} failed, retrying in ${this.RETRY_DELAY}ms...`
        );
        await new Promise((resolve) => setTimeout(resolve, this.RETRY_DELAY));
      }
    }
  }

  async start() {
    try {
      const rabbitmqUrl = process.env['RABBITMQ_URL'] || 'amqp://localhost:5672';
      const exchange = process.env['RABBITMQ_EXCHANGE'] || 'library_events';

      if (
        !rabbitmqUrl ||
        (rabbitmqUrl.includes('localhost') && !rabbitmqUrl.includes('rabbitmq'))
      ) {
        console.warn(
          `Warning: RABBITMQ_URL is set to ${rabbitmqUrl}. In Docker, use 'rabbitmq' as hostname.`
        );
      }

      await this.connectWithRetry(rabbitmqUrl);

      if (!this.channel) {
        throw new Error('Channel creation failed');
      }

      await this.channel.assertExchange(exchange, 'topic', { durable: true });

      // Create queue for wallet transaction requests
      const queue = await this.channel.assertQueue('wallet_transaction_requests', {
        durable: true,
      });

      await this.channel.bindQueue(queue.queue, exchange, EventType.WALLET_TRANSACTION_REQUEST);

      // Start consuming messages
      await this.channel.consume(
        queue.queue,
        async (msg) => {
          if (msg) {
            try {
              const event: LibraryEvent = JSON.parse(msg.content.toString());
              await this.handleWalletTransactionRequest(event as WalletTransactionRequestEvent);
              this.channel?.ack(msg);
            } catch (error) {
              console.error('Error processing wallet transaction request:', error);
              this.channel?.nack(msg, false, false);
            }
          }
        },
        { noAck: false }
      );

      console.log(
        'Wallet transaction consumer started and listening for WALLET_TRANSACTION_REQUEST events'
      );
    } catch (error) {
      console.error('Failed to start wallet transaction consumer:', error);
      throw error;
    }
  }

  private async handleWalletTransactionRequest(event: WalletTransactionRequestEvent) {
    const { walletId, amount, type, description, relatedEntityId, relatedEntityType } =
      event.payload;

    try {
      // Resolve library wallet if walletId is 'library'
      let resolvedWalletId = walletId;
      if (walletId === 'library') {
        const libraryWallet = await this.dbWalletService.getLibraryWallet();
        if (!libraryWallet) {
          throw new Error('Library wallet not found');
        }
        resolvedWalletId = libraryWallet.id;
      }

      // Process the transaction
      const updatedWallet = await this.dbWalletService.processTransaction(
        resolvedWalletId,
        amount,
        type,
        description,
        relatedEntityId,
        relatedEntityType
      );

      console.log(
        `Processed wallet transaction: ${type} ${amount} for wallet ${resolvedWalletId}. New balance: ${updatedWallet.balance}`
      );

      // Check wallet threshold after transaction (only for library wallet)
      if (walletId === 'library' && updatedWallet.balance > 2000) {
        await this.publishWalletThresholdAlert(updatedWallet.id, updatedWallet.balance);
      }
    } catch (error) {
      console.error('Error handling wallet transaction request:', error);
      throw error;
    }
  }

  private async publishWalletThresholdAlert(walletId: string, balance: number) {
    if (!this.channel) {
      console.warn('RabbitMQ channel not available, skipping wallet threshold alert');
      return;
    }

    try {
      const exchange = process.env['RABBITMQ_EXCHANGE'] || 'library_events';
      const message = JSON.stringify({
        type: EventType.WALLET_THRESHOLD_ALERT,
        payload: {
          walletId,
          balance,
          threshold: 2000,
        },
        timestamp: new Date(),
      });

      this.channel.publish(exchange, EventType.WALLET_THRESHOLD_ALERT, Buffer.from(message));
    } catch (error) {
      console.error('Failed to publish wallet threshold alert:', error);
    }
  }

  async stop() {
    if (this.channel) {
      await this.channel.close();
    }
    if (this.connection) {
      await this.connection.close();
    }

    console.log('Wallet transaction consumer stopped');
  }
}
