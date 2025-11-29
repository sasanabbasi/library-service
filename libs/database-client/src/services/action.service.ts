import { ActionRepository } from '../repositories/action.repository';
import { BookAction, ActionType } from '@library-service/common';

export class ActionService {
  private actionRepository: ActionRepository;

  constructor() {
    this.actionRepository = new ActionRepository();
  }

  async createAction(
    bookId: string,
    userId: string,
    actionType: ActionType,
    quantity: number,
    price?: number
  ): Promise<BookAction> {
    return this.actionRepository.create({
      bookId,
      userId,
      actionType: actionType as any,
      quantity,
      price,
    });
  }

  async getActionsByBookId(bookId: string): Promise<BookAction[]> {
    return this.actionRepository.findMany({ bookId }, { createdAt: 'desc' });
  }

  async getActionsByUserId(userId: string): Promise<BookAction[]> {
    return this.actionRepository.findMany({ userId }, { createdAt: 'desc' });
  }

  async getAllActions(filters?: {
    bookId?: string;
    userId?: string;
    actionType?: ActionType;
  }): Promise<BookAction[]> {
    const where: any = {};
    if (filters?.bookId) where.bookId = filters.bookId;
    if (filters?.userId) where.userId = filters.userId;
    if (filters?.actionType) where.actionType = filters.actionType as any;

    return this.actionRepository.findMany(Object.keys(where).length > 0 ? where : undefined, {
      createdAt: 'desc',
    });
  }
}
