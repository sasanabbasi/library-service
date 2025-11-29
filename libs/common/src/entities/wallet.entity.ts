import { TransactionType } from '../enums';

export interface Wallet {
  id: string;
  userId: string;
  balance: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Transaction {
  id: string;
  walletId: string;
  amount: number;
  type: TransactionType;
  description: string;
  relatedEntityId?: string;
  relatedEntityType?: string;
  createdAt: Date;
}
