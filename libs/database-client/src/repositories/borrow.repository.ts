import { Borrow as PrismaBorrow } from '../.generated';
import { Borrow } from '@library-service/common';
import { BaseRepository } from './base.repository';

export class BorrowRepository extends BaseRepository<Borrow, PrismaBorrow> {
  constructor() {
    super('borrow');
  }

  protected mapToEntity(borrow: PrismaBorrow): Borrow {
    return new Borrow(
      borrow.id,
      borrow.bookId,
      borrow.userId,
      borrow.quantity,
      borrow.borrowedAt,
      borrow.dueDate,
      borrow.reminderSent,
      borrow.returnedAt ?? undefined
    );
  }
}
