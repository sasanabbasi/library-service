import { PrismaClient } from '../libs/database-client/src/.generated';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

// Load books from books.json in this folder
const booksPath = path.join(__dirname, 'seeds', 'books.json');
const booksRaw = fs.readFileSync(booksPath, 'utf-8');
const books = JSON.parse(booksRaw);

// Load users from users.json in seeds folder
const usersPath = path.join(__dirname, 'seeds', 'users.json');
const usersRaw = fs.readFileSync(usersPath, 'utf-8');
const users = JSON.parse(usersRaw);

async function main() {
  console.log('Seeding database...');

  // Clear existing data
  await prisma.purchase.deleteMany();
  await prisma.borrow.deleteMany();
  await prisma.bookAction.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.wallet.deleteMany();
  await prisma.book.deleteMany();
  await prisma.user.deleteMany();

  // Seed books
  for (const book of books) {
    await prisma.book.create({
      data: {
        title: book.title,
        authors: book.authors,
        sellPrice: book.prices.sell,
        stockPrice: book.prices.stock,
        borrowPrice: book.prices.borrow,
        year: book.year,
        pages: book.pages,
        publisher: book.publisher,
        isbn: book.isbn,
        genres: book.genres,
        copies: book.copies,
        originalCopies: book.copies,
      },
    });
  }

  // Seed users
  for (const user of users) {
    await prisma.user.create({
      data: {
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    });
  }

  // Create library user
  const libraryUser = await prisma.user.create({
    data: {
      email: 'library@library-service.com',
      firstName: 'Library',
      lastName: 'System',
    },
  });

  // Create library wallet with $100 initial balance
  await prisma.wallet.create({
    data: {
      userId: libraryUser.id,
      balance: 100.0,
    },
  });

  // Create wallets for all regular users with random initial balances
  const createdUsers = await prisma.user.findMany({
    where: {
      email: {
        not: 'library@library-service.com',
      },
    },
  });
  for (const user of createdUsers) {
    const randomBalance = Math.floor(Math.random() * 500) + 10; // Random balance between 10 and 510
    await prisma.wallet.create({
      data: {
        userId: user.id,
        balance: randomBalance,
      },
    });
  }

  console.log('Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
