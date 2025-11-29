export class Borrow {
  constructor(
    public id: string,
    public bookId: string,
    public userId: string,
    public quantity: number,
    public borrowedAt: Date,
    public dueDate: Date,
    public reminderSent: boolean,
    public returnedAt?: Date
  ) {}
}
