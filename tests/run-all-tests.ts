/**
 * Comprehensive Test Runner
 *
 * This script runs all test scenarios to verify the library service works correctly.
 * Run with: tsx tests/run-all-tests.ts
 */

import 'reflect-metadata';
import dotenv from 'dotenv';
import { BookService } from '../apps/book-service/src/services/book.service';
import { WalletService } from '../apps/wallet-service/src/services/wallet.service';
import { container as bookContainer } from '../apps/book-service/src/startup/container';
import { container as walletContainer } from '../apps/wallet-service/src/startup/container';
import { TYPES as BookTypes } from '../apps/book-service/src/startup/types';
import { TYPES as WalletTypes } from '../apps/wallet-service/src/startup/types';

dotenv.config();

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
  details?: any;
}

const results: TestResult[] = [];
let testsPassed = 0;
let testsFailed = 0;

function log(message: string) {
  console.log(`[TEST] ${message}`);
}

function addResult(result: TestResult) {
  results.push(result);
  if (result.passed) {
    testsPassed++;
    log(`✅ PASS: ${result.name}`);
  } else {
    testsFailed++;
    log(`❌ FAIL: ${result.name} - ${result.error}`);
    if (result.details) {
      log(`   Details: ${JSON.stringify(result.details, null, 2)}`);
    }
  }
}

async function runTest(name: string, testFn: () => Promise<void>) {
  try {
    await testFn();
    addResult({ name, passed: true });
  } catch (error: any) {
    addResult({
      name,
      passed: false,
      error: error.message,
      details: error.stack,
    });
  }
}

async function main() {
  log('Starting comprehensive test suite...\n');

  const bookService = bookContainer.get<BookService>(BookTypes.BookService);
  const walletService = walletContainer.get<WalletService>(WalletTypes.WalletService);

  // Test 1: Library wallet initial balance
  await runTest('Library wallet has $100.00 initial balance', async () => {
    const wallet = await walletService.getLibraryWallet();
    if (!wallet) throw new Error('Library wallet not found');
    if (wallet.balance !== 100.0) {
      throw new Error(`Expected balance to be 100.0, got ${wallet.balance}`);
    }
  });

  // Test 2: Admin can search books
  await runTest('Admin can search books by title', async () => {
    const books = await bookService.getAllBooks();
    if (books.length === 0) {
      throw new Error('No books found in database');
    }
    const searchTerm = books[0].title.substring(0, 5);
    const results = await bookService.searchBooks(searchTerm);
    if (!Array.isArray(results)) {
      throw new Error('Search results should be an array');
    }
    if (results.length === 0) {
      throw new Error(`No books found matching "${searchTerm}"`);
    }
  });

  await runTest('Admin can get all actions', async () => {
    const actions = await bookService.getActions();
    if (!Array.isArray(actions)) {
      throw new Error('Actions should be an array');
    }
  });

  // Test 3: User can borrow books
  await runTest('User can borrow a book', async () => {
    const books = await bookService.getAllBooks();
    if (books.length === 0) throw new Error('No books available');

    const book = books.find((b) => b.copies >= 1);
    if (!book) throw new Error('No books with available copies');

    const userEmail = 'john.doe@example.com';
    const result = await bookService.borrowBook(book.id, userEmail, 1);
    if (!result.borrow || !result.book) {
      throw new Error('Borrow operation failed');
    }
  });

  await runTest('User cannot borrow more than 1 copy of the same book', async () => {
    const books = await bookService.getAllBooks();
    if (books.length === 0) throw new Error('No books available');

    const book = books.find((b) => b.copies >= 1);
    if (!book) throw new Error('No books with available copies');

    const userEmail = 'jane.smith@example.com';

    // First borrow should succeed
    await bookService.borrowBook(book.id, userEmail, 1);

    // Second borrow should fail
    try {
      await bookService.borrowBook(book.id, userEmail, 1);
      throw new Error('Should have thrown error for borrowing same book twice');
    } catch (error: any) {
      if (!error.message.includes('Cannot borrow more than 1 copy per book title')) {
        throw error;
      }
    }
  });

  // Test 4: User can return books
  await runTest('User can return a borrowed book', async () => {
    const books = await bookService.getAllBooks();
    if (books.length === 0) throw new Error('No books available');

    const book = books.find((b) => b.copies >= 1);
    if (!book) throw new Error('No books with available copies');

    const userEmail = 'emily.brown@example.com';

    // Borrow first
    const borrowResult = await bookService.borrowBook(book.id, userEmail, 1);
    const borrowId = borrowResult.borrow.id;

    // Return
    const returnResult = await bookService.returnBook(borrowId, userEmail);
    if (!returnResult.book) {
      throw new Error('Return operation failed');
    }
  });

  // Test 5: User cannot return book borrowed by someone else
  await runTest('User cannot return book borrowed by another user', async () => {
    const books = await bookService.getAllBooks();
    if (books.length === 0) throw new Error('No books available');

    const book = books.find((b) => b.copies >= 1);
    if (!book) throw new Error('No books with available copies');

    const user1Email = 'david.wilson@example.com';
    const user2Email = 'sarah.davis@example.com';

    // User 1 borrows
    const borrowResult = await bookService.borrowBook(book.id, user1Email, 1);
    const borrowId = borrowResult.borrow.id;

    // User 2 tries to return
    try {
      await bookService.returnBook(borrowId, user2Email);
      throw new Error('Should have thrown error for unauthorized return');
    } catch (error: any) {
      if (!error.message.includes('Unauthorized')) {
        throw error;
      }
    }
  });

  // Test 6: Wallet balance updates after borrow
  await runTest('Library wallet balance increases after borrow', async () => {
    const books = await bookService.getAllBooks();
    if (books.length === 0) throw new Error('No books available');

    const book = books.find((b) => b.copies >= 1 && b.prices.borrow > 0);
    if (!book) throw new Error('No books with borrow price');

    const initialWallet = await walletService.getLibraryWallet();
    if (!initialWallet) throw new Error('Library wallet not found');
    const initialBalance = initialWallet.balance;

    const userEmail = 'michael.johnson@example.com';
    await bookService.borrowBook(book.id, userEmail, 1);

    const updatedWallet = await walletService.getLibraryWallet();
    if (!updatedWallet) throw new Error('Library wallet not found');

    const expectedBalance = initialBalance + book.prices.borrow;
    if (Math.abs(updatedWallet.balance - expectedBalance) > 0.01) {
      throw new Error(`Expected balance ${expectedBalance}, got ${updatedWallet.balance}`);
    }
  });

  // Test 7: User can buy books (BONUS)
  await runTest('User can buy a book', async () => {
    const books = await bookService.getAllBooks();
    if (books.length === 0) throw new Error('No books available');

    const book = books.find((b) => b.copies >= 1);
    if (!book) throw new Error('No books with available copies');

    const userEmail = 'lisa.moore@example.com';
    const result = await bookService.buyBook(book.id, userEmail, 1);
    if (!result.purchase || !result.book) {
      throw new Error('Purchase operation failed');
    }
  });

  await runTest('User cannot buy more than 2 copies of the same book', async () => {
    const books = await bookService.getAllBooks();
    if (books.length === 0) throw new Error('No books available');

    const book = books.find((b) => b.copies >= 2);
    if (!book) throw new Error('No books with at least 2 copies');

    const userEmail = 'james.taylor@example.com';

    // First purchase
    await bookService.buyBook(book.id, userEmail, 1);

    // Second purchase
    await bookService.buyBook(book.id, userEmail, 1);

    // Third purchase should fail
    try {
      await bookService.buyBook(book.id, userEmail, 1);
      throw new Error('Should have thrown error for buying third copy');
    } catch (error: any) {
      if (!error.message.includes('Cannot buy more than 2 copies per book')) {
        throw error;
      }
    }
  });

  // Test 8: Get user borrowed books (BONUS)
  await runTest('Admin can get user borrowed books', async () => {
    const books = await bookService.getAllBooks();
    if (books.length === 0) throw new Error('No books available');

    const book = books.find((b) => b.copies >= 1);
    if (!book) throw new Error('No books with available copies');

    const userEmail = 'mary.anderson@example.com';

    // Borrow a book
    const borrowResult = await bookService.borrowBook(book.id, userEmail, 1);

    // Get user borrows - need to get userId first
    const { UserService } = await import('@library-service/database-client');
    const userService = new UserService();
    const user = await userService.getUserByEmail(userEmail);
    if (!user) throw new Error('User not found');

    const borrows = await bookService.getUserBorrows(user.id);
    if (!Array.isArray(borrows)) {
      throw new Error('Borrows should be an array');
    }
    if (borrows.length === 0) {
      throw new Error('User should have at least one borrow');
    }
  });

  // Test 9: Filter actions
  await runTest('Admin can filter actions by bookId', async () => {
    const books = await bookService.getAllBooks();
    if (books.length === 0) throw new Error('No books available');

    const bookId = books[0].id;
    const actions = await bookService.getActions({ bookId });

    if (!Array.isArray(actions)) {
      throw new Error('Actions should be an array');
    }

    // All actions should be for this book
    actions.forEach((action) => {
      if (action.bookId !== bookId) {
        throw new Error(`Action has wrong bookId: ${action.bookId}`);
      }
    });
  });

  // Test 10: Wallet transactions
  await runTest('Admin can view all transactions', async () => {
    const transactions = await walletService.getAllTransactions();
    if (!Array.isArray(transactions)) {
      throw new Error('Transactions should be an array');
    }
  });

  await runTest('Admin can view wallet transactions', async () => {
    const wallet = await walletService.getLibraryWallet();
    if (!wallet) throw new Error('Library wallet not found');

    const transactions = await walletService.getTransactionsByWalletId(wallet.id);
    if (!Array.isArray(transactions)) {
      throw new Error('Transactions should be an array');
    }
  });

  // Print summary
  console.log('\n' + '='.repeat(60));
  console.log('TEST SUMMARY');
  console.log('='.repeat(60));
  console.log(`Total Tests: ${results.length}`);
  console.log(`Passed: ${testsPassed} ✅`);
  console.log(`Failed: ${testsFailed} ❌`);
  console.log('='.repeat(60) + '\n');

  if (testsFailed > 0) {
    console.log('Failed Tests:');
    results
      .filter((r) => !r.passed)
      .forEach((r) => {
        console.log(`  - ${r.name}: ${r.error}`);
      });
    process.exit(1);
  } else {
    console.log('All tests passed! 🎉\n');
    process.exit(0);
  }
}

main().catch((error) => {
  console.error('Fatal error running tests:', error);
  process.exit(1);
});
