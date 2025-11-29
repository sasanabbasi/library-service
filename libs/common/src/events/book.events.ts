import { EventType } from '../enums';

export interface BookBorrowedEvent {
  type: EventType.BOOK_BORROWED;
  payload: {
    bookId: string;
    userId: string;
    quantity: number;
    price: number;
  };
  timestamp: Date;
}

export interface BookReturnedEvent {
  type: EventType.BOOK_RETURNED;
  payload: {
    bookId: string;
    userId: string;
    quantity: number;
  };
  timestamp: Date;
}

export interface BookBoughtEvent {
  type: EventType.BOOK_BOUGHT;
  payload: {
    bookId: string;
    userId: string;
    quantity: number;
    price: number;
  };
  timestamp: Date;
}

export interface BookRestockedEvent {
  type: EventType.BOOK_RESTOCKED;
  payload: {
    bookId: string;
    originalQuantity: number;
  };
  timestamp: Date;
}

export interface LowStockAlertEvent {
  type: EventType.LOW_STOCK_ALERT;
  payload: {
    bookId: string;
    bookTitle: string;
    currentStock: number;
  };
  timestamp: Date;
}

