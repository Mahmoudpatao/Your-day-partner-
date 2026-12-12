import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Building2,
  MapPin,
  Plus,
  Bell,
  Globe,
  User as UserIcon,
  LogOut,
  Calendar,
  UserPlus,
  Receipt,
  CreditCard,
  Check,
  ShieldCheck,
  CheckCheck,
  FlaskConical,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { BUSINESS_MODULES } from '../../data/modulesMeta';
import { Button } from '../common/Button';
import { storage } from '../../services/storage';
import { isPlatformRole } from '../../types';

interface TopbarProps {
  onNavigate: (view: string) => void;
  onOpenQuickBooking: () => void;
  onOpenQuickCustomer: () => void;
  onOpenQuickInvoice: () => void;
  onOpenQuickPayment: () => void;
  onOpenCommandCenter?: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  onNavigate,
  onOpenQuickBooking,
  onOpenQuickCustomer,
  onOpenQuickInvoice,
  onOpenQuickPayment,
  onOpenCommandCenter,
}) => {
  const {
    currentUser,
    currentProvider,
    currentBusiness,
    currentBranchId,
    userBusinesses,
    userBranches,
    allUsers,
    selectBusiness,
    selectBranch,
    switchUser,
    hasPermission,
    logout,
    effectiveSubscriptionStatus,
    remainingTrialDays,
    currentPlan,
  } = useAuth();
  const { t, lang, toggleLang } = useLanguage();

  const [bizDropdownOpen, setBizDropdownOpen] = useState(false);
  const [branchDropdownOpen, setBranchDropdownOpen] = useState(false);
  const [quickActionOpen, setQuickActionOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const notifications = storage.getNotifications(currentProvider?.id);
  const unreadNotifs = notifications.filter((n) => !n.isRead);

  // Close menus on outside click
  const topbarRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (topbarRef.current && !topbarRef.current.contains(e.target as Node)) {
        setBizDropdownOpen(false);
        setBranchDropdownOpen(false);
        setQuickActionOpen(false);
        setNotifOpen(false);
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentModuleDef = currentBusiness
    ? BUSINESS_MODULES[currentBusiness.type]
    : null;

  // Check which quick actions this role can execute
  const canBook = hasPermission('manage_bookings');
  const canCustomer = hasPermission('manage_customers');
  const canInvoice = hasPermission('manage_invoices');
  const canPay = hasPermission('record_payments');
  const hasAnyQuickAction = canBook || canCustomer || canInvoice || canPay;

  return (
    <header
      ref={topbarRef}
      className="h-16 bg-white border-b border-[#E2E8F0] px-6 flex items-center justify-between sticky top-0 z-30 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
    >
      {/* Left side: Business & Branch Selectors */}
      <div className="flex items-center gap-3">
        {/* Business Selector Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setBizDropdownOpen(!bizDropdownOpen);
              setBranchDropdownOpen(false);
              setQuickActionOpen(false);
              setNotifOpen(false);
              setUserMenuOpen(false);
            }}
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-[12px] bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E2E8F0] text-start transition-all cursor-pointer"
          >
            <div className="w-8 h-8 rounded-[8px] bg-[#F3EAFA] text-[#582F8E] flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="flex flex-col text-start">
              <span className="text-[10px] font-semibold text-[#64748B] flex items-center gap-1">
                {currentProvider?.name || 'مجموعة الخدمات'}
              </span>
              <span className="text-xs font-bold text-[#1E293B] max-w-[180px] truncate">
                {currentBusiness ? (lang === 'ar' ? currentBusiness.name : currentBusiness.nameEn) : t('app.selectBusiness')}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#64748B] ms-1" />
          </button>

          {/* Business Dropdown Menu */}
          {bizDropdownOpen && (
            <div className="absolute top-full start-0 mt-1.5 w-72 bg-white rounded-[14px] shadow-xl border border-[#E2E8F0] py-2 z-50">
              <div className="px-3 py-1.5 text-[11px] font-bold text-[#64748B] border-b border-[#F1F5F9] mb-1">
                أنشطة المزود ({userBusinesses.length})
              </div>
              <div className="max-h-64 overflow-y-auto space-y-0.5 px-1">
                {userBusinesses.map((biz) => {
                  const isSelected = currentBusiness?.id === biz.id;
                  const mod = BUSINESS_MODULES[biz.type];
                  return (
                    <button
                      key={biz.id}
                      onClick={() => {
                        selectBusiness(biz.id);
                        setBizDropdownOpen(false);
                      }}
                      className={`w-full flex items-center justify-between p-2 rounded-[10px] text-start transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#F3EAFA] text-[#582F8E]'
                          : 'hover:bg-[#F8FAFC] text-[#1E293B]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-[#582F8E] text-white'
                              : 'bg-[#F1F5F9] text-[#64748B]'
                          }`}
                        >
                          <Building2 className="w-3.5 h-3.5" />
                        </div>
                        <div className="truncate">
                          <p className="text-xs font-bold truncate">
                            {lang === 'ar' ? biz.name : biz.nameEn}
                          </p>
                          <p className="text-[10px] text-[#64748B] truncate">
                            {lang === 'ar' ? mod?.tag : mod?.nameEn} · {biz.branchesCount} فروع
                          </p>
                        </div>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-[#582F8E] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Branch Selector Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setBranchDropdownOpen(!branchDropdownOpen);
              setBizDropdownOpen(false);
              setQuickActionOpen(false);
              setNotifOpen(false);
              setUserMenuOpen(false);
            }}
            className="flex items-center gap-2 px-3 py-1.5 rounded-[12px] bg-white hover:bg-[#F8FAFC] border border-[#E2E8F0] text-start transition-all cursor-pointer text-xs"
          >
            <MapPin className="w-3.5 h-3.5 text-[#582F8E]" />
            <span className="font-medium text-[#1E293B]">
              {currentBranchId === 'all'
                ? t('app.allBranches')
                : userBranches.find((b) => b.id === currentBranchId)?.name || t('app.selectBranch')}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" />
          </button>

          {/* Branch Dropdown Menu */}
          {branchDropdownOpen && (
            <div className="absolute top-full start-0 mt-1.5 w-60 bg-white rounded-[14px] shadow-xl border border-[#E2E8F0] py-2 z-50">
              <div className="px-3 py-1.5 text-[11px] font-bold text-[#64748B] border-b border-[#F1F5F9] mb-1">
                فروع النشاط الحالي
              </div>
              <div className="space-y-0.5 px-1">
                {/* Only owners and general managers can choose 'All Branches' */}
                {hasPermission('manage_branches') && (
                  <button
                    onClick={() => {
                      selectBranch('all');
                      setBranchDropdownOpen(false);
                    }}
                    className={`w-full flex items-center justify-between p-2 rounded-[10px] text-xs font-semibold text-start cursor-pointer ${
                      currentBranchId === 'all'
                        ? 'bg-[#F3EAFA] text-[#582F8E]'
                        : 'hover:bg-[#F8FAFC] text-[#1E293B]'
                    }`}
                  >
                    <span>{t('app.allBranches')}</span>
                    {currentBranchId === 'all' && <Check className="w-4 h-4 text-[#582F8E]" />}
                  </button>
                )}
                {userBranches.map((br) => {
                  const isSelected = currentBranchId === br.id;
                  return (
                    <button
                      key={br.id}
                      onClick={() => {
                        selectBranch(br.id);
                        setBranchDropdownOpen(false);
                      }}
                      className={`w-full flex items-center justify-between p-2 rounded-[10px] text-xs text-start cursor-pointer ${
                        isSelected
                          ? 'bg-[#F3EAFA] text-[#582F8E] font-semibold'
                          : 'hover:bg-[#F8FAFC] text-[#1E293B]'
                      }`}
                    >
                      <div className="truncate">
                        <p className="truncate">{lang === 'ar' ? br.name : br.nameEn}</p>
                        <p className="text-[10px] text-[#64748B]">{br.city}</p>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-[#582F8E] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* SaaS Subscription Status Pill */}
        <button
          onClick={() => onNavigate('subscriptions')}
          className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] text-xs font-bold border transition-colors cursor-pointer ${
            effectiveSubscriptionStatus === 'trial'
              ? 'bg-[#F3EAFA] text-[#582F8E] border-[#582F8E]/25 hover:bg-purple-100'
              : effectiveSubscriptionStatus === 'active'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
              : effectiveSubscriptionStatus === 'unknown'
              ? 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
          }`}
          title="عرض تفاصيل اشتراك وباقة النشاط"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>
            {effectiveSubscriptionStatus === 'trial'
              ? `تجربة: ${remainingTrialDays} يوم متبقي`
              : effectiveSubscriptionStatus === 'active'
              ? (currentPlan?.name ? currentPlan.name.split(' ')[0] : 'اشتراك نشط')
              : effectiveSubscriptionStatus === 'unknown'
              ? 'الاشتراك: غير مُحدَّد'
              : 'انتهت التجربة'}
          </span>
        </button>

        {/* Command Center toggle for platform users */}
        {currentUser && isPlatformRole(currentUser.role) && onOpenCommandCenter && (
          <button
            onClick={onOpenCommandCenter}
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] text-xs font-bold bg-[#582F8E] text-white hover:bg-[#482476] transition-colors shadow-xs cursor-pointer"
            title="الانتقال إلى مركز قيادة المنصة (Command Center)"
          >
            <span>👑 مركز القيادة</span>
          </button>
        )}
      </div>

      {/* Right side: Quick Action (permission gated), Notifs, Lang, User Profile */}
      <div className="flex items-center gap-3">
        {/* Quick Action Dropdown - shown only if role has creation permissions */}
        {hasAnyQuickAction && (
          <div className="relative">
            <Button
              size="sm"
              variant="primary"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setQuickActionOpen(!quickActionOpen);
                setBizDropdownOpen(false);
                setBranchDropdownOpen(false);
                setNotifOpen(false);
                setUserMenuOpen(false);
              }}
            >
              {t('app.quickAction')}
            </Button>

            {quickActionOpen && (
              <div className="absolute top-full end-0 mt-1.5 w-52 bg-white rounded-[14px] shadow-xl border border-[#E2E8F0] py-1.5 z-50">
                {canBook && (
                  <button
                    onClick={() => {
                      setQuickActionOpen(false);
                      onOpenQuickBooking();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-[#1E293B] hover:bg-[#F3EAFA] hover:text-[#582F8E] transition-colors cursor-pointer text-start"
                  >
                    <Calendar className="w-4 h-4 text-[#582F8E]" />
                    {t('app.newBooking')}
                  </button>
                )}
                {canCustomer && (
                  <button
                    onClick={() => {
                      setQuickActionOpen(false);
                      onOpenQuickCustomer();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-[#1E293B] hover:bg-[#F3EAFA] hover:text-[#582F8E] transition-colors cursor-pointer text-start"
                  >
                    <UserPlus className="w-4 h-4 text-[#582F8E]" />
                    {t('app.newCustomer')}
                  </button>
                )}
                {canInvoice && (
                  <button
                    onClick={() => {
                      setQuickActionOpen(false);
                      onOpenQuickInvoice();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-[#1E293B] hover:bg-[#F3EAFA] hover:text-[#582F8E] transition-colors cursor-pointer text-start"
                  >
                    <Receipt className="w-4 h-4 text-[#582F8E]" />
                    {t('app.newInvoice')}
                  </button>
                )}
                {canPay && (
                  <button
                    onClick={() => {
                      setQuickActionOpen(false);
                      onOpenQuickPayment();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-[#1E293B] hover:bg-[#F3EAFA] hover:text-[#582F8E] transition-colors cursor-pointer text-start"
                  >
                    <CreditCard className="w-4 h-4 text-[#582F8E]" />
                    {t('app.recordPayment')}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Notifications Icon & Popover */}
        <div className="relative">
          <button
            onClick={() => {
              setNotifOpen(!notifOpen);
              setBizDropdownOpen(false);
              setBranchDropdownOpen(false);
              setQuickActionOpen(false);
              setUserMenuOpen(false);
            }}
            className="p-2 rounded-[10px] text-[#64748B] hover:text-[#1E293B] hover:bg-[#F1F5F9] relative transition-colors cursor-pointer"
            title={t('app.notifications')}
          >
            <Bell className="w-5 h-5" />
            {unreadNotifs.length > 0 && (
              <span className="absolute top-1.5 end-1.5 w-2 h-2 rounded-full bg-[#582F8E]" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute top-full end-0 mt-1.5 w-80 bg-white rounded-[14px] shadow-xl border border-[#E2E8F0] z-50 overflow-hidden">
              <div className="p-3 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
                <h4 className="text-xs font-bold text-[#1E293B]">{t('app.notifications')}</h4>
                {unreadNotifs.length > 0 && (
                  <button
                    onClick={() => {
                      storage.markAllNotificationsAsRead();
                    }}
                    className="text-[11px] font-semibold text-[#582F8E] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    تعليم الكل كمقروء
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[#F1F5F9]">
                {notifications.length > 0 ? (
                  notifications.map((notif) => (
                    <div
                      key={notif.id}
                      onClick={() => {
                        storage.markNotificationAsRead(notif.id);
                        if (notif.linkTarget) onNavigate(notif.linkTarget);
                        setNotifOpen(false);
                      }}
                      className={`p-3 text-xs hover:bg-[#F8FAFC] cursor-pointer transition-colors ${
                        !notif.isRead ? 'bg-[#F3EAFA]/30' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold text-[#1E293B]">{notif.title}</span>
                        <span className="text-[10px] text-[#94A3B8]">{notif.timestamp}</span>
                      </div>
                      <p className="text-[11px] text-[#64748B] leading-relaxed">
                        {notif.message}
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center text-xs text-[#94A3B8]">
                    لا توجد إشعارات جديدة
                  </div>
                )}
              </div>
              <div className="p-2 border-t border-[#E2E8F0] bg-[#F8FAFC] text-center">
                <button
                  onClick={() => {
                    setNotifOpen(false);
                    onNavigate('notifications');
                  }}
                  className="text-xs font-bold text-[#582F8E] hover:underline cursor-pointer"
                >
                  عرض كافة الإشعارات
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Language Switcher */}
        <button
          onClick={toggleLang}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] text-xs font-semibold text-[#64748B] hover:text-[#1E293B] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
          title="Switch language"
        >
          <Globe className="w-4 h-4 text-[#582F8E]" />
          <span>{lang === 'ar' ? 'English' : 'عربي'}</span>
        </button>

        <div className="h-6 w-px bg-[#E2E8F0] mx-0.5" />

        {/* User Profile & Dedicated Dev-Mode Role Switcher */}
        <div className="relative">
          <button
            onClick={() => {
              setUserMenuOpen(!userMenuOpen);
              setBizDropdownOpen(false);
              setBranchDropdownOpen(false);
              setQuickActionOpen(false);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2.5 p-1 rounded-[12px] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-[#582F8E] text-white flex items-center justify-center font-bold text-xs shadow-xs">
              {currentUser?.name.charAt(0) || 'U'}
            </div>
            <div className="hidden md:flex flex-col text-start">
              <span className="text-xs font-bold text-[#1E293B] leading-tight">
                {currentUser?.name}
              </span>
              <span className="text-[10px] text-[#64748B] font-medium">
                {t(`role.${currentUser?.role || 'owner'}`)}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" />
          </button>

          {/* User Menu Dropdown */}
          {userMenuOpen && (
            <div className="absolute top-full end-0 mt-1.5 w-72 bg-white rounded-[14px] shadow-xl border border-[#E2E8F0] py-2 z-50">
              <div className="px-4 py-2 border-b border-[#F1F5F9]">
                <p className="text-xs font-bold text-[#1E293B]">{currentUser?.name}</p>
                <p className="text-[11px] text-[#64748B]">{currentUser?.email}</p>
                <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[#582F8E] bg-[#F3EAFA] px-2 py-0.5 rounded">
                  <ShieldCheck className="w-3 h-3" />
                  {t(`role.${currentUser?.role || 'owner'}`)}
                </div>
              </div>

              {/* DEVELOPMENT-ONLY Role Switcher tool */}
              <div className="py-2 border-b border-[#F1F5F9] px-2 bg-[#F8FAFC]/50">
                <div className="flex items-center gap-1.5 px-2 mb-1.5 text-[10px] font-bold text-amber-700 bg-amber-50 py-1 rounded border border-amber-200">
                  <FlaskConical className="w-3 h-3 text-amber-600 shrink-0" />
                  <span>أداة اختبار الصلاحيات (بيئة التطوير فقط)</span>
                </div>
                <div className="space-y-1">
                  {allUsers.map((u) => (
                    <button
                      key={u.id}
                      onClick={() => {
                        switchUser(u.id);
                        setUserMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-[8px] text-xs transition-colors cursor-pointer text-start ${
                        currentUser?.id === u.id
                          ? 'bg-[#F3EAFA] text-[#582F8E] font-bold border border-[#582F8E]/30'
                          : 'text-[#1E293B] hover:bg-white'
                      }`}
                    >
                      <div className="truncate">
                        <p className="truncate">{u.name}</p>
                        <p className="text-[10px] text-[#64748B] font-normal truncate">
                          {t(`role.${u.role}`)}
                        </p>
                      </div>
                      {currentUser?.id === u.id && (
                        <Check className="w-3.5 h-3.5 text-[#582F8E] shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-1 px-1">
                {hasPermission('manage_settings') && (
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      onNavigate('settings');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#1E293B] hover:bg-[#F8FAFC] rounded-[8px] transition-colors cursor-pointer text-start"
                  >
                    <UserIcon className="w-4 h-4 text-[#64748B]" />
                    {t('nav.settings')}
                  </button>
                )}
                <button
                  onClick={() => {
                    setUserMenuOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-rose-600 hover:bg-rose-50 rounded-[8px] transition-colors cursor-pointer text-start font-medium"
                >
                  <LogOut className="w-4 h-4" />
                  {t('app.logout')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
