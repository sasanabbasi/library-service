export interface EmailService {
  sendEmail(to: string, subject: string, body: string): Promise<void>;
}

export interface EmailConfig {
  host: string;
  port: number;
  user: string;
  password: string;
}

