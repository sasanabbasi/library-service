export class Purchase {
  constructor(
    public id: string,
    public bookId: string,
    public userId: string,
    public quantity: number,
    public price: number,
    public purchasedAt: Date = new Date()
  ) {}
}
