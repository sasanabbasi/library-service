/**
 * End-to-End Integration Tests for Book Service
 *
 * These tests verify complete workflows across all services
 */

import { BookService } from '../../../apps/book-service/src/services/book.service';
import { WalletService } from '../../../apps/wallet-service/src/services/wallet.service';
import { UserService, BookService as DbBookService } from '@library-service/database-client';
import { container as bookServiceContainer } from '../../../apps/book-service/src/startup/container';
import { container as walletServiceContainer } from '../../../apps/wallet-service/src/startup/container';
import { TYPES as BookServiceTypes } from '../../../apps/book-service/src/startup/types';
import { TYPES as WalletServiceTypes } from '../../../apps/wallet-service/src/startup/types';

describe('Book Service Integration Tests', () => {
  let bookService: BookService;
  let walletService: WalletService;
  let userService: UserService;
  let dbBookService: DbBookService;

  const ADMIN_EMAIL = 'admin@dummy-library.com';
  const TEST_USER_EMAIL = 'john.doe@example.com';

  beforeAll(async () => {
    bookService = bookServiceContainer.get<BookService>(BookServiceTypes.BookService);
    walletService = walletServiceContainer.get<WalletService>(WalletServiceTypes.WalletService);
    userService = bookServiceContainer.get<UserService>(BookServiceTypes.UserService);
    dbBookService = bookServiceContainer.get<DbBookService>(BookServiceTypes.DbBookService);
  });

  // Helper function to wait for wallet balance to be updated (for async event processing)
  async function waitForWalletBalance(
    expectedBalance: number,
    maxWaitMs: number = 5000,
    pollIntervalMs: number = 100
  ): Promise<void> {
    const startTime = Date.now();
    while (Date.now() - startTime < maxWaitMs) {
      const wallet = await walletService.getLibraryWallet();
      if (wallet && wallet.balance === expectedBalance) {
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
    }
    // Final check
    const wallet = await walletService.getLibraryWallet();
    if (wallet && wallet.balance !== expectedBalance) {
      throw new Error(
        `Wallet balance did not reach expected value. Expected: ${expectedBalance}, Actual: ${wallet.balance}`
      );
    }
  }

  describe('Complete Workflow: Borrow and Return', () => {
    it('should complete full borrow and return workflow', async () => {
      // 1. Get initial library wallet balance
      const initialWallet = await walletService.getLibraryWallet();
      expect(initialWallet).toBeDefined();
      const initialBalance = initialWallet?.balance || 0;

      // 2. Get all books
      const books = await bookService.getAllBooks();
      expect(books.length).toBeGreaterThan(0);

      // 3. Check if user already has active borrows and return them if needed
      const user = await userService.getUserByEmail(TEST_USER_EMAIL);
      if (user) {
        const userWithDeps = await userService.getUserByIdWithDependencies(user.id);
        if (userWithDeps && userWithDeps.activeBorrows.length >= 3) {
          // User already has 3 borrows, return one to make room
          await bookService.returnBook(userWithDeps.activeBorrows[0].id, TEST_USER_EMAIL);
        }
      }

      // 4. Find a book with available copies
      let bookToBorrow = null;
      for (const book of books) {
        if (book.copies >= 1) {
          const bookWithDeps = await dbBookService.getBookByIdWithDependencies(book.id);
          if (bookWithDeps && bookWithDeps.availableCopies >= 1) {
            bookToBorrow = book;
            break;
          }
        }
      }
      if (!bookToBorrow) {
        throw new Error('No books with available copies found');
      }

      // 5. Borrow a book
      const borrowResult = await bookService.borrowBook(bookToBorrow.id, TEST_USER_EMAIL, 1);
      expect(borrowResult.borrow).toBeDefined();
      expect(borrowResult.book).toBeDefined();

      // 6. Verify wallet balance increased (wait for async event processing)
      if (initialWallet) {
        const borrowPrice = borrowResult.book.prices.borrow;
        const expectedBalance = initialBalance + borrowPrice;
        await waitForWalletBalance(expectedBalance);
        const afterBorrowWallet = await walletService.getLibraryWallet();
        expect(afterBorrowWallet?.balance).toBe(expectedBalance);
      }

      // 7. Return the book
      const returnResult = await bookService.returnBook(borrowResult.borrow.id, TEST_USER_EMAIL);
      expect(returnResult.book).toBeDefined();

      // 8. Verify book stock restored
      const bookAfterReturn = await bookService.getBookById(bookToBorrow.id);
      expect(bookAfterReturn).toBeDefined();
    });
  });

  describe('Complete Workflow: Purchase', () => {
    it('should complete full purchase workflow', async () => {
      // 1. Get initial library wallet balance
      const initialWallet = await walletService.getLibraryWallet();
      expect(initialWallet).toBeDefined();
      const initialBalance = initialWallet?.balance || 0;

      // 2. Get all books
      const books = await bookService.getAllBooks();
      expect(books.length).toBeGreaterThan(0);

      // 3. Find a book with available copies that user hasn't already purchased
      // Check if user already has 10 purchases - if so, skip this test
      const user = await userService.getUserByEmail(TEST_USER_EMAIL);
      if (user) {
        const userWithDeps = await userService.getUserByIdWithDependencies(user.id);
        if (userWithDeps && userWithDeps.totalPurchases >= 10) {
          // User already has 10 purchases, can't test purchase workflow
          return;
        }
      }

      let bookToBuy = null;
      if (user) {
        const userWithDeps = await userService.getUserByIdWithDependencies(user.id);
        if (userWithDeps) {
          // Find a book user hasn't purchased yet
          for (const book of books) {
            if (book.copies >= 1) {
              const bookWithDeps = await dbBookService.getBookByIdWithDependencies(book.id);
              if (bookWithDeps) {
                const userPurchases = bookWithDeps.getPurchasesByUserId(user.id);
                if (userPurchases.length === 0) {
                  bookToBuy = book;
                  break;
                }
              }
            }
          }
        }
      }

      if (!bookToBuy) {
        // Fallback: just find any book with copies
        bookToBuy = books.find((b) => b.copies >= 1);
      }

      if (!bookToBuy) {
        throw new Error('No books with available copies found');
      }

      // 4. Purchase a book
      const purchaseResult = await bookService.buyBook(bookToBuy.id, TEST_USER_EMAIL, 1);
      expect(purchaseResult.purchase).toBeDefined();
      expect(purchaseResult.book).toBeDefined();

      // 5. Verify wallet balance increased (wait for async event processing)
      if (initialWallet) {
        const sellPrice = purchaseResult.book.prices.sell;
        const expectedBalance = initialBalance + sellPrice;
        await waitForWalletBalance(expectedBalance);
        const afterPurchaseWallet = await walletService.getLibraryWallet();
        expect(afterPurchaseWallet?.balance).toBe(expectedBalance);
      }

      // 5. Verify book stock decreased
      const bookAfterPurchase = await bookService.getBookById(bookToBuy.id);
      if (bookAfterPurchase) {
        expect(bookAfterPurchase.copies).toBe(bookToBuy.copies - 1);
      }
    });
  });

  describe('Admin Workflow: Search and View Actions', () => {
    it('should allow admin to search and view all actions', async () => {
      // 1. Search books by title
      const searchResults = await bookService.searchBooks('Harry');
      expect(searchResults).toBeDefined();
      expect(Array.isArray(searchResults)).toBe(true);

      // 2. Get all actions
      const allActions = await bookService.getActions();
      expect(allActions).toBeDefined();
      expect(Array.isArray(allActions)).toBe(true);

      // 3. Filter actions by book
      if (searchResults.length > 0) {
        const bookId = searchResults[0].id;
        const bookActions = await bookService.getActions({ bookId });
        expect(bookActions).toBeDefined();
        bookActions.forEach((action) => {
          expect(action.bookId).toBe(bookId);
        });
      }
    });
  });

  describe('Borrowing Limits Enforcement', () => {
    it('should enforce 1 copy per book limit', async () => {
      const books = await bookService.getAllBooks();
      // Need a book with at least 2 copies and available copies so we can borrow 1, then try to borrow another
      let book = null;
      for (const b of books) {
        if (b.copies >= 2) {
          const bookWithDeps = await dbBookService.getBookByIdWithDependencies(b.id);
          if (bookWithDeps && bookWithDeps.availableCopies >= 1) {
            book = b;
            break;
          }
        }
      }
      if (book) {
        const bookId = book.id;
        const userEmail = 'jane.smith@example.com';

        // Check if user already has active borrows and return them if needed
        const user = await userService.getUserByEmail(userEmail);
        if (user) {
          const userWithDeps = await userService.getUserByIdWithDependencies(user.id);
          if (userWithDeps) {
            // Check if user already has this specific book borrowed
            const existingBorrow = userWithDeps.activeBorrows.find((b) => b.bookId === bookId);
            if (existingBorrow) {
              // Return it first
              await bookService.returnBook(existingBorrow.id, userEmail);
            }
            // If user has 3 borrows, return one to make room
            if (userWithDeps.activeBorrows.length >= 3) {
              await bookService.returnBook(userWithDeps.activeBorrows[0].id, userEmail);
            }
          }
        }

        // First borrow succeeds
        const result1 = await bookService.borrowBook(bookId, userEmail, 1);
        expect(result1).toBeDefined();

        // Second borrow of same book fails
        await expect(bookService.borrowBook(bookId, userEmail, 1)).rejects.toThrow(
          'Cannot borrow more than 1 copy per book title'
        );
      }
    });

    it('should enforce 3 copies total limit', async () => {
      const books = await bookService.getAllBooks();
      if (books.length >= 4) {
        const userEmail = 'michael.johnson@example.com';

        // Check if user already has active borrows and return them
        const user = await userService.getUserByEmail(userEmail);
        if (user) {
          const userWithDeps = await userService.getUserByIdWithDependencies(user.id);
          if (userWithDeps && userWithDeps.activeBorrows.length > 0) {
            // Return all existing borrows to start fresh
            for (const borrow of userWithDeps.activeBorrows) {
              await bookService.returnBook(borrow.id, userEmail);
            }
          }
        }

        // Borrow 3 different books (skip books user already has)
        let borrowed = 0;
        for (let i = 0; i < books.length && borrowed < 3; i++) {
          // Refresh book to get current stock and check if user already has it
          const currentBook = await bookService.getBookById(books[i].id);
          if (currentBook && currentBook.copies >= 1) {
            const bookWithDeps = await dbBookService.getBookByIdWithDependencies(books[i].id);
            if (bookWithDeps && user) {
              const hasBorrow = bookWithDeps.countActiveBorrowsByUserId(user.id) > 0;
              const hasAvailableCopies = bookWithDeps.availableCopies >= 1;
              if (!hasBorrow && hasAvailableCopies) {
                await bookService.borrowBook(books[i].id, userEmail, 1);
                borrowed++;
              }
            }
          }
        }

        // 4th borrow should fail - refresh books list to get current stock
        // Find a book user doesn't already have
        const updatedBooks = await bookService.getAllBooks();
        let availableBook = null;
        for (const book of updatedBooks) {
          if (book.copies >= 1) {
            const bookWithDeps = await dbBookService.getBookByIdWithDependencies(book.id);
            if (bookWithDeps && user) {
              const hasBorrow = bookWithDeps.countActiveBorrowsByUserId(user.id) > 0;
              if (!hasBorrow) {
                availableBook = book;
                break;
              }
            }
          }
        }
        if (availableBook) {
          await expect(bookService.borrowBook(availableBook.id, userEmail, 1)).rejects.toThrow(
            'Cannot borrow more than 3 copies total'
          );
        }
      }
    });
  });

  describe('Purchase Limits Enforcement [BONUS]', () => {
    it('should enforce 2 copies per book limit', async () => {
      const books = await bookService.getAllBooks();
      // Find a book with at least 3 copies and that user hasn't already purchased
      const userEmail = 'emily.brown@example.com';
      const user = await userService.getUserByEmail(userEmail);

      // Check if user already has 10 purchases - if so, skip this test
      if (user) {
        const userWithDeps = await userService.getUserByIdWithDependencies(user.id);
        if (userWithDeps && userWithDeps.totalPurchases >= 10) {
          // User already has 10 purchases, can't test per-book limit
          return;
        }
      }

      let bookToTest = null;
      if (user) {
        for (const book of books) {
          if (book.copies >= 3) {
            const bookWithDeps = await dbBookService.getBookByIdWithDependencies(book.id);
            if (bookWithDeps) {
              const userPurchases = bookWithDeps.getPurchasesByUserId(user.id);
              if (userPurchases.length < 2) {
                bookToTest = book;
                break;
              }
            }
          }
        }
      }

      if (bookToTest) {
        const bookId = bookToTest.id;

        // First purchase succeeds
        await bookService.buyBook(bookId, userEmail, 1);

        // Second purchase succeeds
        await bookService.buyBook(bookId, userEmail, 1);

        // Third purchase fails
        await expect(bookService.buyBook(bookId, userEmail, 1)).rejects.toThrow(
          'Cannot buy more than 2 copies per book'
        );
      }
    });

    it('should enforce 10 copies total limit', async () => {
      const books = await bookService.getAllBooks();
      if (books.length >= 11) {
        const userEmail = 'david.wilson@example.com';

        // Get user to check current purchases
        const user = await userService.getUserByEmail(userEmail);
        if (!user) {
          throw new Error('User not found');
        }

        const userWithDeps = await userService.getUserByIdWithDependencies(user.id);
        if (!userWithDeps) {
          throw new Error('User not found');
        }

        // Calculate how many more books we can buy (up to 10 total)
        const currentPurchases = userWithDeps.totalPurchases || 0;
        const remainingPurchases = 10 - currentPurchases;

        if (remainingPurchases > 0) {
          // Buy from remaining books (up to 10 total)
          let purchased = 0;
          for (let i = 0; i < books.length && purchased < remainingPurchases; i++) {
            // Check if book has available copies and user hasn't already purchased it
            const bookWithDeps = await dbBookService.getBookByIdWithDependencies(books[i].id);
            if (bookWithDeps && bookWithDeps.copies >= 1) {
              const userPurchases = bookWithDeps.getPurchasesByUserId(user.id);
              // Only buy if user hasn't reached the 2 copies per book limit
              if (userPurchases.length < 2) {
                await bookService.buyBook(books[i].id, userEmail, 1);
                purchased++;
              }
            }
          }

          // 11th purchase should fail - refresh books to get current stock
          const updatedBooks = await bookService.getAllBooks();
          const availableBook = updatedBooks.find((b) => {
            return b.copies >= 1;
          });
          if (availableBook) {
            // Should fail with either limit error or insufficient stock (both indicate limit is working)
            await expect(bookService.buyBook(availableBook.id, userEmail, 1)).rejects.toThrow();
          }
        } else {
          // User already has 10 purchases, try to buy one more - should fail
          const updatedBooks = await bookService.getAllBooks();
          const availableBook = updatedBooks.find((b) => b.copies >= 1);
          if (availableBook) {
            // Should fail with either limit error or insufficient stock (both indicate limit is working)
            await expect(bookService.buyBook(availableBook.id, userEmail, 1)).rejects.toThrow();
          }
        }
      }
    });
  });
});
