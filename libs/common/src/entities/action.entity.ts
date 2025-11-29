import { ActionType } from '../enums/action-type.enum';

export class BookAction {
  constructor(
    public id: string,
    public bookId: string,
    public userId: string,
    public actionType: ActionType,
    public quantity: number,
    public price?: number,
    public createdAt: Date = new Date()
  ) {}
}
