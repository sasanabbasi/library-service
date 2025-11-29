# Library/Book Store Inventory Management System

A comprehensive backend service for managing books, user actions, and finances in a library/book store system. Built with Node.js, TypeScript, Express.js, PostgreSQL, and Prisma ORM in an Nx monorepo structure.

## Why Monorepo?

This project uses an **Nx monorepo** structure to manage multiple applications and shared libraries in a single repository. This architectural decision provides several key benefits:

### Benefits of Monorepo Architecture

1. **Code Sharing & Reusability**

   - Shared libraries (`common`, `database-client`, `middleware`) can be used across all applications
   - Eliminates code duplication and ensures consistency
   - Changes to shared code are immediately available to all dependent services

2. **Atomic Changes**

   - Make changes across multiple services and libraries in a single commit
   - Ensures all related changes are versioned together
   - Reduces the risk of breaking changes when updating shared dependencies

3. **Simplified Dependency Management**

   - Single `package.json` for the entire workspace
   - Consistent dependency versions across all projects
   - Easier to manage and update dependencies

4. **Improved Developer Experience**

   - Single repository to clone and set up
   - Unified tooling (linting, testing, building) across all projects
   - Better IDE support with path aliases (`@library-service/common`, `@library-service/database-client`)

5. **Faster Development**

   - Nx provides intelligent caching and task orchestration
   - Only rebuilds what changed, not the entire codebase
   - Parallel execution of tests and builds

6. **Type Safety Across Boundaries**

   - TypeScript path mappings ensure type-safe imports between libraries
   - Shared types and interfaces prevent integration issues
   - Compile-time checking across service boundaries

7. **Easier Refactoring**

   - Refactor shared code with confidence across all consumers
   - Find all usages of shared code easily
   - Automated refactoring tools work across the entire codebase

8. **Consistent Standards**
   - Single source of truth for coding standards, linting rules, and testing practices
   - Easier to enforce architectural decisions
   - Shared build and deployment configurations

## Architecture

This project follows a microservices architecture with the following components:

### Applications

1. **book-service** (Port 3001)

   - Handles all book-related operations
   - User actions: borrow, return, buy books
   - Admin actions: search books, view actions
   - Business rules enforcement

2. **wallet-service** (Port 3002)

   - Manages library wallet and transactions
   - Admin-only access for monitoring finances

3. **notification-service** (Port 3003)

   - RabbitMQ consumer for event-driven notifications
   - Email service using Inversify (IoC)
   - Handles low stock alerts, return reminders, wallet threshold alerts

4. **library-cron** (Port 3004)
   - Scheduled jobs for:
     - Return reminders (daily at 9 AM)
     - Restock processing (hourly)

### Libraries

1. **common**

   - Shared entities, interfaces, enums, events, and types
   - Used across all applications

2. **database-client**

   - Prisma schema and client
   - Repository pattern implementation with BaseRepository
   - Service layer for business logic
   - Database operations for all entities

3. **middleware**
   - Shared middleware for authentication and authorization
   - Error handling middleware
   - Validation middleware
   - User and admin authentication middleware

## Recent Changes & Updates

### Event-Driven Architecture Enhancements

- **Restock Processing**: Moved from cron-based to event-driven architecture
  - Restock requests are now handled via RabbitMQ consumer in `book-service`
  - Low stock alerts trigger events that are consumed asynchronously
  - 1-hour delay implemented using timeout mechanism within the consumer

### Service Improvements

- **Wallet Transaction Consumer**: Added RabbitMQ consumer in `wallet-service`

  - Handles wallet transaction events asynchronously
  - Implements retry mechanism with exponential backoff for RabbitMQ connections
  - Supports both user and library wallet transactions

- **Enhanced Error Handling**: Improved resilience across all services
  - Retry logic for RabbitMQ connections
  - Better error logging and recovery mechanisms
  - Graceful degradation when services are unavailable

### Repository Pattern Refinement

- **BaseRepository**: Enhanced with additional query methods
  - `findFirst()` for single record queries with conditions
  - `count()` for aggregation operations
  - Improved type safety with generic constraints

### Entity Behavior Enrichment

- **Rich Domain Models**: Enhanced entity methods for business logic
  - Book entity: Added methods for stock management and borrow tracking
  - User entity: Added computed properties for active borrows and purchases
  - Entities now encapsulate more domain-specific behavior

## Features

### Admin Capabilities

- Search books by title, author, or genre
- View all actions performed on books with filtering
- Monitor wallet balance and transaction movements
- View user borrowed and bought books (BONUS)

### User Capabilities

- Borrow up to 1 copy per book title, max 3 copies total (at borrow price)
- Return borrowed books
- Buy up to 2 copies per book, max 10 copies total (at sell price) (BONUS)

### Business Rules

- When stock reaches 1 copy: email supply@library.com for restock
- Restock happens 1 hour after email (mimicked), restoring to original seeded quantity
- Send reminder after 3 days if book not returned
- Email management@dummy-library.com when wallet exceeds $2000 (BONUS)

## Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v14 or higher)
- RabbitMQ (for event-driven communication)
- npm or yarn

## Setup

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd library-service
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Configure environment variables**
   Create a `.env` file in the root directory:

   ```env
   # Database
   DATABASE_URL="postgresql://user:password@localhost:5432/library_db?schema=public"

   # RabbitMQ
   RABBITMQ_URL="amqp://localhost:5672"
   RABBITMQ_EXCHANGE="library_events"

   # Email Configuration
   SMTP_HOST="smtp.gmail.com"
   SMTP_PORT=587
   SMTP_USER="your-email@gmail.com"
   SMTP_PASS="your-password"

   # Admin Email
   ADMIN_EMAIL="admin@dummy-library.com"

   # Application Ports
   BOOK_SERVICE_PORT=3001
   WALLET_SERVICE_PORT=3002
   NOTIFICATION_SERVICE_PORT=3003
   CRON_SERVICE_PORT=3004
   ```

4. **Set up the database**

   ```bash
   # Generate Prisma client (outputs to libs/database-client/.generated)
   npm run db:generate

   # Run migrations
   npm run db:migrate

   # Seed the database
   npm run db:seed
   ```

5. **Start RabbitMQ**
   ```bash
   # Using Docker
   docker run -d --name rabbitmq -p 5672:5672 -p 15672:15672 rabbitmq:3-management
   ```

## Running the Application

### Development Mode

Start each service separately:

```bash
# Terminal 1 - Book Service
npm run start:book

# Terminal 2 - Wallet Service
npm run start:wallet

# Terminal 3 - Notification Service
npm run start:notification

# Terminal 4 - Cron Service
npm run start:cron
```

### Production Mode

Build all services:

```bash
npm run build
```

Then run the built services:

```bash
node dist/apps/book-service/main.js
node dist/apps/wallet-service/main.js
node dist/apps/notification-service/main.js
node dist/apps/library-cron/main.js
```

## API Documentation

### Book Service

#### User Endpoints

- `GET /api/books` - Get all books
- `GET /api/books/:id` - Get book by ID
- `POST /api/books/borrow` - Borrow a book
  ```json
  {
    "bookId": "uuid",
    "quantity": 1
  }
  ```
- `POST /api/books/return` - Return a borrowed book
  ```json
  {
    "borrowId": "uuid"
  }
  ```
- `POST /api/books/buy` - Buy a book
  ```json
  {
    "bookId": "uuid",
    "quantity": 1
  }
  ```

#### Admin Endpoints

- `GET /api/books/search?query=<search_term>` - Search books
- `GET /api/books/search?title=<title>` - Search by title
- `GET /api/books/search?author=<author>` - Search by author
- `GET /api/books/search?genre=<genre>` - Search by genre
- `GET /api/actions` - Get all actions (with optional filters: bookId, userId, actionType)
- `GET /api/actions/user/:userId` - Get user actions
- `GET /api/actions/book/:bookId` - Get book actions
- `GET /api/actions/user/:userId/borrows` - Get user borrows
- `GET /api/actions/user/:userId/purchases` - Get user purchases

### Wallet Service

#### Admin Endpoints

- `GET /api/wallet/library` - Get library wallet
- `GET /api/wallet/:userId` - Get user wallet
- `GET /api/wallet/:walletId/transactions` - Get wallet transactions
- `GET /api/wallet/transactions/all` - Get all transactions

### Headers

All requests require the `x-user-email` header:

```
x-user-email: user@example.com
```

Admin endpoints require:

```
x-user-email: admin@dummy-library.com
```

## Design Patterns

### Repository Pattern with BaseRepository

The project implements a **Generic Repository Pattern** using an abstract `BaseRepository` class that provides common CRUD operations for all entities.

#### BaseRepository Architecture

Located in `libs/database-client/src/repositories/base.repository.ts`, the `BaseRepository` is an abstract generic class that:

- **Provides Common CRUD Operations**: All repositories inherit standard methods:

  - `create(data)` - Create new entities
  - `findById(id)` - Find by unique identifier
  - `findMany(where?, orderBy?)` - Query multiple records with filtering and sorting
  - `findFirst(where?, orderBy?)` - Find first matching record
  - `update(id, data)` - Update existing entity
  - `delete(id)` - Delete entity
  - `count(where?)` - Count matching records

- **Type Safety**: Uses TypeScript generics (`BaseRepository<TEntity, TPrismaModel>`) to ensure:

  - Type-safe entity mapping from Prisma models to domain entities
  - Compile-time checking of repository operations
  - IntelliSense support for all methods

- **Abstraction Layer**: Separates Prisma-specific implementation from domain logic:

  - Domain entities (in `libs/common`) are independent of database implementation
  - Easy to swap database providers without changing business logic
  - Clean separation between data access and domain models

- **Entity Mapping**: Each concrete repository implements `mapToEntity()` to:
  - Transform Prisma models to rich domain entities
  - Add business logic and computed properties
  - Ensure consistent entity structure across the application

#### Repository Implementation Example

```typescript
// All repositories extend BaseRepository
export class BookRepository extends BaseRepository<Book, PrismaBook> {
  constructor() {
    super('book'); // Specifies Prisma model name
  }

  // Custom repository methods for book-specific queries
  async getByIdWithDependencies(id: string): Promise<Book | null> {
    // Custom implementation with includes
  }

  // Required: Map Prisma model to domain entity
  protected mapToEntity(prismaModel: PrismaBook): Book {
    return new Book(/* ... */);
  }
}
```

#### Benefits of BaseRepository Pattern

1. **DRY Principle**: Eliminates code duplication across repositories
2. **Consistency**: All repositories follow the same interface
3. **Maintainability**: Changes to common operations only need to be made once
4. **Testability**: Easy to mock base repository methods
5. **Extensibility**: Concrete repositories can add entity-specific methods while inheriting common operations

### Rich Domain Model Pattern (Super Model)

The entities in `libs/common/src/entities/` follow a **Rich Domain Model** pattern where entities are not just data containers but provide behavior and business logic.

#### Shared Entity Patterns

Both `Book` and `User` entities (and others) share common characteristics:

1. **Timestamp Tracking**: All entities include `createdAt` and `updatedAt` fields for audit trails
2. **Rich Behavior**: Entities contain methods that encapsulate business logic:

   - **Book Entity** provides:

     - `availableCopies` - Computed property for available stock
     - `totalBorrowedCopies` - Calculates active borrows
     - `getActiveBorrows()` - Filters active borrows
     - `getUserAlreadyBorrowing(userId)` - Business rule checking
     - `decrementStock(quantity)` - Stock management logic

   - **User Entity** provides:
     - `fullName` - Computed property combining first and last name
     - `activeBorrows` - Getter for active borrow records
     - `totalPurchases` - Calculates total purchased copies

3. **Domain Logic Encapsulation**: Business rules are embedded in entities rather than scattered in services:

   - Entities know how to validate their own state
   - Related data operations are methods on the entity
   - Reduces anemic domain models

4. **Relationship Management**: Entities handle their relationships:
   - `Book` manages its `actions`, `borrows`, and `purchases`
   - `User` manages its `wallet`, `actions`, `borrows`, and `purchases`
   - Entities provide helper methods to query related data

#### Benefits of Rich Domain Model Pattern

1. **Encapsulation**: Business logic lives with the data it operates on
2. **Reusability**: Entity methods can be used across different services
3. **Testability**: Easy to unit test entity behavior in isolation
4. **Self-Documenting**: Entity methods clearly express business rules
5. **Type Safety**: TypeScript ensures correct usage of entity methods

#### Example Usage

```typescript
// Book entity provides rich behavior
const book = await bookRepository.findById(bookId);
const available = book.availableCopies; // Computed property
const isUserBorrowing = book.getUserAlreadyBorrowing(userId); // Business logic

// User entity provides domain methods
const user = await userRepository.findById(userId);
const name = user.fullName; // Computed property
const activeBorrows = user.activeBorrows; // Filtered related data
```

### Service Layer Pattern

- Encapsulates business rules in dedicated services
- Located in `libs/database-client/src/services/`
- Used by application services in each app
- Services use repositories for data access and entities for domain logic

### Dependency Injection (IoC)

- Inversify container for email service
- Configuration read from environment variables
- Located in `apps/notification-service/src/startup/container.ts`

### Event-Driven Architecture

- RabbitMQ for inter-service communication
- Events defined in `libs/common/src/events/`
- Asynchronous event processing

## Testing

Run tests:

```bash
npm test
```

## Database Schema

The system uses the following main entities:

- **Book**: Books with prices, stock, and metadata
- **Wallet**: User and library wallets
- **Transaction**: Financial transactions
- **BookAction**: Log of all book-related actions
- **Borrow**: Book borrowing records
- **Purchase**: Book purchase records

## Business Rules Implementation

1. **Borrowing Limits**

   - Max 1 copy per book title per user
   - Max 3 total borrowed copies per user
   - Enforced in `apps/book-service/src/services/book.service.ts`

2. **Purchase Limits**

   - Max 2 copies per book per user
   - Max 10 total purchased copies per user
   - Enforced in `apps/book-service/src/services/book.service.ts`

3. **Low Stock Alert**

   - Triggered when stock reaches 1 copy
   - Email sent to supply@library.com
   - Event published via RabbitMQ

4. **Restock Process**

   - 1 hour delay after low stock alert
   - Restores to original seeded quantity
   - Handled by cron job

5. **Return Reminders**

   - Sent after 3 days if book not returned
   - Daily cron job at 9 AM
   - Email sent to user

6. **Wallet Threshold Alert**
   - Triggered when wallet exceeds $2000
   - Email sent to management@dummy-library.com
   - Event published via RabbitMQ

## Project Structure

```
library-service/
├── apps/
│   ├── book-service/          # Book management API
│   ├── wallet-service/        # Wallet management API
│   ├── notification-service/  # Email notification service
│   └── library-cron/          # Scheduled jobs
├── libs/
│   ├── common/                # Shared entities and types
│   └── database-client/       # Database layer with Prisma
│       └── .generated/        # Generated Prisma client (auto-generated)
├── prisma/                    # Prisma schema and seed files
│   ├── schema.prisma          # Database schema
│   └── seed.ts                # Database seed script
├── package.json
├── nx.json
├── tsconfig.base.json
└── README.md
```

## Development Guidelines

1. **DTOs and Validation**

   - All request/response DTOs use class-validator
   - Validation middleware in each service
   - Located in `apps/*/src/dto/`

2. **Error Handling**

   - Centralized error handler middleware
   - Proper HTTP status codes
   - Error messages in responses

3. **Type Safety**
   - Full TypeScript coverage
   - Shared types in common library
   - Prisma-generated types

## License

MIT
