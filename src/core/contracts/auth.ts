/**
 * Your Day Core — Identity & Authentication Contract
 * Defines canonical identity models, user classifications, and authentication boundaries
 * bridging Customer App (Bride & Groom), Provider Staff ERP, and Platform Admin.
 */

import { UserRole, PlatformRole, PermissionAction } from '../../types';

export type CoreUserType = 'customer' | 'provider_staff' | 'platform_admin';

export interface CoreAuthCredentials {
  phone: string;
  otpCode?: string;
  password?: string;
  nationalId?: string;
}

export interface CoreCustomerProfile {
  id: string;
  phone: string;
  name: string;
  email?: string;
  city: string;
  weddingDate?: string;
  role: 'customer';
  groomName?: string;
  brideName?: string;
  budget?: number;
  partnerPhone?: string;
  createdAt: string;
}

export interface CoreProviderStaffProfile {
  id: string;
  phone: string;
  name: string;
  email: string;
  role: UserRole;
  providerId: string;
  accessibleBusinessIds: string[];
  accessibleBranchIds: string[];
  permissions: PermissionAction[];
  createdAt: string;
}

export interface CorePlatformAdminProfile {
  id: string;
  phone: string;
  name: string;
  email: string;
  role: PlatformRole;
  permissions: PermissionAction[];
  createdAt: string;
}

export type CoreUnifiedProfile =
  | { userType: 'customer'; profile: CoreCustomerProfile }
  | { userType: 'provider_staff'; profile: CoreProviderStaffProfile }
  | { userType: 'platform_admin'; profile: CorePlatformAdminProfile };

export interface CoreSession {
  sessionId: string;
  userId: string;
  userType: CoreUserType;
  primaryRole: string;
  displayName: string;
  phone: string;
  providerId?: string;
  businessId?: string;
  branchId?: string;
  token: string;
  issuedAt: string;
  expiresAt: string;
}

export interface CoreAuthContract {
  loginWithPhone(phone: string, otpCode: string): Promise<CoreSession>;
  loginStaff(emailOrPhone: string, passwordHash: string): Promise<CoreSession>;
  loginPlatformAdmin(email: string, passwordHash: string): Promise<CoreSession>;
  verifySession(token: string): Promise<CoreUnifiedProfile | null>;
  logout(sessionId: string): Promise<void>;
  registerCustomer(payload: {
    name: string;
    phone: string;
    city: string;
    weddingDate?: string;
    groomName?: string;
    brideName?: string;
  }): Promise<CoreCustomerProfile>;
}
