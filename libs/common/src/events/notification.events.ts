import { EventType } from '../enums';

export interface ReturnReminderEvent {
  type: EventType.RETURN_REMINDER;
  payload: {
    borrowId: string;
    bookId: string;
    userId: string;
    bookTitle: string;
    borrowedAt: Date;
  };
  timestamp: Date;
}

