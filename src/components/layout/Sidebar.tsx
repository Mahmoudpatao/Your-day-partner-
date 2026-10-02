import React from 'react';
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  Calendar,
  Sparkles,
  UserCheck,
  Receipt,
  CreditCard,
  MessageSquare,
  Bell,
  BarChart3,
  Settings,
  Heart,
  Crown,
  Layers,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { BUSINESS_MODULES } from '../../data/modulesMeta';
import { BusinessType, PermissionAction } from '../../types';

interface SidebarProps {
  currentView: string;
  onNavigate: (view: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onNavigate }) => {
  const { currentBusiness, hasPermission } = useAuth();
  const { t, lang } = useLanguage();

  const navItems: {
    id: string;
    label: string;
    icon: React.ElementType;
    permission?: PermissionAction;
  }[] = [
    { id: 'dashboard', label: t('nav.dashboard'), icon: LayoutDashboard, permission: 'view_dashboard' },
    { id: 'customers', label: t('nav.customers'), icon: Users, permission: 'view_customers' },
    { id: 'bookings', label: t('nav.bookings'), icon: CalendarDays, permission: 'view_bookings' },
    { id: 'calendar', label: t('nav.calendar'), icon: Calendar, permission: 'view_bookings' },
    { id: 'services', label: t('nav.services'), icon: Sparkles, permission: 'manage_catalog' },
    { id: 'employees', label: t('nav.employees'), icon: UserCheck, permission: 'view_employees' },
    { id: 'invoices', label: t('nav.invoices'), icon: Receipt, permission: 'view_invoices' },
    { id: 'payments', label: t('nav.payments'), icon: CreditCard, permission: 'view_payments' },
    { id: 'messages', label: t('nav.messages'), icon: MessageSquare, permission: 'send_messages' },
    { id: 'notifications', label: t('nav.notifications'), icon: Bell },
    { id: 'reports', label: t('nav.reports'), icon: BarChart3, permission: 'view_reports' },
    { id: 'settings', label: t('nav.settings'), icon: Settings, permission: 'manage_settings' },
  ];

  const visibleNavItems = navItems.filter(
    (item) => !item.permission || hasPermission(item.permission)
  );

  const currentModule = currentBusiness
    ? BUSINESS_MODULES[currentBusiness.type]
    : null;

  return (
    <aside className="w-64 bg-white border-e border-[#E2E8F0] flex flex-col h-screen sticky top-0 shrink-0 select-none">
      {/* Brand Header */}
      <div className="h-16 px-5 border-b border-[#E2E8F0] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-[10px] bg-[#582F8E] text-white flex items-center justify-center shadow-xs">
            <Crown className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold text-[#1E293B] tracking-tight flex items-center gap-1">
              <span>{t('app.name')}</span>
              <span className="text-[10px] text-[#582F8E] font-bold">ERP</span>
            </h1>
            <p className="text-[10px] text-[#64748B] font-medium leading-none">
              منظومة مزودي خدمات الأعراس
            </p>
          </div>
        </div>
      </div>

      {/* Active Business Category Bar */}
      {currentBusiness && (
        <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0]">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[11px] font-semibold text-[#64748B]">النشاط المحدد:</span>
            <span className="font-bold text-[#582F8E] text-[11px] bg-[#F3EAFA] px-2 py-0.5 rounded-md">
              {lang === 'ar' ? currentModule?.tag : currentModule?.nameEn}
            </span>
          </div>
          <p className="text-xs font-bold text-[#1E293B] truncate mt-1">
            {lang === 'ar' ? currentBusiness.name : currentBusiness.nameEn}
          </p>
        </div>
      )}

      {/* Navigation List */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        <div className="px-3 py-1 text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
          إدارة المنظومة (Core ERP)
        </div>
        {visibleNavItems.map((item) => {
          const isActive = currentView === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                isActive
                  ? 'bg-[#582F8E] text-white font-semibold shadow-xs'
                  : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#1E293B]'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-white' : 'text-[#64748B]'
                  }`}
                />
                <span>{item.label}</span>
              </div>
              {isActive && (
                <div className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      {/* Modules Roadmap Mini-card */}
      <div className="p-3 border-t border-[#E2E8F0] bg-[#F8FAFC]">
        <div className="p-2.5 rounded-[12px] bg-white border border-[#E2E8F0] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#1E293B] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#582F8E]" />
              القطاعات الـ 9 المتخصصة
            </span>
            <span className="text-[10px] font-mono text-[#582F8E] font-bold">جاهزية النواة</span>
          </div>
          <p className="text-[10px] text-[#64748B] leading-tight">
            بنية معمارية مركزية جاهزة لربط قاعات الأفراح، الأزياء، السيارات، المجوهرات، وباقي القطاعات فورياً.
          </p>
        </div>
      </div>
    </aside>
  );
};
