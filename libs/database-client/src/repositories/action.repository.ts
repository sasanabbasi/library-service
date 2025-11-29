import { BookAction as PrismaBookAction } from '../.generated';
import { BookAction, ActionType } from '@library-service/common';
import { BaseRepository } from './base.repository';

export class ActionRepository extends BaseRepository<BookAction, PrismaBookAction> {
  constructor() {
    super('bookAction');
  }

  protected mapToEntity(action: PrismaBookAction): BookAction {
    return new BookAction(
      action.id,
      action.bookId,
      action.userId,
      action.actionType as ActionType,
      action.quantity,
      action.price ?? undefined,
      action.createdAt
    );
  }
}
