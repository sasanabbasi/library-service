import 'reflect-metadata';
import dotenv from 'dotenv';
import { resolve } from 'path';

// Load test environment variables
dotenv.config({ path: resolve(__dirname, '../../.env.test') });
dotenv.config(); // Also load .env if it exists

// Mock environment variables for tests (fallback values)
process.env['RABBITMQ_URL'] = process.env['RABBITMQ_URL'] || 'amqp://localhost:5672';
process.env['RABBITMQ_EXCHANGE'] = process.env['RABBITMQ_EXCHANGE'] || 'library_events';
process.env['DATABASE_URL'] = process.env['DATABASE_URL'] || 'postgresql://postgres:postgres@localhost:5432/library_db_test?schema=public';
process.env['ADMIN_EMAIL'] = process.env['ADMIN_EMAIL'] || 'admin@dummy-library.com';

// Increase timeout for database operations
jest.setTimeout(30000);

