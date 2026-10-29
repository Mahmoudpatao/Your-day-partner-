import React, { useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Building2,
  Users,
  CalendarCheck,
  CreditCard,
  Layers,
  Search,
  Lock,
  ArrowRight,
  LogOut,
  Sparkles,
  AlertTriangle,
  Flame,
  Store,
  ChevronDown,
  Activity,
  Sliders,
  FileText,
  Eye,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { isPlatformRole, UserRole, User } from '../../../types';
import { storage } from '../../../services/storage';
import { platformSecurityService } from '../services/platformSecurityService';
import { platformSettingsService } from '../services/platformSettingsService';

// Sub views
import { OverviewView } from './views/OverviewView';
import { IdentityView } from './views/IdentityView';
import { OrganizationsView } from './views/OrganizationsView';
import { OperationsView } from './views/OperationsView';
import { PlatformControlView } from './views/PlatformControlView';
import { FinanceView } from './views/FinanceView';
import { SecurityView } from './views/SecurityView';
import { SystemView } from './views/SystemView';

interface CommandCenterShellProps {
  onReturnToProviderERP?: () => void;
}

export const CommandCenterShell: React.FC<CommandCenterShellProps> = ({ onReturnToProviderERP }) => {
  const { currentUser, switchUser, refreshState, logout } = useAuth();
  const [currentSection, setCurrentSection] = useState<string>('overview');
  const [globalSearchTerm, setGlobalSearchTerm] = useState('');
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showUserSwitcher, setShowUserSwitcher] = useState(false);
  const [refreshCounter, setRefreshCounter] = useState(0);

  const handleRefresh = () => {
    setRefreshCounter((p) => p + 1);
    refreshState();
  };

  // 1. Strict Route Protection (Section 37)
  const isAuthorizedPlatformUser = currentUser && isPlatformRole(currentUser.role);

  if (!isAuthorizedPlatformUser) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6 text-right font-['Cairo',sans-serif]">
        <div className="bg-white border border-rose-200 rounded-[16px] p-8 max-w-lg w-full text-center shadow-lg space-y-4">
          <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#1E293B]">غير مصرح بالوصول — مركز قيادة المنصة (403 Forbidden)</h2>
            <p className="text-xs text-[#64748B] mt-2 leading-relaxed">
              حسابك الحالي (<strong className="text-[#1E293B]">{currentUser?.name || 'غير مسجل'}</strong>) مسجل بدور (<strong className="text-[#582F8E]">{currentUser?.role || 'staff'}</strong>) وهو دور تابع لمزودي الخدمة (Data Plane). مركز القيادة (Command Center) مخصص حصرياً لإدارة منصة Your Day المركزية.
            </p>
          </div>
          <div className="pt-2 flex items-center justify-center gap-3">
            {onReturnToProviderERP && (
              <button
                onClick={onReturnToProviderERP}
                className="px-5 py-2.5 bg-[#582F8E] text-white rounded-[10px] text-xs font-bold hover:bg-[#482476] transition shadow-xs"
              >
                العودة لمساحة عمل المزود (Provider ERP)
              </button>
            )}
            <button
              onClick={() => {
                // Switch back to super admin for testing demo
                storage.setCurrentUserId('usr_admin_platform');
                handleRefresh();
              }}
              className="px-4 py-2 border border-[#E2E8F0] rounded-[10px] text-xs font-semibold text-[#1E293B] hover:bg-slate-50 transition"
            >
              التبديل لحساب السوبر أدمن (تجريبي)
            </button>
          </div>
        </div>
      </div>
    );
  }

  const impersonationState = platformSecurityService.getImpersonationState();
  const maintenanceMode = platformSettingsService.getMaintenanceMode();
  const allUsers = storage.getUsers();

  // Search results
  const searchResults = (() => {
    if (!globalSearchTerm.trim()) return [];
    const q = globalSearchTerm.toLowerCase();
    const results: { type: string; title: string; subtitle: string; targetTab: string }[] = [];

    // Search Users
    storage.getUsers().forEach((u) => {
      if (u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)) {
        results.push({ type: 'مستخدم', title: u.name, subtitle: `${u.role} • ${u.email}`, targetTab: 'identity' });
      }
    });

    // Search Businesses
    storage.getBusinesses().forEach((b) => {
      if (b.name.toLowerCase().includes(q) || b.type.toLowerCase().includes(q)) {
        results.push({ type: 'منشأة', title: b.name, subtitle: `${b.type} • س.ت: ${b.licenseNumber}`, targetTab: 'organizations' });
      }
    });

    // Search Bookings
    storage.getBookings().forEach((bk) => {
      if (bk.bookingNumber.toLowerCase().includes(q)) {
        results.push({ type: 'حجز', title: bk.bookingNumber, subtitle: `${bk.eventDate} • ${bk.totalAmount} ج.م`, targetTab: 'operations' });
      }
    });

    // Search Invoices
    storage.getInvoices().forEach((inv) => {
      if (inv.invoiceNumber.toLowerCase().includes(q)) {
        results.push({ type: 'فاتورة', title: inv.invoiceNumber, subtitle: `${inv.totalAmount} ج.م • ${inv.status}`, targetTab: 'finance' });
      }
    });

    return results.slice(0, 10);
  })();

  const navItems = [
    { id: 'overview', label: 'نظرة عامة', icon: Activity, desc: 'لوحة القيادة والمؤشرات العامة' },
    { id: 'identity', label: 'الهوية والمستخدمين', icon: Users, desc: 'المستخدمين، الموظفين، الأدوار، الجلسات' },
    { id: 'organizations', label: 'المؤسسات والشركات', icon: Building2, desc: 'المزودين، الأنشطة، الفروع التشغيلية' },
    { id: 'operations', label: 'العمليات التشغيلية', icon: CalendarCheck, desc: 'الحجوزات، العملاء، المخزون' },
    { id: 'platform', label: 'المنصة والاشتراكات', icon: Layers, desc: 'اشتراكات SaaS، الموديولات، رايات الخصائص' },
    { id: 'finance', label: 'المالية والتقارير', icon: CreditCard, desc: 'الفواتير، سندات القبض، الضرائب المصرية' },
    { id: 'security', label: 'الأمان والتدقيق', icon: ShieldCheck, desc: 'سجل التدقيق الأمني، مركز الأمان، الطوارئ' },
    { id: 'system', label: 'صحة النظام والإعدادات', icon: Sliders, desc: 'فاحص النزاهة، إعدادات المنصة، الصيانة' },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-['Cairo',sans-serif] text-right" dir="rtl">
      {/* Top Header Bar */}
      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-40 px-6 py-3 shadow-2xs">
        <div className="flex items-center justify-between gap-4">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[10px] bg-gradient-to-tr from-[#582F8E] to-[#7C43C7] text-white flex items-center justify-center font-black text-sm shadow-xs">
              YD
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-[#1E293B]">مركز القيادة والتحكم</h1>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-purple-100 text-[#582F8E]">
                  COMMAND CENTER
                </span>
              </div>
              <p className="text-[11px] text-[#64748B]">Your Day Platform Control Plane</p>
            </div>
          </div>

          {/* Search Trigger */}
          <div className="hidden md:flex items-center flex-1 max-w-md mx-6">
            <button
              onClick={() => setShowSearchModal(true)}
              className="w-full flex items-center justify-between px-3.5 py-1.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[10px] text-xs text-[#64748B] hover:border-[#582F8E] transition"
            >
              <div className="flex items-center gap-2">
                <Search className="w-3.5 h-3.5" />
                <span>بحث في كافة الكيانات والمنشآت والفواتير...</span>
              </div>
              <span className="text-[10px] bg-slate-200 px-1.5 py-0.5 rounded font-mono">⌘K</span>
            </button>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-3">
            {onReturnToProviderERP && (
              <button
                onClick={onReturnToProviderERP}
                className="px-3.5 py-1.5 bg-[#F3EAFA] text-[#582F8E] font-bold text-xs rounded-[10px] hover:bg-purple-100 transition flex items-center gap-1.5"
              >
                <span>مساحة عمل المزود</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            {/* User Switcher Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowUserSwitcher(!showUserSwitcher)}
                className="flex items-center gap-2 px-3 py-1.5 border border-[#E2E8F0] rounded-[10px] bg-white hover:bg-slate-50 transition text-xs"
              >
                <div className="w-6 h-6 rounded-full bg-[#582F8E] text-white flex items-center justify-center font-bold text-[11px]">
                  {currentUser?.name?.charAt(0) || 'أ'}
                </div>
                <div className="text-right hidden sm:block">
                  <div className="font-bold text-[#1E293B] text-xs">{currentUser?.name}</div>
                  <div className="text-[10px] text-[#582F8E] font-medium">{currentUser?.role}</div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" />
              </button>

              {showUserSwitcher && (
                <div className="absolute left-0 mt-2 w-72 bg-white border border-[#E2E8F0] rounded-[14px] shadow-xl p-2 z-50 text-xs">
                  <div className="px-2 py-1.5 font-bold text-[#64748B] text-[11px] border-b mb-1">
                    تبديل الحساب الإداري (Demo Switcher)
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-1">
                    {allUsers.map((u) => (
                      <button
                        key={u.id}
                        onClick={() => {
                          switchUser(u.id);
                          setShowUserSwitcher(false);
                          handleRefresh();
                        }}
                        className={`w-full text-right p-2 rounded-[8px] flex items-center justify-between hover:bg-slate-50 transition ${
                          u.id === currentUser?.id ? 'bg-purple-50 text-[#582F8E] font-bold' : 'text-[#1E293B]'
                        }`}
                      >
                        <div>
                          <div>{u.name}</div>
                          <div className="text-[10px] text-[#64748B] font-mono">{u.role}</div>
                        </div>
                        {isPlatformRole(u.role) && (
                          <span className="text-[9px] bg-purple-100 text-[#582F8E] px-1 rounded font-mono">
                            PLATFORM
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                  <div className="pt-2 border-t mt-1">
                    <button
                      onClick={() => {
                        logout();
                        setShowUserSwitcher(false);
                      }}
                      className="w-full text-right px-2 py-1.5 text-rose-600 hover:bg-rose-50 rounded-[8px] font-semibold flex items-center gap-1.5"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      تسجيل الخروج
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Impersonation Banner (Section 20) */}
        {impersonationState.isActive && (
          <div className="mt-3 p-2.5 bg-blue-50 border border-blue-200 rounded-[10px] text-blue-900 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-blue-600 animate-pulse" />
              <span>
                <strong>وضع محاكاة ودعم فني نشط:</strong> أنت تحاكي حالياً المستخدم (
                <span className="font-bold">{impersonationState.targetUserName}</span> - {impersonationState.targetUserRole}). السبب:{' '}
                {impersonationState.reason}
              </span>
            </div>
            <button
              onClick={() => {
                platformSecurityService.endImpersonation(currentUser?.id);
                handleRefresh();
              }}
              className="px-3 py-1 bg-blue-600 text-white font-bold rounded-[8px] hover:bg-blue-700 transition"
            >
              إنهاء وضع المحاكاة
            </button>
          </div>
        )}

        {/* Maintenance Banner (Section 31) */}
        {maintenanceMode !== 'NORMAL' && (
          <div className="mt-3 p-2.5 bg-amber-50 border border-amber-300 rounded-[10px] text-amber-900 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>
                <strong>تنبيه وضع الصيانة:</strong> المنصة تعمل حالياً تحت وضع (
                <span className="font-bold">{maintenanceMode}</span>).
              </span>
            </div>
            <button
              onClick={() => setCurrentSection('system')}
              className="text-amber-900 underline font-semibold text-xs"
            >
              تعديل الإعدادات
            </button>
          </div>
        )}
      </header>

      {/* Main Workspace Layout with Right Sidebar */}
      <div className="flex-1 flex flex-col md:flex-row">
        {/* Right Sidebar Navigation (RTL) */}
        <aside className="w-full md:w-64 bg-white border-l border-[#E2E8F0] p-4 flex flex-col justify-between shrink-0">
          <nav className="space-y-1">
            <div className="text-[11px] font-bold text-[#64748B] px-3 py-1 mb-1">لوحات التحكم المركزية</div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentSection(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] text-xs font-bold transition text-right ${
                    isActive
                      ? 'bg-[#582F8E] text-white shadow-xs'
                      : 'text-[#64748B] hover:text-[#1E293B] hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-[#582F8E]'}`} />
                  <div className="flex-1">
                    <div>{item.label}</div>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Sidebar Footer info */}
          <div className="pt-4 border-t border-[#E2E8F0] text-xs space-y-2 text-[#64748B]">
            <div className="flex items-center justify-between text-[11px]">
              <span>حالة النظام:</span>
              <span className="text-emerald-700 font-bold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                سليم 100%
              </span>
            </div>
            <div className="text-[10px] text-[#64748B]">
              منصة Your Day SaaS • مصر V2
            </div>
          </div>
        </aside>

        {/* Content View Area */}
        <main className="flex-1 p-6 overflow-y-auto">
          {currentSection === 'overview' && (
            <OverviewView onNavigate={(sec) => setCurrentSection(sec)} />
          )}
          {currentSection === 'identity' && (
            <IdentityView
              currentAdmin={{
                id: currentUser?.id || 'usr_admin_platform',
                role: currentUser?.role || 'platform_super_admin',
                name: currentUser?.name,
              }}
              onRefresh={handleRefresh}
            />
          )}
          {currentSection === 'organizations' && (
            <OrganizationsView
              currentAdmin={{
                id: currentUser?.id || 'usr_admin_platform',
                role: currentUser?.role || 'platform_super_admin',
                name: currentUser?.name,
              }}
              onRefresh={handleRefresh}
            />
          )}
          {currentSection === 'operations' && (
            <OperationsView
              currentAdmin={{
                id: currentUser?.id || 'usr_admin_platform',
                role: currentUser?.role || 'platform_super_admin',
                name: currentUser?.name,
              }}
              onRefresh={handleRefresh}
            />
          )}
          {currentSection === 'platform' && (
            <PlatformControlView
              currentAdmin={{
                id: currentUser?.id || 'usr_admin_platform',
                role: currentUser?.role || 'platform_super_admin',
                name: currentUser?.name,
              }}
              onRefresh={handleRefresh}
            />
          )}
          {currentSection === 'finance' && (
            <FinanceView
              currentAdmin={{
                id: currentUser?.id || 'usr_admin_platform',
                role: currentUser?.role || 'platform_super_admin',
                name: currentUser?.name,
              }}
              onRefresh={handleRefresh}
            />
          )}
          {currentSection === 'security' && (
            <SecurityView
              currentAdmin={{
                id: currentUser?.id || 'usr_admin_platform',
                role: currentUser?.role || 'platform_super_admin',
                name: currentUser?.name,
              }}
              onRefresh={handleRefresh}
            />
          )}
          {currentSection === 'system' && (
            <SystemView
              currentAdmin={{
                id: currentUser?.id || 'usr_admin_platform',
                role: currentUser?.role || 'platform_super_admin',
                name: currentUser?.name,
              }}
              onRefresh={handleRefresh}
            />
          )}
        </main>
      </div>

      {/* Global Search Modal */}
      {showSearchModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-start justify-center pt-20 p-4 z-50">
          <div className="bg-white rounded-[16px] max-w-xl w-full p-4 shadow-2xl border border-[#E2E8F0] space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute right-3 top-3" />
              <input
                type="text"
                autoFocus
                placeholder="ابحث في المنشآت، المستخدمين، الحجوزات، الفواتير..."
                value={globalSearchTerm}
                onChange={(e) => setGlobalSearchTerm(e.target.value)}
                className="w-full pr-9 pl-8 py-2.5 text-xs border border-[#E2E8F0] rounded-[10px] focus:outline-none focus:border-[#582F8E] bg-[#F8FAFC]"
              />
              <button
                onClick={() => setShowSearchModal(false)}
                className="absolute left-3 top-2.5 text-xs text-[#64748B] hover:text-[#1E293B]"
              >
                ✕
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto space-y-1">
              {searchResults.length === 0 ? (
                <div className="text-center py-8 text-xs text-[#64748B]">
                  {globalSearchTerm ? 'لا توجد نتائج مطابقة لبحثك' : 'اكتب للبحث في كافة السجلات المركزية'}
                </div>
              ) : (
                searchResults.map((res, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setCurrentSection(res.targetTab);
                      setShowSearchModal(false);
                      setGlobalSearchTerm('');
                    }}
                    className="w-full text-right p-2.5 rounded-[10px] hover:bg-slate-50 transition border border-transparent hover:border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#1E293B]">{res.title}</div>
                      <div className="text-[11px] text-[#64748B]">{res.subtitle}</div>
                    </div>
                    <span className="text-[10px] font-semibold bg-purple-50 text-[#582F8E] px-2 py-0.5 rounded">
                      {res.type}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
