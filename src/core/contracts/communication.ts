/**
 * Your Day Core — Communication & Notification Contract
 * Unifies real-time / polled customer-to-provider messaging and lifecycle alerts.
 */

import { Message, Conversation, Notification } from '../../types';

export interface SendMessagePayload {
  providerId: string;
  businessId: string;
  conversationId: string;
  senderType: 'provider' | 'customer' | 'employee';
  senderId: string;
  senderName: string;
  recipientId: string;
  recipientName: string;
  content: string;
}

export interface DispatchNotificationPayload {
  providerId: string;
  businessId?: string;
  customerId?: string;
  title: string;
  message: string;
  type: 'booking' | 'payment' | 'wedding' | 'system' | 'customer';
  linkTarget?: string;
}

export interface CoreCommunicationContract {
  sendMessage(payload: SendMessagePayload): Promise<Message>;
  getConversationMessages(conversationId: string): Promise<Message[]>;
  getCustomerConversations(customerId: string): Promise<Conversation[]>;
  getBusinessConversations(businessId: string): Promise<Conversation[]>;
  markMessagesAsRead(conversationId: string, readerId: string): Promise<void>;
  dispatchNotification(payload: DispatchNotificationPayload): Promise<Notification>;
  getNotifications(userId: string, isProvider: boolean): Promise<Notification[]>;
  markNotificationAsRead(notificationId: string): Promise<void>;
}
