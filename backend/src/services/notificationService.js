import { Notification } from '../models/index.js';
import logger from '../utils/logger.js';

class NotificationService {
  /**
   * Create a new notification
   */
  async createNotification({ userId, type, title, message, data = {} }) {
    try {
      const notification = await Notification.create({
        userId,
        type,
        title,
        message,
        data,
      });

      logger.info(`Notification created for user ${userId}: ${type}`);
      return notification;
    } catch (error) {
      logger.error('Error creating notification:', error);
      throw error;
    }
  }

  /**
   * Create violation detected notification
   */
  async notifyViolationDetected(userId, violationData) {
    return this.createNotification({
      userId,
      type: 'violation_detected',
      title: 'Traffic Violation Detected',
      message: `A ${violationData.violationType.replace(/_/g, ' ')} violation was detected for vehicle ${violationData.vehicleNumber}.`,
      data: {
        violationId: violationData.violationId,
        vehicleNumber: violationData.vehicleNumber,
        location: violationData.location,
      },
    });
  }

  /**
   * Create challan issued notification
   */
  async notifyChallanIssued(userId, challanData) {
    return this.createNotification({
      userId,
      type: 'challan_issued',
      title: 'Challan Issued',
      message: `A challan of ₹${challanData.fineAmount} has been issued for violation #${challanData.challanNumber}.`,
      data: {
        violationId: challanData.violationId,
        challanNumber: challanData.challanNumber,
        fineAmount: challanData.fineAmount,
      },
    });
  }

  /**
   * Create payment received notification
   */
  async notifyPaymentReceived(userId, paymentData) {
    return this.createNotification({
      userId,
      type: 'payment_received',
      title: 'Payment Received',
      message: `Your payment of ₹${paymentData.amount} has been received successfully.`,
      data: {
        paymentId: paymentData.paymentId,
        violationId: paymentData.violationId,
        amount: paymentData.amount,
        receiptNumber: paymentData.receiptNumber,
      },
    });
  }

  /**
   * Create payment reminder notification
   */
  async notifyPaymentReminder(userId, reminderData) {
    return this.createNotification({
      userId,
      type: 'payment_reminder',
      title: 'Payment Reminder',
      message: `Your payment of ₹${reminderData.fineAmount} is due on ${new Date(reminderData.dueDate).toLocaleDateString()}.`,
      data: {
        violationId: reminderData.violationId,
        challanNumber: reminderData.challanNumber,
        fineAmount: reminderData.fineAmount,
        dueDate: reminderData.dueDate,
      },
    });
  }

  /**
   * Create dispute filed notification
   */
  async notifyDisputeFiled(userId, disputeData) {
    return this.createNotification({
      userId,
      type: 'dispute_filed',
      title: 'Dispute Filed Successfully',
      message: `Your dispute for violation #${disputeData.challanNumber} has been filed and is under review.`,
      data: {
        disputeId: disputeData.disputeId,
        violationId: disputeData.violationId,
        challanNumber: disputeData.challanNumber,
      },
    });
  }

  /**
   * Create dispute resolved notification
   */
  async notifyDisputeResolved(userId, disputeData) {
    return this.createNotification({
      userId,
      type: 'dispute_resolved',
      title: `Dispute ${disputeData.status === 'approved' ? 'Approved' : 'Rejected'}`,
      message: `Your dispute for violation #${disputeData.challanNumber} has been ${disputeData.status}.`,
      data: {
        disputeId: disputeData.disputeId,
        violationId: disputeData.violationId,
        challanNumber: disputeData.challanNumber,
        status: disputeData.status,
      },
    });
  }

  /**
   * Create account locked notification
   */
  async notifyAccountLocked(userId, lockData) {
    return this.createNotification({
      userId,
      type: 'account_locked',
      title: 'Account Locked',
      message: `Your account has been locked due to ${lockData.reason}. It will be unlocked automatically in ${lockData.duration}.`,
      data: lockData,
    });
  }

  /**
   * Create system alert notification
   */
  async notifySystemAlert(userId, alertData) {
    return this.createNotification({
      userId,
      type: 'system_alert',
      title: alertData.title || 'System Alert',
      message: alertData.message,
      data: alertData.data || {},
    });
  }
}

export default new NotificationService();
