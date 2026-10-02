import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Provider, Business, Branch, UserRole, PermissionAction, ROLE_PERMISSIONS } from '../types';
import { storage } from '../services/storage';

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
  login: (email: string, password?: string) => boolean;
  logout: () => void;
  selectBusiness: (businessId: string) => void;
  selectBranch: (branchId: string) => void;
  switchUser: (userId: string) => void;
  refreshState: () => void;
  hasPermission: (action: PermissionAction) => boolean;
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
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const refreshState = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  useEffect(() => {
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
      const accessibleBiz =
        user.role === 'owner' || user.role === 'manager'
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
        const allBranches = storage.getBranches(activeBiz.id);
        // If branch manager or employee has restricted branches, filter accordingly
        const accessibleBranches =
          user.role === 'owner' || user.role === 'manager' || user.accessibleBranchIds.includes('all')
            ? allBranches
            : allBranches.filter((br) => user.accessibleBranchIds.includes(br.id));
        setUserBranches(accessibleBranches);

        const savedBranchId = storage.getCurrentBranchId();
        if (
          (savedBranchId === 'all' && (user.role === 'owner' || user.role === 'manager')) ||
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
        setUserBranches([]);
        setCurrentBranchIdState('all');
      }
    } else {
      setCurrentProvider(null);
      setCurrentBusiness(null);
      setUserBusinesses([]);
      setUserBranches([]);
      setCurrentBranchIdState('all');
    }
  }, [refreshTrigger]);

  const selectBusiness = (businessId: string) => {
    if (
      currentUser &&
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
      const allBranches = storage.getBranches(biz.id);
      const accessibleBranches =
        currentUser?.role === 'owner' ||
        currentUser?.role === 'manager' ||
        currentUser?.accessibleBranchIds.includes('all')
          ? allBranches
          : allBranches.filter((br) => currentUser?.accessibleBranchIds.includes(br.id));
      setUserBranches(accessibleBranches);

      const canAccessAll =
        currentUser?.role === 'owner' ||
        currentUser?.role === 'manager' ||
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
    }
  };

  const selectBranch = (branchId: string) => {
    if (
      currentUser &&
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

  const login = (email: string): boolean => {
    const users = storage.getUsers();
    const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (found) {
      storage.setCurrentUserId(found.id);
      refreshState();
      return true;
    }
    return false;
  };

  const logout = () => {
    setCurrentUser(null);
    storage.setCurrentUserId('');
  };

  const hasPermission = (action: PermissionAction): boolean => {
    if (!currentUser) return false;
    const permissions = ROLE_PERMISSIONS[currentUser.role] || [];
    return permissions.includes(action);
  };

  const currentBranch =
    currentBranchId !== 'all'
      ? userBranches.find((b) => b.id === currentBranchId) || null
      : null;

  const currency = currentProvider?.currency || 'ج.م';
  const taxRate = currentProvider?.taxRate ?? 14;
  const isTaxEnabled = currentProvider?.isTaxEnabled ?? true;

  const role = currentUser?.role;

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        currentProvider,
        currentBusiness,
        currentBranchId,
        currentBranch,
        userBusinesses,
        userBranches,
        allUsers,
        isAuthenticated: !!currentUser,
        currency,
        taxRate,
        isTaxEnabled,
        login,
        logout,
        selectBusiness,
        selectBranch,
        switchUser,
        refreshState,
        hasPermission,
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
