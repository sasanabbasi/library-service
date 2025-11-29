import { Container } from 'inversify';
import {
  BookService as DbBookService,
  BorrowService,
  PurchaseService,
  ActionService,
  WalletService,
  UserService,
} from '@library-service/database-client';
import { BookService } from '../services/book.service';
import { BookController } from '../controllers/book.controller';
import { ActionController } from '../controllers/action.controller';
import { RestockConsumer } from '../consumers/restock.consumer';
import { TYPES } from './types';

export const container = new Container();

// Bind database services
container.bind<DbBookService>(TYPES.DbBookService).to(DbBookService);
container.bind<BorrowService>(TYPES.BorrowService).to(BorrowService);
container.bind<PurchaseService>(TYPES.PurchaseService).to(PurchaseService);
container.bind<ActionService>(TYPES.ActionService).to(ActionService);
container.bind<WalletService>(TYPES.WalletService).to(WalletService);
container.bind<UserService>(TYPES.UserService).to(UserService);

// Bind application service
container.bind<BookService>(TYPES.BookService).to(BookService);

// Bind controllers
container.bind<BookController>(BookController).to(BookController);
container.bind<ActionController>(ActionController).to(ActionController);

// Bind consumers
container.bind<RestockConsumer>(TYPES.RestockConsumer).to(RestockConsumer);
