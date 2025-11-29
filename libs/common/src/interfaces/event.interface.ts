import { EventType } from '../enums';

export interface LibraryEvent {
  type: EventType;
  payload: Record<string, any>;
  timestamp: Date;
}

