import React, { useState } from 'react';
import {
  Bell,
  CheckCheck,
  Calendar,
  CreditCard,
  Heart,
  Info,
  Check,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { storage } from '../../services/storage';
import { Notification } from '../../types';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Tabs } from '../common/Tabs';

interface NotificationsViewProps {
  onNavigate: (view: string) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({ onNavigate }) => {
  const { currentProvider } = useAuth();
  const { t } = useLanguage();

  const [notifications, setNotifications] = useState<Notification[]>(() =>
    storage.getNotifications(currentProvider?.id)
  );
  const [activeTab, setActiveTab] = useState<string>('all');

  const reloadData = () => {
    setNotifications(storage.getNotifications(currentProvider?.id));
  };

  const handleMarkAllRead = () => {
    storage.markAllNotificationsAsRead();
    reloadData();
  };

  const handleMarkOne = (id: string) => {
    storage.markNotificationAsRead(id);
    reloadData();
  };

  const filtered = notifications.filter((n) => {
    if (activeTab === 'all') return true;
    return n.type === activeTab;
  });

  const getIcon = (type: Notification['type']) => {
    switch (type) {
      case 'wedding':
        return <Heart className="w-4 h-4 text-[#582F8E]" />;
      case 'payment':
        return <CreditCard className="w-4 h-4 text-emerald-600" />;
      case 'booking':
        return <Calendar className="w-4 h-4 text-blue-600" />;
      default:
        return <Info className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B]">{t('nav.notifications')}</h2>
          <p className="text-xs text-[#64748B]">
            مركز تنبيهات الحجوزات، مواعيد الأعراس القادمة، والتحصيلات المسجلة
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          icon={<CheckCheck className="w-4 h-4 text-[#582F8E]" />}
          onClick={handleMarkAllRead}
        >
          تعليم كافة الإشعارات كمقروءة
        </Button>
      </div>

      {/* Tabs */}
      <Tabs
        tabs={[
          { id: 'all', label: 'الكل', count: notifications.length },
          { id: 'wedding', label: 'تنبيهات الأعراس', count: notifications.filter((n) => n.type === 'wedding').length },
          { id: 'booking', label: 'الحجوزات', count: notifications.filter((n) => n.type === 'booking').length },
          { id: 'payment', label: 'المدفوعات', count: notifications.filter((n) => n.type === 'payment').length },
        ]}
        activeTab={activeTab}
        onChange={(id) => setActiveTab(id)}
      />

      {/* Notifications List */}
      <Card className="divide-y divide-[#F1F5F9] overflow-hidden">
        {filtered.length > 0 ? (
          filtered.map((notif) => (
            <div
              key={notif.id}
              onClick={() => {
                handleMarkOne(notif.id);
                if (notif.linkTarget) onNavigate(notif.linkTarget);
              }}
              className={`p-4 flex items-start justify-between gap-4 transition-colors cursor-pointer ${
                !notif.isRead ? 'bg-[#F3EAFA]/30 hover:bg-[#F3EAFA]/50' : 'hover:bg-[#F8FAFC]'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-white border border-[#E2E8F0] shadow-xs flex items-center justify-center shrink-0 mt-0.5">
                  {getIcon(notif.type)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-[#1E293B]">{notif.title}</h4>
                    {!notif.isRead && (
                      <span className="w-2 h-2 rounded-full bg-[#582F8E]" />
                    )}
                  </div>
                  <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                    {notif.message}
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-end gap-2 shrink-0">
                <span className="text-[11px] text-[#94A3B8]">{notif.timestamp}</span>
                {notif.linkTarget && (
                  <span className="text-xs font-semibold text-[#582F8E] hover:underline">
                    فتح السجل ←
                  </span>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="p-10 text-center text-xs text-[#94A3B8]">
            لا توجد إشعارات في هذا التصنيف
          </div>
        )}
      </Card>
    </div>
  );
};
