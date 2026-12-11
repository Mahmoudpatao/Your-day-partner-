import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  User,
  Provider,
  Business,
  Branch,
  UserRole,
  PermissionAction,
  ROLE_PERMISSIONS,
  BusinessSubscription,
  SubscriptionPlan,
  SubscriptionStatus,
  MarketplaceConnectionStatus,
  isPlatformRole,
} from '../types';
import { storage } from '../services/storage';
import { subscriptionStorage } from '../services/subscriptionStorage';
import { isCoreHttpMode, coreHttpGateway, coreSessionStore } from '../core';
import { syncFromCore } from '../core/sync/coreDataSync';
import { translateCorePermissions } from '../core/auth/permissions';
import type { CoreSessionUser } from '../core/http/sessionStore';
import { CoreError } from '../core/http/errors';

interface AuthContextType {
  currentUser: User | null;
  currentProvider: Provider | null;
  currentBusiness: Business | null;
  currentBranchId: string; // 'all' or branch ID
  currentBranch: Branch | null;
  userBusinesses: Business[];
  userBranches: Branch[];
  allUsers: User[];
  isAuthenticated: boolean;
  currency: string;
  taxRate: number;
  isTaxEnabled: boolean;
  // SaaS Subscription Context
  currentSubscription: BusinessSubscription | null;
  effectiveSubscriptionStatus: SubscriptionStatus;
  currentPlan: SubscriptionPlan | null;
  remainingTrialDays: number;
  daysUntilRenewal: number;
  isTrial: boolean;
  isSubscriptionActive: boolean;
  isSubscriptionExpired: boolean;
  marketplaceStatus: MarketplaceConnectionStatus;
  updateMarketplaceConnection: (status: MarketplaceConnectionStatus) => void;
  refreshSubscription: () => void;
  /**
   * Authenticate. In `local` mode this resolves against the seeded browser
   * store with no credential check (unchanged legacy behaviour). In `http`
   * mode it performs POST /auth/staff/login against Core.
   *
   * The password is never retained by this context — it is passed straight to
   * the HTTP layer and discarded.
   */
  login: (email: string, password?: string) => Promise<boolean>;
  /** True when the ERP is a client of the real Core service. */
  isCoreHttpMode: boolean;
  /** False while the boot session restore is still running. */
  bootResolved: boolean;
  /** Set when the last login attempt failed, for screens to render. */
  lastAuthError: CoreError | null;
  clearAuthError: () => void;
  logout: () => void;
  selectBusiness: (businessId: string) => void;
  selectBranch: (branchId: string) => void;
  switchUser: (userId: string) => void;
  refreshState: () => void;
  hasPermission: (action: PermissionAction) => boolean;
  isPlatformAdmin: boolean;
  isPlatformUser: boolean;
  isOwner: boolean;
  isManager: boolean;
  isBranchManager: boolean;
  isAccountant: boolean;
  isEmployee: boolean;
  isStaff: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentProvider, setCurrentProvider] = useState<Provider | null>(null);
  const [currentBusiness, setCurrentBusiness] = useState<Business | null>(null);
  const [currentBranchId, setCurrentBranchIdState] = useState<string>('all');
  const [userBusinesses, setUserBusinesses] = useState<Business[]>([]);
  const [userBranches, setUserBranches] = useState<Branch[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [currentSubscription, setCurrentSubscription] = useState<BusinessSubscription | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [lastAuthError, setLastAuthError] = useState<CoreError | null>(null);
  /** False until the boot session restore has finished, so no screen paints early. */
  const [bootResolved, setBootResolved] = useState(!isCoreHttpMode);
  /**
   * In http mode the authoritative identity and permission set come from Core,
   * not from the seeded browser store. These two hold that Core-derived state.
   */
  const [injectedUser, setInjectedUser] = useState<User | null>(null);
  const [injectedPermissions, setInjectedPermissions] = useState<string[]>([]);

  const refreshState = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  const refreshSubscription = () => {
    if (currentBusiness) {
      const sub = subscriptionStorage.getSubscriptionByBusinessId(currentBusiness.id);
      setCurrentSubscription(sub || null);
    }
  };

  useEffect(() => {
    // In http mode identity comes from Core (see applyCoreSession); the seeded
    // browser store must not override it.
    if (isCoreHttpMode) {
      if (!injectedUser) {
        setCurrentUser(null);
        setCurrentProvider(null);
        setCurrentBusiness(null);
        setCurrentSubscription(null);
        setUserBusinesses([]);
        setUserBranches([]);
        setCurrentBranchIdState('all');
      }
      return;
    }

    const users = storage.getUsers();
    setAllUsers(users);

    const savedUserId = storage.getCurrentUserId();
    const user = users.find((u) => u.id === savedUserId) || users[0] || null;
    setCurrentUser(user);

    if (user) {
      const provider = storage.getProviderById(user.providerId) || null;
      setCurrentProvider(provider);

      // businesses accessible to user based on role & assigned list
      const allBiz = storage.getBusinesses(user.providerId);
      const isFullAdmin = isPlatformRole(user.role) || user.role === 'owner' || user.role === 'manager';
      const accessibleBiz = isFullAdmin
        ? allBiz
        : allBiz.filter((b) => user.accessibleBusinessIds.includes(b.id));
      setUserBusinesses(accessibleBiz);

      // select current business
      const savedBizId = storage.getCurrentBusinessId();
      let activeBiz = accessibleBiz.find((b) => b.id === savedBizId);
      if (!activeBiz && accessibleBiz.length > 0) {
        activeBiz = accessibleBiz[0];
        storage.setCurrentBusinessId(activeBiz.id);
      }
      setCurrentBusiness(activeBiz || null);

      if (activeBiz) {
        // Resolve subscription for active business
        let sub = subscriptionStorage.getSubscriptionByBusinessId(activeBiz.id);
        if (!sub) {
          sub = subscriptionStorage.createTrialSubscription({
            businessId: activeBiz.id,
            providerId: activeBiz.providerId,
          });
        }
        setCurrentSubscription(sub || null);

        const allBranches = storage.getBranches(activeBiz.id);
        // If branch manager or employee has restricted branches, filter accordingly
        const accessibleBranches =
          isFullAdmin || user.accessibleBranchIds.includes('all')
            ? allBranches
            : allBranches.filter((br) => user.accessibleBranchIds.includes(br.id));
        setUserBranches(accessibleBranches);

        const savedBranchId = storage.getCurrentBranchId();
        if (
          (savedBranchId === 'all' && isFullAdmin) ||
          accessibleBranches.some((br) => br.id === savedBranchId)
        ) {
          setCurrentBranchIdState(savedBranchId);
        } else if (accessibleBranches.length > 0) {
          const defaultBranch = accessibleBranches[0].id;
          setCurrentBranchIdState(defaultBranch);
          storage.setCurrentBranchId(defaultBranch);
        } else {
          setCurrentBranchIdState('all');
          storage.setCurrentBranchId('all');
        }
      } else {
        setCurrentSubscription(null);
        setUserBranches([]);
        setCurrentBranchIdState('all');
      }
    } else {
      setCurrentProvider(null);
      setCurrentBusiness(null);
      setCurrentSubscription(null);
      setUserBusinesses([]);
      setUserBranches([]);
      setCurrentBranchIdState('all');
    }
  }, [refreshTrigger, injectedUser]);

  const selectBusiness = (businessId: string) => {
    if (
      currentUser &&
      !isPlatformRole(currentUser.role) &&
      currentUser.role !== 'owner' &&
      currentUser.role !== 'manager' &&
      !currentUser.accessibleBusinessIds.includes(businessId)
    ) {
      console.warn(`User ${currentUser.id} is not permitted to access business ${businessId}`);
      return;
    }

    storage.setCurrentBusinessId(businessId);
    const biz = userBusinesses.find((b) => b.id === businessId) || null;
    setCurrentBusiness(biz);

    if (biz) {
      // Immediately switch subscription context to the new business
      let sub = subscriptionStorage.getSubscriptionByBusinessId(biz.id);
      if (!sub) {
        sub = subscriptionStorage.createTrialSubscription({
          businessId: biz.id,
          providerId: biz.providerId,
        });
      }
      setCurrentSubscription(sub || null);

      const allBranches = storage.getBranches(biz.id);
      const isFullAdmin =
        isPlatformRole(currentUser?.role) ||
        currentUser?.role === 'owner' ||
        currentUser?.role === 'manager';

      const accessibleBranches =
        isFullAdmin ||
        currentUser?.accessibleBranchIds.includes('all')
          ? allBranches
          : allBranches.filter((br) => currentUser?.accessibleBranchIds.includes(br.id));
      setUserBranches(accessibleBranches);

      const canAccessAll =
        isFullAdmin ||
        currentUser?.accessibleBranchIds.includes('all');

      if (canAccessAll) {
        storage.setCurrentBranchId('all');
        setCurrentBranchIdState('all');
      } else if (accessibleBranches.length > 0) {
        storage.setCurrentBranchId(accessibleBranches[0].id);
        setCurrentBranchIdState(accessibleBranches[0].id);
      } else {
        storage.setCurrentBranchId('none');
        setCurrentBranchIdState('none');
      }
    } else {
      setCurrentSubscription(null);
    }
  };

  const selectBranch = (branchId: string) => {
    if (
      currentUser &&
      !isPlatformRole(currentUser.role) &&
      currentUser.role !== 'owner' &&
      currentUser.role !== 'manager' &&
      !currentUser.accessibleBranchIds.includes('all')
    ) {
      if (branchId === 'all' || !currentUser.accessibleBranchIds.includes(branchId)) {
        console.warn(`User ${currentUser.id} is not permitted to access branch ${branchId}`);
        return;
      }
    }

    storage.setCurrentBranchId(branchId);
    setCurrentBranchIdState(branchId);
  };

  const switchUser = (userId: string) => {
    storage.setCurrentUserId(userId);
    refreshState();
  };

  /**
   * Local (legacy) login: resolves an email against the seeded browser store.
   * Deliberately unchanged so existing behaviour and tests hold.
   */
  const loginLocal = (email: string): boolean => {
    const users = storage.getUsers();
    const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (found) {
      storage.setCurrentUserId(found.id);
      refreshState();
      return true;
    }
    return false;
  };

  const clearAuthError = () => setLastAuthError(null);

  /**
   * Project a Core session user onto the ERP's local `User` shape so that the
   * ~15 screens consuming `currentUser` keep working untouched.
   *
   * Only fields the ERP actually reads are derived. Permissions come from Core
   * and are surfaced through `hasPermission` via `corePermissions`.
   */
  const applyCoreSession = (user: CoreSessionUser) => {
    const providerId = user.providerId ?? '';
    const businessId = user.businessId;
    const branches = providerId ? storage.getBranches(businessId ?? '') : [];

    const projected: User = {
      id: user.userId,
      name: user.displayName,
      email: '',
      phone: user.phone,
      role: user.primaryRole as UserRole,
      providerId,
      accessibleBusinessIds: businessId ? [businessId] : [],
      accessibleBranchIds: user.branchId ? [user.branchId] : branches.map((b) => b.id),
      createdAt: new Date().toISOString(),
    };

    // Business/branch scoping is driven by Core's answer, not the seeded store.
    if (businessId) storage.setCurrentBusinessId(businessId);
    if (user.branchId) storage.setCurrentBranchId(user.branchId);
    storage.setCurrentUserId(user.userId);

    setInjectedUser(projected);
    setInjectedPermissions(user.permissions ?? []);
    refreshState();
  };

  /**
   * Boot: restore a session from the tab-scoped refresh token, then fill the
   * cache from Core.
   *
   * Runs once. Without this a page refresh drops the in-memory access token and
   * the user lands on the login screen with every list empty — which is exactly
   * the "booking disappears after reload" symptom.
   */
  useEffect(() => {
    if (!isCoreHttpMode || !coreHttpGateway) return;
    let cancelled = false;

    (async () => {
      const user = await coreHttpGateway.restoreSession();
      if (cancelled) return;

      if (user) {
        applyCoreSession(user);
        try {
          await syncFromCore();
        } catch (err) {
          // Session is valid; only the snapshot failed. Screens surface their
          // own retry state, and the cache is intentionally left as-is.
          console.warn('[core-sync] boot sync failed', err);
        }
      }
      setBootResolved(true);
    })();

    return () => {
      cancelled = true;
    };
  }, []);


  const login = async (email: string, password?: string): Promise<boolean> => {
    setLastAuthError(null);

    if (!isCoreHttpMode) {
      // Unchanged local behaviour. No credential is checked here because this
      // mode has no server; it is a development/demo store.
      return loginLocal(email);
    }

    if (!coreHttpGateway) {
      setLastAuthError(
        new CoreError({
          code: 'CONFIG_ERROR',
          behavior: 'fatal',
          messageAr: 'لم يتم تهيئة اتصال خدمة Core بشكل صحيح.',
        })
      );
      return false;
    }

    try {
      // `password` is forwarded and immediately dropped. It is never stored in
      // state, never logged, and never placed in a URL.
      const user = await coreHttpGateway.loginStaff(email, password ?? '');
      applyCoreSession(user);

      // Populate the cache from Core before the first list render, so screens
      // never paint the seeded browser store as if it were Core's data. A sync
      // failure must not fail the login: the user is authenticated, and the
      // screens will show their "could not refresh" state instead.
      try {
        await syncFromCore();
      } catch (syncErr) {
        console.warn('[core-sync] initial sync after login failed', syncErr);
      }
      return true;
    } catch (err) {
      const classified =
        err instanceof CoreError
          ? err
          : new CoreError({
              code: 'SERVER_ERROR',
              behavior: 'retry_same_key',
              messageAr: 'تعذّر إكمال تسجيل الدخول. يرجى المحاولة مرة أخرى.',
              retryable: true,
            });
      setLastAuthError(classified);
      return false;
    }
  };

  const logout = () => {
    setCurrentUser(null);
    setInjectedUser(null);
    setInjectedPermissions([]);
    setLastAuthError(null);
    coreSessionStore?.clear();
    storage.setCurrentUserId('');
  };

  /** The ERP action set derived from Core's issued permissions (http mode). */
  const coreActionSet = React.useMemo(
    () => translateCorePermissions(injectedPermissions),
    [injectedPermissions]
  );

  /**
   * Can the current user perform this ERP action?
   *
   * http mode: Core issues nine names (`bookings.read`, `invoices.write`, …) and
   * the ERP asks for 143 invented ones (`view_dashboard`, `dress.edit`, …).
   * `translateCorePermissions` is the only mapping between them — without it
   * every invented name was false against a real session, so the dashboard
   * itself answered "Access Denied" immediately after a successful login.
   *
   * The translation is one-way: it can only reveal actions covered by what Core
   * issued, never grant a Core permission the server withheld. It is still never
   * unioned with ROLE_PERMISSIONS, which would bypass Core entirely.
   *
   * local mode: unchanged — the ERP's own matrix, verbatim.
   */
  const hasPermission = (action: PermissionAction): boolean => {
    if (isCoreHttpMode) return coreActionSet.has(action);

    if (!currentUser) return false;
    const permissions = ROLE_PERMISSIONS[currentUser.role] || [];
    return permissions.includes(action);
  };

  // Effective identity exposed to every consumer. In http mode this is the
  // Core-derived user; in local mode it is the state set by the effect above.
  const effectiveUser = isCoreHttpMode ? injectedUser : currentUser;

  const currentBranch =
    currentBranchId !== 'all'
      ? userBranches.find((b) => b.id === currentBranchId) || null
      : null;

  const currency = currentProvider?.currency || 'ج.م';
  const taxRate = currentProvider?.taxRate ?? 14;
  const isTaxEnabled = currentProvider?.isTaxEnabled ?? true;

  const role = currentUser?.role;

  // Subscription computed state
  const effectiveSubscriptionStatus: SubscriptionStatus = currentSubscription
    ? subscriptionStorage.getEffectiveSubscriptionStatus(currentSubscription)
    : 'expired';

  const currentPlan = currentSubscription
    ? subscriptionStorage.getPlanById(currentSubscription.planId) || null
    : null;

  const remainingTrialDays = currentSubscription
    ? subscriptionStorage.getRemainingTrialDays(currentSubscription)
    : 0;

  const daysUntilRenewal = currentSubscription
    ? subscriptionStorage.getDaysUntilRenewal(currentSubscription)
    : 0;

  const updateMarketplaceConnection = (status: MarketplaceConnectionStatus) => {
    if (!currentBusiness) return;
    const updated = subscriptionStorage.setMarketplaceConnection(
      currentBusiness.id,
      status,
      currentUser?.id
    );
    setCurrentSubscription(updated);
    refreshState();
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser: effectiveUser,
        isCoreHttpMode,
        bootResolved,
        lastAuthError,
        clearAuthError,
        currentProvider,
        currentBusiness,
        currentBranchId,
        currentBranch,
        userBusinesses,
        userBranches,
        allUsers,
        isAuthenticated: !!effectiveUser,
        currency,
        taxRate,
        isTaxEnabled,
        // SaaS Subscription
        currentSubscription,
        effectiveSubscriptionStatus,
        currentPlan,
        remainingTrialDays,
        daysUntilRenewal,
        isTrial: effectiveSubscriptionStatus === 'trial',
        isSubscriptionActive: effectiveSubscriptionStatus === 'active',
        isSubscriptionExpired: effectiveSubscriptionStatus === 'expired',
        marketplaceStatus: currentSubscription?.marketplaceConnectionStatus || 'not_connected',
        updateMarketplaceConnection,
        refreshSubscription,
        login,
        logout,
        selectBusiness,
        selectBranch,
        switchUser,
        refreshState,
        hasPermission,
        isPlatformAdmin: role === 'platform_super_admin' || role === 'platform_admin',
        isPlatformUser: isPlatformRole(role),
        isOwner: role === 'owner',
        isManager: role === 'manager' || role === 'owner',
        isBranchManager: role === 'branch_manager',
        isAccountant: role === 'accountant',
        isEmployee: role === 'employee',
        isStaff: role === 'staff',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
