import 'reflect-metadata';
import * as cron from 'node-cron';
import dotenv from 'dotenv';
import { CronJobs } from './jobs/cron.jobs';

dotenv.config();

async function main() {
  console.log('Starting Library Cron Service...');
  const cronJobs = new CronJobs();
  
  // Run return reminders every day at 9 AM
  cron.schedule('0 9 * * *', async () => {
    console.log('Running return reminder job...');
    await cronJobs.sendReturnReminders();
  });

  console.log('Cron jobs scheduled');
  console.log('- Return reminders: Daily at 9 AM');
  console.log('- Note: Restock requests are now handled by book-service RabbitMQ consumer');
}

main().catch((error) => {
  console.error('Failed to start cron service:', error);
  process.exit(1);
});

