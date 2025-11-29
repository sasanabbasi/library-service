import { Container } from 'inversify';
import { EmailService } from '@library-service/common';
import { EmailServiceImpl } from '../services/email.service';
import { TYPES } from './types';

export const container = new Container();

container.bind<EmailService>(TYPES.EmailService).to(EmailServiceImpl);

