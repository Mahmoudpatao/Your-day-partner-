import React, { useState } from 'react';
import {
  ShieldCheck,
  Calendar,
  Sparkles,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Settings,
  Plus,
  RefreshCw,
  Search,
  Filter,
  Check,
  Layers,
  ArrowRight,
  TrendingUp,
  Building2,
  Tag,
  CreditCard,
  Edit2,
  X,
  Play,
  Pause,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { subscriptionStorage } from '../../services/subscriptionStorage';
import { storage } from '../../services/storage';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { Input, Select } from '../common/FormInputs';
import {
  BusinessSubscription,
  SubscriptionPlan,
  SubscriptionStatus,
  SubscriptionBillingCycle,
  PlatformSubscriptionConfig,
} from '../../types';
import { BusinessSubscriptionView } from './BusinessSubscriptionView';

export const AdminSubscriptionsView: React.FC = () => {
  const { currentProvider, currentUser, refreshState, refreshSubscription, currentBusiness } = useAuth();

  const [activeTab, setActiveTab] = useState<'all' | 'config' | 'current'>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Storage data
  const [subscriptions, setSubscriptions] = useState<BusinessSubscription[]>(() =>
    subscriptionStorage.getSubscriptions()
  );
  const [platformConfig, setPlatformConfig] = useState<PlatformSubscriptionConfig>(() =>
    subscriptionStorage.getPlatformConfig()
  );
  const plans = subscriptionStorage.getPlans();
  const allBusinesses = storage.getBusinesses();

  // Action modals state
  const [selectedSub, setSelectedSub] = useState<BusinessSubscription | null>(null);
  const [isExtendModalOpen, setIsExtendModalOpen] = useState(false);
  const [extendDays, setExtendDays] = useState('30');

  const [isChangePlanModalOpen, setIsChangePlanModalOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState('plan_pro');
  const [selectedBillingCycle, setSelectedBillingCycle] = useState<SubscriptionBillingCycle>('monthly');

  const [isCreateTrialModalOpen, setIsCreateTrialModalOpen] = useState(false);
  const [createBizId, setCreateBizId] = useState('');
  const [createTrialDays, setCreateTrialDays] = useState(String(platformConfig.defaultTrialDays));

  const [configDefaultDays, setConfigDefaultDays] = useState(String(platformConfig.defaultTrialDays));
  const [configGraceDays, setConfigGraceDays] = useState(String(platformConfig.gracePeriodDays));
  const [configSuccessMsg, setConfigSuccessMsg] = useState<string | null>(null);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const reloadData = () => {
    setSubscriptions(subscriptionStorage.getSubscriptions());
    setPlatformConfig(subscriptionStorage.getPlatformConfig());
    refreshSubscription();
    refreshState();
  };

  const showSuccess = (msg: string) => {
    setActionSuccessMsg(msg);
    setTimeout(() => setActionSuccessMsg(null), 3000);
  };

  // --- Handlers ---
  const handleSavePlatformConfig = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const days = parseInt(configDefaultDays, 10);
      const grace = parseInt(configGraceDays, 10);
      if (isNaN(days) || days <= 0) {
        setErrorMsg('يرجى إدخال عدد أيام صحيح للفترة التجريبية.');
        return;
      }
      const updated = subscriptionStorage.updatePlatformConfig(
        {
          defaultTrialDays: days,
          gracePeriodDays: isNaN(grace) ? 7 : grace,
        },
        currentUser?.id
      );
      setPlatformConfig(updated);
      setConfigSuccessMsg(`تم تحديث إعدادات فترات التجربة بنجاح (الافتراضي: ${days} يوماً)`);
      setTimeout(() => setConfigSuccessMsg(null), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء حفظ الإعدادات');
    }
  };

  const handleExtendTrial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSub) return;
    try {
      const days = parseInt(extendDays, 10);
      if (isNaN(days) || days <= 0) {
        setErrorMsg('يرجى تحديد عدد أيام التمديد.');
        return;
      }
      subscriptionStorage.extendTrial(selectedSub.businessId, days, currentUser?.id);
      setIsExtendModalOpen(false);
      reloadData();
      showSuccess(`تم تمديد الفترة التجريبية للنشاط بمقدار ${days} يوماً بنجاح`);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleChangePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSub) return;
    try {
      subscriptionStorage.changePlan(
        selectedSub.businessId,
        selectedPlanId,
        selectedBillingCycle,
        currentUser?.id
      );
      setIsChangePlanModalOpen(false);
      reloadData();
      showSuccess('تم تغيير باقة الاشتراك ودورة الفوترة بنجاح');
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleActivate = (sub: BusinessSubscription) => {
    try {
      subscriptionStorage.activateSubscription(
        sub.businessId,
        sub.planId,
        sub.billingCycle,
        currentUser?.id
      );
      reloadData();
      showSuccess(`تم تفعيل الاشتراك المدفوع للنشاط بنجاح`);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleSuspend = (sub: BusinessSubscription) => {
    try {
      subscriptionStorage.suspendSubscription(sub.businessId, 'إيقاف يدوي بواسطة إدارة المنصة', currentUser?.id);
      reloadData();
      showSuccess('تم إيقاف الاشتراك مؤقتاً');
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleCancel = (sub: BusinessSubscription) => {
    try {
      subscriptionStorage.cancelSubscription(sub.businessId, 'إلغاء من لوحة الإدارة', currentUser?.id);
      reloadData();
      showSuccess('تم إلغاء الاشتراك بنجاح مع الحفاظ التام على البيانات');
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleRenew = (sub: BusinessSubscription) => {
    try {
      subscriptionStorage.renewSubscription(sub.businessId, currentUser?.id);
      reloadData();
      showSuccess('تم تجديد دورة الاشتراك بنجاح');
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleCreateTrial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!createBizId) {
      setErrorMsg('يرجى اختيار النشاط التجاري.');
      return;
    }
    try {
      const days = parseInt(createTrialDays, 10) || platformConfig.defaultTrialDays;
      const biz = allBusinesses.find((b) => b.id === createBizId);
      subscriptionStorage.createTrialSubscription({
        businessId: createBizId,
        providerId: biz?.providerId || 'prov_egypt_1',
        trialDays: days,
        actingUserId: currentUser?.id,
      });
      setIsCreateTrialModalOpen(false);
      setCreateBizId('');
      reloadData();
      showSuccess(`تم بدء فترة تجريبية جديدة (${days} يوم) بنجاح`);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  // Filter subscriptions
  const filteredSubs = subscriptions.filter((s) => {
    const biz = allBusinesses.find((b) => b.id === s.businessId);
    const effStatus = subscriptionStorage.getEffectiveSubscriptionStatus(s);

    if (filterStatus !== 'all' && effStatus !== filterStatus) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const name = (biz?.name || '').toLowerCase();
      const nameEn = (biz?.nameEn || '').toLowerCase();
      const planName = (plans.find((p) => p.id === s.planId)?.name || '').toLowerCase();
      return name.includes(q) || nameEn.includes(q) || planName.includes(q);
    }

    return true;
  });

  // Businesses not yet subscribed
  const unassignedBusinesses = allBusinesses.filter(
    (b) => !subscriptions.some((s) => s.businessId === b.id)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-[#E2E8F0]">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#582F8E] text-white flex items-center justify-center font-bold">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h2 className="text-xl font-black text-[#1E293B]">
              إدارة اشتراكات المنظومة (SaaS Platform Subscriptions)
            </h2>
          </div>
          <p className="text-xs text-[#64748B] mt-1">
            إدارة فترات التجربة المجانية، الباقات، وتجديدات كافة الأنشطة الشريكة على مستوى المنصة
          </p>
        </div>

        <div className="flex items-center gap-2">
          {unassignedBusinesses.length > 0 && (
            <Button
              size="sm"
              variant="primary"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setCreateBizId(unassignedBusinesses[0]?.id || '');
                setCreateTrialDays(String(platformConfig.defaultTrialDays));
                setIsCreateTrialModalOpen(true);
              }}
            >
              إنشاء فترة تجريبية لنشاط
            </Button>
          )}
        </div>
      </div>

      {actionSuccessMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionSuccessMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-bold flex items-center justify-between">
          <span>{errorMsg}</span>
          <button onClick={() => setErrorMsg(null)} className="p-1 hover:bg-red-100 rounded">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E2E8F0]">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'all'
              ? 'border-[#582F8E] text-[#582F8E]'
              : 'border-transparent text-[#64748B] hover:text-[#1E293B]'
          }`}
        >
          كافة اشتراكات الأنشطة ({subscriptions.length})
        </button>
        <button
          onClick={() => setActiveTab('config')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'config'
              ? 'border-[#582F8E] text-[#582F8E]'
              : 'border-transparent text-[#64748B] hover:text-[#1E293B]'
          }`}
        >
          إعدادات فترات التجربة وباقات المنصة
        </button>
        <button
          onClick={() => setActiveTab('current')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'current'
              ? 'border-[#582F8E] text-[#582F8E]'
              : 'border-transparent text-[#64748B] hover:text-[#1E293B]'
          }`}
        >
          عرض اشتراك النشاط المحدد حالياً
        </button>
      </div>

      {activeTab === 'current' && <BusinessSubscriptionView />}

      {activeTab === 'config' && (
        <div className="space-y-6">
          {/* Trial Duration Setting Card */}
          <Card className="p-6 space-y-4">
            <div className="pb-3 border-b border-[#E2E8F0]">
              <h3 className="text-sm font-extrabold text-[#1E293B] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#582F8E]" />
                المدة الافتراضية للفترات التجريبية (Default Trial Days)
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                تحديد عدد الأيام الممنوحة تلقائياً عند تسجيل أو إنشاء أي نشاط تجاري جديد داخل المنصة (القيمة الافتراضية المعتمدة: 90 يوماً).
              </p>
            </div>

            {configSuccessMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{configSuccessMsg}</span>
              </div>
            )}

            <form onSubmit={handleSavePlatformConfig} className="space-y-4 max-w-lg">
              <div>
                <label className="text-xs font-bold text-[#1E293B] block mb-1">
                  المدة الافتراضية للتجربة (بالأيام) *
                </label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    value={configDefaultDays}
                    onChange={(e) => setConfigDefaultDays(e.target.value)}
                    min="1"
                    placeholder="90"
                    required
                  />
                  <div className="flex gap-1 shrink-0">
                    {[30, 60, 90, 120, 180].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setConfigDefaultDays(String(d))}
                        className={`text-[11px] px-2.5 py-2 rounded-xl font-bold border transition-colors cursor-pointer ${
                          configDefaultDays === String(d)
                            ? 'bg-[#582F8E] text-white border-[#582F8E]'
                            : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-slate-50'
                        }`}
                      >
                        {d} يوم
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#1E293B] block mb-1">
                  فترة السماح بعد انتهاء الاشتراك (Grace Period بالأيام)
                </label>
                <Input
                  type="number"
                  value={configGraceDays}
                  onChange={(e) => setConfigGraceDays(e.target.value)}
                  min="0"
                  placeholder="7"
                />
              </div>

              <div className="pt-2">
                <Button type="submit" variant="primary" icon={<Check className="w-4 h-4" />}>
                  حفظ إعدادات المنصة
                </Button>
              </div>
            </form>
          </Card>

          {/* Data-Driven Plans Reference */}
          <div className="space-y-3">
            <h3 className="text-sm font-extrabold text-[#1E293B]">
              باقات الـ SaaS المعتمدة في النظام ({plans.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {plans.map((p) => (
                <Card key={p.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-xs font-extrabold text-[#1E293B]">{p.name}</h4>
                      <span className="text-[10px] text-[#64748B]">{p.id}</span>
                    </div>
                    <span className="text-xs font-black text-[#582F8E]">
                      {p.monthlyPrice} {p.currency}/شهر
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B] leading-relaxed">
                    {p.description}
                  </p>
                  <div className="text-[11px] space-y-1 pt-2 border-t border-[#F1F5F9]">
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">السعر السنوي:</span>
                      <span className="font-bold">{p.yearlyPrice} {p.currency}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">الحد الأقصى للفروع:</span>
                      <span className="font-bold">{p.entitlements.maxBranches === -1 ? 'غير محدود' : p.entitlements.maxBranches}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">الحد الأقصى للموظفين:</span>
                      <span className="font-bold">{p.entitlements.maxEmployees === -1 ? 'غير محدود' : p.entitlements.maxEmployees}</span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'all' && (
        <div className="space-y-4">
          {/* Filters & Search */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
              {[
                { id: 'all', label: 'الكل' },
                { id: 'trial', label: 'فترة تجريبية' },
                { id: 'active', label: 'نشط مدفوع' },
                { id: 'expired', label: 'منتهي' },
                { id: 'suspended', label: 'موقوف' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setFilterStatus(t.id)}
                  className={`text-xs px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                    filterStatus === t.id
                      ? 'bg-[#582F8E] text-white shadow-xs'
                      : 'bg-white text-[#475569] border border-[#E2E8F0] hover:bg-slate-50'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="w-full sm:w-64">
              <Input
                placeholder="بحث باسم النشاط أو الباقة..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Subscriptions Table */}
          <Card className="overflow-hidden p-0 border border-[#E2E8F0]">
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-bold text-start">
                    <th className="p-3.5 text-start">النشاط التجاري</th>
                    <th className="p-3.5 text-start">الباقة المعتمدة</th>
                    <th className="p-3.5 text-start">الحالة</th>
                    <th className="p-3.5 text-start">دورة الفوترة</th>
                    <th className="p-3.5 text-start">تاريخ نهاية الفترة / التجديد</th>
                    <th className="p-3.5 text-start">ربط سوق Your Day</th>
                    <th className="p-3.5 text-center">إجراءات الإدارة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {filteredSubs.map((s) => {
                    const biz = allBusinesses.find((b) => b.id === s.businessId);
                    const plan = plans.find((p) => p.id === s.planId);
                    const effStatus = subscriptionStorage.getEffectiveSubscriptionStatus(s);
                    const remainingTrial = subscriptionStorage.getRemainingTrialDays(s);

                    return (
                      <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-3.5">
                          <div className="font-extrabold text-[#1E293B]">
                            {biz?.name || s.businessId}
                          </div>
                          <span className="text-[10px] text-[#64748B]">
                            {biz?.type || 'نشاط زفاف'} · كود: {s.businessId}
                          </span>
                        </td>

                        <td className="p-3.5 font-bold text-[#1E293B]">
                          {plan?.name || s.planId}
                          <span className="block text-[10px] text-[#64748B] font-normal">
                            {s.price.toLocaleString('ar-EG')} {s.currency}
                          </span>
                        </td>

                        <td className="p-3.5">
                          {effStatus === 'trial' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F3EAFA] text-[#582F8E] border border-[#582F8E]/20">
                              <Clock className="w-3 h-3" />
                              تجربة ({remainingTrial} يوم)
                            </span>
                          ) : effStatus === 'active' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" />
                              نشط مدفوع
                            </span>
                          ) : effStatus === 'expired' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200">
                              <AlertTriangle className="w-3 h-3" />
                              منتهي
                            </span>
                          ) : effStatus === 'suspended' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              موقوف مؤقتاً
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700">
                              ملغي
                            </span>
                          )}
                        </td>

                        <td className="p-3.5 text-[#475569] font-medium">
                          {s.billingCycle === 'yearly' ? 'سنوي' : 'شهري'}
                        </td>

                        <td className="p-3.5 text-[#475569]">
                          {s.currentPeriodEnd ? new Date(s.currentPeriodEnd).toLocaleDateString('ar-EG') : '—'}
                        </td>

                        <td className="p-3.5">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              s.marketplaceConnectionStatus === 'connected'
                                ? 'bg-purple-100 text-[#582F8E]'
                                : s.marketplaceConnectionStatus === 'paused'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {s.marketplaceConnectionStatus === 'connected'
                              ? 'متصل بالسوق'
                              : s.marketplaceConnectionStatus === 'paused'
                              ? 'متوقف مؤقتاً'
                              : 'غير متصل (SaaS فقط)'}
                          </span>
                        </td>

                        <td className="p-3.5 text-center">
                          <div className="flex items-center justify-center gap-1">
                            {/* Extend Trial */}
                            <Button
                              size="sm"
                              variant="ghost"
                              title="تمديد الفترة التجريبية"
                              onClick={() => {
                                setSelectedSub(s);
                                setExtendDays('30');
                                setIsExtendModalOpen(true);
                              }}
                            >
                              تمديد
                            </Button>

                            {/* Change Plan */}
                            <Button
                              size="sm"
                              variant="ghost"
                              title="تغيير الباقة"
                              onClick={() => {
                                setSelectedSub(s);
                                setSelectedPlanId(s.planId);
                                setSelectedBillingCycle(s.billingCycle);
                                setIsChangePlanModalOpen(true);
                              }}
                            >
                              الباقة
                            </Button>

                            {/* Status controls */}
                            {effStatus !== 'active' && (
                              <Button
                                size="sm"
                                variant="soft"
                                title="تفعيل الاشتراك"
                                onClick={() => handleActivate(s)}
                              >
                                تفعيل
                              </Button>
                            )}

                            {effStatus === 'active' && (
                              <Button
                                size="sm"
                                variant="ghost"
                                title="إيقاف مؤقت"
                                onClick={() => handleSuspend(s)}
                              >
                                إيقاف
                              </Button>
                            )}

                            <Button
                              size="sm"
                              variant="ghost"
                              title="تجديد دورة الفوترة"
                              onClick={() => handleRenew(s)}
                            >
                              تجديد
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredSubs.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-xs text-[#64748B]">
                        لا توجد اشتراكات مطابقة لمعايير البحث
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Extend Trial Modal */}
      <Modal
        isOpen={isExtendModalOpen}
        onClose={() => setIsExtendModalOpen(false)}
        title="تمديد الفترة التجريبية للنشاط"
        subtitle={`النشاط: ${allBusinesses.find((b) => b.id === selectedSub?.businessId)?.name}`}
        maxWidth="md"
      >
        <form onSubmit={handleExtendTrial} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-[#1E293B] block mb-1">
              عدد أيام التمديد الإضافية *
            </label>
            <Input
              type="number"
              value={extendDays}
              onChange={(e) => setExtendDays(e.target.value)}
              min="1"
              required
            />
            <div className="flex gap-1.5 mt-2">
              {[15, 30, 60, 90].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setExtendDays(String(d))}
                  className="text-xs px-2.5 py-1 rounded-lg border border-[#E2E8F0] hover:bg-slate-50 cursor-pointer"
                >
                  +{d} يوم
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setIsExtendModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              تأكيد التمديد
            </Button>
          </div>
        </form>
      </Modal>

      {/* Change Plan Modal */}
      <Modal
        isOpen={isChangePlanModalOpen}
        onClose={() => setIsChangePlanModalOpen(false)}
        title="تغيير باقة الاشتراك ودورة الفوترة"
        subtitle={`النشاط: ${allBusinesses.find((b) => b.id === selectedSub?.businessId)?.name}`}
        maxWidth="md"
      >
        <form onSubmit={handleChangePlan} className="space-y-4">
          <Select
            label="اختر الباقة الجديدة *"
            value={selectedPlanId}
            onChange={(e) => setSelectedPlanId(e.target.value)}
            options={plans.map((p) => ({
              value: p.id,
              label: `${p.name} - ${p.monthlyPrice} ج.م/شهر`,
            }))}
          />

          <Select
            label="دورة الفوترة *"
            value={selectedBillingCycle}
            onChange={(e) => setSelectedBillingCycle(e.target.value as SubscriptionBillingCycle)}
            options={[
              { value: 'monthly', label: 'فوترة شهرية' },
              { value: 'yearly', label: 'فوترة سنوية (خصم شهرين)' },
            ]}
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setIsChangePlanModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              تطبيق التغييرات
            </Button>
          </div>
        </form>
      </Modal>

      {/* Create Trial Modal */}
      <Modal
        isOpen={isCreateTrialModalOpen}
        onClose={() => setIsCreateTrialModalOpen(false)}
        title="إنشاء فترة تجريبية لنشاط تجاري"
        maxWidth="md"
      >
        <form onSubmit={handleCreateTrial} className="space-y-4">
          <Select
            label="اختر النشاط التجاري *"
            value={createBizId}
            onChange={(e) => setCreateBizId(e.target.value)}
            options={unassignedBusinesses.map((b) => ({
              value: b.id,
              label: `${b.name} (${b.type})`,
            }))}
          />

          <div>
            <label className="text-xs font-bold text-[#1E293B] block mb-1">
              مدة الفترة التجريبية (بالأيام) *
            </label>
            <Input
              type="number"
              value={createTrialDays}
              onChange={(e) => setCreateTrialDays(e.target.value)}
              min="1"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setIsCreateTrialModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              إنشاء وتفعيل التجربة
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
