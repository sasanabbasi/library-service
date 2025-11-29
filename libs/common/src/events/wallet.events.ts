import { EventType } from '../enums';

export interface WalletThresholdAlertEvent {
  type: EventType.WALLET_THRESHOLD_ALERT;
  payload: {
    walletId: string;
    balance: number;
    threshold: number;
  };
  timestamp: Date;
}

export interface WalletTransactionRequestEvent {
  type: EventType.WALLET_TRANSACTION_REQUEST;
  payload: {
    walletId: string;
    amount: number;
    type: 'CREDIT' | 'DEBIT';
    description: string;
    relatedEntityId?: string;
    relatedEntityType?: string;
  };
  timestamp: Date;
}
