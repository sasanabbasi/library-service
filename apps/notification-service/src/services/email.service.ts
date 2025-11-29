import { injectable } from 'inversify';
import { EmailService, EmailConfig } from '@library-service/common';

@injectable()
export class EmailServiceImpl implements EmailService {
  private config: EmailConfig;

  constructor() {
    this.config = {
      host: process.env['SMTP_HOST'] || 'smtp.gmail.com',
      port: parseInt(process.env['SMTP_PORT'] || '587'),
      user: process.env['SMTP_USER'] || '',
      password: process.env['SMTP_PASS'] || '',
    };
  }

  async sendEmail(to: string, subject: string, body: string): Promise<void> {
    // In a real implementation, you would use nodemailer or similar
    // For this challenge, we'll simulate email sending
    console.log('='.repeat(50));
    console.log('EMAIL SENT');
    console.log('To:', to);
    console.log('Subject:', subject);
    console.log('Body:', body);
    console.log('='.repeat(50));
    
    // Simulate async email sending
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

