import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: Number(process.env.EMAIL_PORT),
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }

  async sendEmail(to: string, subject: string, html: string) {
    await this.transporter.sendMail({
      from: `"Auth System" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
  }

  //  Email Verification
  async sendVerificationEmail(email: string, token: string) {
    const link = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;

    return this.sendEmail(
      email,
      'Verify your email',
      `
      <div style="font-family: Arial">
        <h2>Email Verification</h2>
        <p>Please verify your email by clicking below:</p>
        <a href="${link}" style="padding:10px 15px;background:#4f46e5;color:#fff;text-decoration:none;">
          Verify Email
        </a>
      </div>
      `,
    );
  }

  //  Password Reset
  async sendPasswordResetEmail(email: string, token: string) {
    const link = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;

    return this.sendEmail(
      email,
      'Reset your password',
      `
      <div style="font-family: Arial">
        <h2>Password Reset</h2>
        <p>Click the button below to reset your password:</p>
        <a href="${link}" style="padding:10px 15px;background:#dc2626;color:#fff;text-decoration:none;">
          Reset Password
        </a>
      </div>
      `,
    );
  }
}
