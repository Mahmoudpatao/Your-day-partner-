export type BusinessType =
  | 'wedding_hall'
  | 'dresses'
  | 'suits'
  | 'dj'
  | 'cars'
  | 'makeup'
  | 'barber'
  | 'flowers'
  | 'accessories';

export type UserRole =
  | 'owner'
  | 'manager'
  | 'branch_manager'
  | 'accountant'
  | 'employee'
  | 'staff';

export type PermissionAction =
  | 'view_dashboard'
  | 'manage_businesses'
  | 'manage_branches'
  | 'manage_employees'
  | 'view_employees'
  | 'manage_customers'
  | 'view_customers'
  | 'manage_bookings'
  | 'view_bookings'
  | 'manage_invoices'
  | 'view_invoices'
  | 'record_payments'
  | 'view_payments'
  | 'view_reports'
  | 'manage_settings'
  | 'manage_catalog'
  | 'send_messages';

export const ROLE_PERMISSIONS: Record<UserRole, PermissionAction[]> = {
  owner: [
    'view_dashboard',
    'manage_businesses',
    'manage_branches',
    'manage_employees',
    'view_employees',
    'manage_customers',
    'view_customers',
    'manage_bookings',
    'view_bookings',
    'manage_invoices',
    'view_invoices',
    'record_payments',
    'view_payments',
    'view_reports',
    'manage_settings',
    'manage_catalog',
    'send_messages',
  ],
  manager: [
    'view_dashboard',
    'manage_branches',
    'manage_employees',
    'view_employees',
    'manage_customers',
    'view_customers',
    'manage_bookings',
    'view_bookings',
    'manage_invoices',
    'view_invoices',
    'record_payments',
    'view_payments',
    'view_reports',
    'manage_settings',
    'manage_catalog',
    'send_messages',
  ],
  branch_manager: [
    'view_dashboard',
    'view_employees',
    'manage_customers',
    'view_customers',
    'manage_bookings',
    'view_bookings',
    'manage_invoices',
    'view_invoices',
    'record_payments',
    'view_payments',
    'manage_catalog',
    'send_messages',
  ],
  accountant: [
    'view_dashboard',
    'view_customers',
    'view_bookings',
    'manage_invoices',
    'view_invoices',
    'record_payments',
    'view_payments',
    'view_reports',
    'send_messages',
  ],
  employee: [
    'view_dashboard',
    'manage_customers',
    'view_customers',
    'manage_bookings',
    'view_bookings',
    'view_invoices',
    'manage_catalog',
    'send_messages',
  ],
  staff: [
    'view_dashboard',
    'view_customers',
    'view_bookings',
    'send_messages',
  ],
};

export interface User {
  id: string;
  name: string;
  nameEn?: string;
  email: string;
  phone: string;
  avatar?: string;
  role: UserRole;
  providerId: string;
  accessibleBusinessIds: string[]; // Businesses this user can access
  accessibleBranchIds: string[];   // 'all' or specific branch IDs
  createdAt: string;
}

export interface InvoiceSettings {
  prefix: string;
  footerNotes: string;
  paymentTermsDays: number;
  showTaxBreakdown: boolean;
}

export interface Provider {
  id: string;
  name: string;
  legalName: string;
  commercialRegistrationNumber: string; // رقم السجل التجاري
  taxRegistrationNumber: string;        // رقم التسجيل الضريبي (مصلحة الضرائب المصرية)
  country: string;                      // 'EG'
  currency: string;                     // default: 'EGP' / 'ج.م'
  taxRate: number;                      // Configurable tax percentage, e.g. 14 for Egyptian VAT or 0
  isTaxEnabled: boolean;                // Toggle tax application
  invoiceSettings: InvoiceSettings;
  email: string;
  phone: string;
  logo?: string;
  website?: string;
  city: string;
  address: string;
  status: 'active' | 'pending' | 'suspended';
  createdAt: string;
}

export interface Business {
  id: string;
  providerId: string;
  name: string;
  nameEn: string;
  type: BusinessType;
  licenseNumber: string;
  phone: string;
  email: string;
  logo?: string;
  coverImage?: string;
  status: 'active' | 'inactive';
  description?: string;
  branchesCount: number;
  createdAt: string;
}

export interface Branch {
  id: string;
  businessId: string;
  providerId: string;
  name: string;
  nameEn: string;
  code: string;
  city: string;
  address: string;
  phone: string;
  managerEmployeeId?: string;
  isActive: boolean;
  capacity?: number;
  createdAt: string;
}

export interface Employee {
  id: string;
  providerId: string;
  businessId: string;
  branchId: string;
  name: string;
  role: UserRole;
  email: string;
  phone: string;
  nationalId?: string; // الرقم القومي
  joinDate: string;
  salary?: number;
  status: 'active' | 'on_leave' | 'inactive';
  avatar?: string;
}

export interface Customer {
  id: string;
  providerId: string;
  name: string;
  phone: string;
  email?: string;
  nationalId?: string; // الرقم القومي للعميل / العريس
  city: string;
  address?: string;
  totalBookings: number;
  totalSpent: number;
  notes?: string;
  weddingDate?: string;
  groomName?: string;
  brideName?: string;
  createdAt: string;
}

export interface Wedding {
  id: string;
  providerId: string;
  customerId: string;
  groomName: string;
  brideName: string;
  weddingDate: string; // YYYY-MM-DD
  weddingTime?: string;
  venueName?: string;
  city: string;
  guestCount?: number;
  budget?: number;
  notes?: string;
  status: 'upcoming' | 'in_progress' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface Service {
  id: string;
  businessId: string;
  branchId?: string; // empty means all branches
  name: string;
  category: string;
  durationMinutes?: number;
  price: number;
  description: string;
  isAvailable: boolean;
  businessType: BusinessType;
}

export interface Product {
  id: string;
  businessId: string;
  branchId?: string;
  sku: string;
  name: string;
  category: string;
  costPrice: number;
  rentalPrice?: number;
  salePrice?: number;
  stockQuantity: number;
  availableQuantity: number;
  condition: 'new' | 'excellent' | 'good' | 'maintenance';
  status: 'available' | 'rented' | 'reserved' | 'out_of_stock';
  businessType: BusinessType;
}

export type BookingStatus = 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'partial' | 'paid' | 'refunded';

export interface Booking {
  id: string;
  bookingNumber: string;
  providerId: string;
  businessId: string;
  branchId: string;
  customerId: string;
  weddingId?: string;
  serviceIds: string[];
  productIds?: string[];
  bookingDate: string; // creation or agreement date
  eventDate: string;   // date of service / wedding
  startTime?: string;
  endTime?: string;
  totalAmount: number;
  depositAmount: number;
  paidAmount: number;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  notes?: string;
  createdAt: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  type: 'service' | 'product' | 'custom';
  itemId?: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export type InvoiceStatus = 'draft' | 'issued' | 'paid' | 'partially_paid' | 'overdue' | 'cancelled';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  providerId: string;
  businessId: string;
  branchId: string;
  customerId: string;
  bookingId?: string;
  issueDate: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotal: number;
  taxRateApplied: number; // Configurable tax rate at time of issuance (e.g. 14% or 0%)
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  paidAmount: number;
  status: InvoiceStatus;
  currency: string;       // Default 'EGP'
  notes?: string;
  createdAt: string;
}

// Configurable Payment Methods for Egypt & International (Cash, Card, Bank Transfer, InstaPay/Mobile Wallets, Cheques)
export type PaymentMethod =
  | 'cash'
  | 'card'
  | 'bank_transfer'
  | 'electronic_wallet' // InstaPay, Vodafone Cash, Orange Money, etc.
  | 'cheque'
  | 'other';

export interface Payment {
  id: string;
  paymentNumber: string;
  providerId: string;
  businessId: string;
  branchId: string;
  invoiceId?: string;
  bookingId?: string;
  customerId: string;
  amount: number;
  currency: string; // Default 'EGP'
  paymentMethod: PaymentMethod;
  paymentProviderName?: string; // Optional gateway or bank name (e.g. 'InstaPay', 'CIB', 'Fawry', 'Banque Misr')
  transactionRef?: string;
  paymentDate: string;
  recordedByEmployeeId: string;
  notes?: string;
  status: 'successful' | 'pending' | 'refunded';
}

export interface Message {
  id: string;
  providerId: string;
  businessId: string;
  conversationId: string;
  senderType: 'provider' | 'customer' | 'employee';
  senderId: string;
  senderName: string;
  recipientId: string;
  recipientName: string;
  content: string;
  timestamp: string;
  isRead: boolean;
}

export interface Conversation {
  id: string;
  customerId?: string;
  customerName: string;
  businessId: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  avatar?: string;
}

export interface Notification {
  id: string;
  providerId: string;
  businessId?: string;
  title: string;
  message: string;
  type: 'booking' | 'payment' | 'wedding' | 'system' | 'customer';
  isRead: boolean;
  timestamp: string;
  linkTarget?: string;
}
