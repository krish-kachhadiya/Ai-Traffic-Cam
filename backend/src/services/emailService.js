/**
 * Email Service - Production Ready with Resend API
 * Replaces SMTP with API-based email delivery
 * No SMTP ports needed - works on Render production
 */

import { Resend } from 'resend';
import logger from '../utils/logger.js';

class EmailService {
  constructor() {
    this.resend = null;
    this.initResend();
  }

  /**
   * Initialize Resend API client
   */
  initResend() {
    try {
      const apiKey = process.env.RESEND_API_KEY;
      
      if (!apiKey) {
        logger.error('RESEND_API_KEY not configured');
        return;
      }

      this.resend = new Resend(apiKey);
      logger.info('Email service initialized with Resend API');
    } catch (error) {
      logger.error('Failed to initialize Resend:', error.message);
    }
  }

  /**
   * Generate beautiful HTML email template for OTP
   */
  generateOTPEmailTemplate(name, otp, expiryMinutes = 5) {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verify Your Email - AI TrafficCam</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            background: linear-gradient(135deg, #1e3c72 0%, #2a5298 50%, #7e8ba3 100%);
            padding: 20px;
        }
        .email-container {
            max-width: 600px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
        }
        .header {
            background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%);
            padding: 40px 20px;
            text-align: center;
            color: white;
        }
        .logo {
            font-size: 32px;
            font-weight: bold;
            margin-bottom: 10px;
            letter-spacing: 1px;
        }
        .logo-icon {
            font-size: 48px;
            margin-bottom: 10px;
        }
        .tagline {
            font-size: 14px;
            opacity: 0.9;
            font-weight: 300;
        }
        .content {
            padding: 40px 30px;
        }
        .greeting {
            font-size: 24px;
            font-weight: 600;
            color: #1e3c72;
            margin-bottom: 20px;
        }
        .message {
            font-size: 16px;
            color: #555;
            margin-bottom: 30px;
            line-height: 1.8;
        }
        .otp-container {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            border-radius: 12px;
            padding: 30px;
            text-align: center;
            margin: 30px 0;
            box-shadow: 0 10px 30px rgba(102, 126, 234, 0.3);
        }
        .otp-label {
            color: white;
            font-size: 14px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 2px;
            margin-bottom: 15px;
            opacity: 0.9;
        }
        .otp-code {
            font-size: 48px;
            font-weight: bold;
            color: white;
            letter-spacing: 12px;
            font-family: 'Courier New', monospace;
            text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
        }
        .expiry-notice {
            background: #fff3cd;
            border-left: 4px solid #ffc107;
            padding: 15px;
            margin: 25px 0;
            border-radius: 8px;
            font-size: 14px;
            color: #856404;
        }
        .expiry-notice strong {
            color: #d39e00;
        }
        .security-notice {
            background: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            margin: 25px 0;
        }
        .security-notice h3 {
            font-size: 16px;
            color: #1e3c72;
            margin-bottom: 10px;
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .security-notice ul {
            margin-left: 20px;
            color: #666;
            font-size: 14px;
        }
        .security-notice li {
            margin: 8px 0;
        }
        .footer {
            background: #f8f9fa;
            padding: 30px;
            text-align: center;
            border-top: 1px solid #e9ecef;
        }
        .footer-text {
            font-size: 14px;
            color: #6c757d;
            margin-bottom: 15px;
        }
        .footer-links {
            margin-top: 20px;
        }
        .footer-link {
            color: #2a5298;
            text-decoration: none;
            margin: 0 10px;
            font-size: 13px;
        }
        .footer-link:hover {
            text-decoration: underline;
        }
        .divider {
            height: 1px;
            background: linear-gradient(to right, transparent, #ddd, transparent);
            margin: 30px 0;
        }
        @media only screen and (max-width: 600px) {
            .email-container {
                border-radius: 0;
            }
            .content {
                padding: 30px 20px;
            }
            .otp-code {
                font-size: 36px;
                letter-spacing: 8px;
            }
            .greeting {
                font-size: 20px;
            }
        }
    </style>
</head>
<body>
    <div class="email-container">
        <!-- Header -->
        <div class="header">
            <div class="logo-icon">🚦</div>
            <div class="logo">AI TrafficCam</div>
            <div class="tagline">Intelligent Traffic Violation Detection System</div>
        </div>
        
        <!-- Content -->
        <div class="content">
            <div class="greeting">Hello ${name}! 👋</div>
            
            <p class="message">
                Welcome to <strong>AI TrafficCam</strong>! We're excited to have you on board.
                To complete your registration and verify your email address, please use the One-Time Password (OTP) below:
            </p>
            
            <!-- OTP Box -->
            <div class="otp-container">
                <div class="otp-label">Your Verification Code</div>
                <div class="otp-code">${otp}</div>
            </div>
            
            <!-- Expiry Notice -->
            <div class="expiry-notice">
                ⏰ <strong>Important:</strong> This OTP is valid for only <strong>${expiryMinutes} minutes</strong>.
                Please verify your account before it expires.
            </div>
            
            <div class="divider"></div>
            
            <!-- Security Notice -->
            <div class="security-notice">
                <h3>🔒 Security Tips</h3>
                <ul>
                    <li><strong>Never share</strong> this OTP with anyone</li>
                    <li>AI TrafficCam will <strong>never ask</strong> for your OTP via phone or email</li>
                    <li>If you didn't request this, please ignore this email</li>
                    <li>Contact us immediately if you suspect unauthorized access</li>
                </ul>
            </div>
            
            <p class="message">
                If you're having trouble verifying your account, feel free to reach out to our support team.
                We're here to help! 💙
            </p>
        </div>
        
        <!-- Footer -->
        <div class="footer">
            <p class="footer-text">
                © ${new Date().getFullYear()} AI TrafficCam. All rights reserved.
            </p>
            <p class="footer-text" style="font-size: 12px; color: #999;">
                This is an automated email. Please do not reply to this message.
            </p>
            <div class="footer-links">
                <a href="#" class="footer-link">Help Center</a>
                <a href="#" class="footer-link">Privacy Policy</a>
                <a href="#" class="footer-link">Terms of Service</a>
            </div>
        </div>
    </div>
</body>
</html>
    `;
  }

  /**
   * Send OTP verification email using Resend API
   * Production-safe - returns success status without blocking signup
   */
  async sendOTPEmail({ to, otp, name, expiryMinutes = 5 }) {
    try {
      if (!this.resend) {
        logger.error('Resend API not initialized');
        return false;
      }

      const htmlContent = this.generateOTPEmailTemplate(name, otp, expiryMinutes);

      const data = await this.resend.emails.send({
        from: 'AI TrafficCam <onboarding@resend.dev>',
        to: [to],
        subject: '🔐 Verify your AI TrafficCam account',
        html: htmlContent
      });

      logger.info(`OTP email sent successfully`, {
        to: to,
        emailId: data.id
      });

      return true;
    } catch (error) {
      logger.error('Failed to send OTP email:', {
        error: error.message,
        to: to
      });
      return false;
    }
  }

  /**
   * Send welcome email using Resend API
   */
  async sendWelcomeEmail(email, name) {
    try {
      if (!this.resend) {
        logger.warn('Resend API not initialized - skipping welcome email');
        return false;
      }
      
      const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to AI TrafficCam</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0;">🎉 Welcome to AI TrafficCam!</h1>
    </div>
    
    <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
        <h2 style="color: #1e3c72;">Hi ${name},</h2>
        
        <p>Your email has been successfully verified! 🎊</p>
        
        <p>You now have full access to AI TrafficCam's intelligent traffic violation detection system.</p>
        
        <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2a5298;">
            <h3 style="margin-top: 0; color: #1e3c72;">What you can do now:</h3>
            <ul>
                <li>Upload traffic videos for AI analysis</li>
                <li>View detected violations</li>
                <li>Manage your profile and settings</li>
                <li>Track your violation history</li>
            </ul>
        </div>
        
        <p style="text-align: center; margin-top: 30px;">
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/login" style="background: #2a5298; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
                Get Started →
            </a>
        </p>
        
        <p style="margin-top: 30px; color: #666; font-size: 14px;">
            If you have any questions, feel free to contact our support team.
        </p>
        
        <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
        
        <p style="text-align: center; color: #999; font-size: 12px;">
            © ${new Date().getFullYear()} AI TrafficCam. All rights reserved.
        </p>
    </div>
</body>
</html>
      `;

      await this.resend.emails.send({
        from: 'AI TrafficCam <onboarding@resend.dev>',
        to: [email],
        subject: '🎉 Welcome to AI TrafficCam - Email Verified!',
        html: htmlContent
      });
      
      logger.info(`Welcome email sent to ${email}`);
      return true;
    } catch (error) {
      logger.error('Failed to send welcome email:', error.message);
      return false;
    }
  }

  /**
   * Send password setup email for admin-created users
   */
  async sendPasswordSetupEmail(email, name, resetUrl) {
    try {
      if (!this.resend) {
        logger.warn('Resend API not initialized');
        return false;
      }
      
      const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Set Your Password - AI TrafficCam</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0;">🔐 Set Your Password</h1>
    </div>
    
    <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
        <h2 style="color: #1e3c72;">Hi ${name},</h2>
        
        <p>An administrator has created an account for you on AI TrafficCam.</p>
        
        <p>To activate your account and set your password, click the button below:</p>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" 
               style="background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%); 
                      color: white; 
                      padding: 15px 40px; 
                      text-decoration: none; 
                      border-radius: 5px; 
                      display: inline-block;
                      font-weight: bold;">
                Set My Password
            </a>
        </div>
        
        <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b;">
            <p style="margin: 0;"><strong>⚠️ Important:</strong></p>
            <ul style="margin: 10px 0 0 0;">
                <li>This link is valid for 24 hours</li>
                <li>You must set a password before you can log in</li>
                <li>Choose a strong password (at least 8 characters)</li>
            </ul>
        </div>
        
        <p style="color: #666; font-size: 14px; margin-top: 30px;">
            If the button doesn't work, copy and paste this link into your browser:<br>
            <a href="${resetUrl}" style="color: #2a5298; word-break: break-all;">${resetUrl}</a>
        </p>
        
        <p style="color: #666; font-size: 14px;">
            If you didn't expect this email, please contact your administrator.
        </p>
        
        <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
        
        <p style="color: #999; font-size: 12px; text-align: center;">
            © ${new Date().getFullYear()} AI TrafficCam. All rights reserved.
        </p>
    </div>
</body>
</html>
      `;

      await this.resend.emails.send({
        from: 'AI TrafficCam <onboarding@resend.dev>',
        to: [email],
        subject: '🔐 Set Your Password - AI TrafficCam',
        html: htmlContent
      });
      
      logger.info(`Password setup email sent to ${email}`);
      
      return { success: true };
    } catch (error) {
      logger.error('Failed to send password setup email:', error);
      throw new AppError('Failed to send password setup email', 500);
    }
  }
}

export default new EmailService();
