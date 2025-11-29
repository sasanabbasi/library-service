import 'reflect-metadata';
import dotenv from 'dotenv';
import { NotificationConsumer } from './consumers/notification.consumer';

dotenv.config();

async function main() {
  console.log('Starting Notification Service...');
  const consumer = new NotificationConsumer();
  await consumer.start();
  console.log('Notification Service started and listening for events');
}

main().catch((error) => {
  console.error('Failed to start notification service:', error);
  process.exit(1);
});

