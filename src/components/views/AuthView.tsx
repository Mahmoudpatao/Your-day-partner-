import React, { useState } from 'react';
import {
  Crown,
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  Building2,
  Sparkles,
  CheckCircle2,
  Heart,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Input, Select } from '../common/FormInputs';
import { CANONICAL_REGISTRATION_ACTIVITIES } from '../../data/modulesMeta';
import { BusinessType } from '../../types';
import { storage } from '../../services/storage';

export const AuthView: React.FC = () => {
  const { login, allUsers, switchUser, selectBusiness } = useAuth();
  const { t, lang, toggleLang } = useLanguage();

  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('ahmed@laylatelomr.eg');
  const [password, setPassword] = useState('password123');
  const [errorMsg, setErrorMsg] = useState('');

  // Register form state
  const [regProviderName, setRegProviderName] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regBusinessType, setRegBusinessType] = useState<BusinessType>('wedding_hall');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const success = login(email);
    if (!success) {
      setErrorMsg('البريد الإلكتروني غير مسجل في المنظومة. يمكنك استخدام الحسابات التجريبية بالأسفل.');
    }
  };

  const handleQuickLogin = (userId: string) => {
    switchUser(userId);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center p-4 py-8">
      {/* Language Switcher at Top Right */}
      <div className="w-full max-w-5xl flex justify-end mb-4">
        <button
          onClick={toggleLang}
          className="text-xs font-semibold text-[#64748B] hover:text-[#1E293B] bg-white border border-[#E2E8F0] px-3 py-1.5 rounded-[10px] shadow-xs transition-colors cursor-pointer"
        >
          {lang === 'ar' ? 'English' : 'عربي'}
        </button>
      </div>

      <div className="w-full max-w-5xl bg-white rounded-[20px] shadow-xl border border-[#E2E8F0] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Side: Brand Story & Luxury Wedding Minimalist Hero (5 cols) */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#582F8E] via-[#4D2480] to-[#391963] p-8 text-white flex flex-col justify-between relative overflow-hidden">
          {/* Subtle floral luxury pattern */}
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1.5px,transparent_1.5px)] [background-size:20px_20px] pointer-events-none" />

          <div className="relative z-10 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-xs text-xs font-semibold text-white border border-white/20">
              <Crown className="w-4 h-4 text-white" />
              <span>منظومة شريك يومك ERP</span>
            </div>

            <h1 className="text-2xl lg:text-3xl font-black tracking-tight leading-tight">
              نظام إدارة خدمات وحفلات الأعراس المتكامل
            </h1>

            <p className="text-xs text-white/80 leading-relaxed">
              منصة مركزية واحدة تتيح لمزودي خدمات الأعراس إدارة قاعات الأفراح، الأزياء والفساتين، سيارات الزفاف، المجوهرات، وكافة الفروع من حساب موحد.
            </p>
          </div>

          {/* Core Highlights */}
          <div className="relative z-10 my-8 space-y-2.5">
            <div className="flex items-center gap-2.5 text-xs text-white/90">
              <CheckCircle2 className="w-4 h-4 text-purple-200 shrink-0" />
              <span>حساب موحد لكافة الأنشطة والفروع والموظفين</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-white/90">
              <CheckCircle2 className="w-4 h-4 text-purple-200 shrink-0" />
              <span>ربط مباشر بين العريس، حفل الزفاف، والفواتير</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-white/90">
              <CheckCircle2 className="w-4 h-4 text-purple-200 shrink-0" />
              <span>فواتير ضريبية وسندات قبض متوافقة مع الأنظمة</span>
            </div>
          </div>

          <div className="relative z-10 pt-4 border-t border-white/15 text-[11px] text-white/70 flex items-center justify-between">
            <span>Your Day Partner ERP Ecosystem</span>
            <span>الإصدار 2.5</span>
          </div>
        </div>

        {/* Right Side: Authentication Forms & Quick Role Switching (7 cols) */}
        <div className="lg:col-span-7 p-8 flex flex-col justify-between space-y-6">
          {/* Header tabs */}
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <div>
              <h2 className="text-lg font-bold text-[#1E293B]">
                {activeTab === 'login' ? 'تسجيل الدخول للمنظومة' : 'اختر نوع النشاط'}
              </h2>
              <p className="text-xs text-[#64748B]">
                {activeTab === 'login'
                  ? 'أدخل بيانات حسابك أو اختر أحد أدوار التجربة السريعة'
                  : 'تسجيل مزود خدمة جديد وتحديد النشاط من بين القطاعات الـ 9'}
              </p>
            </div>

            <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-[10px]">
              <button
                type="button"
                onClick={() => setActiveTab('login')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-[8px] transition-all cursor-pointer ${
                  activeTab === 'login'
                    ? 'bg-white text-[#582F8E] shadow-xs'
                    : 'text-[#64748B]'
                }`}
              >
                دخول
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('register')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-[8px] transition-all cursor-pointer ${
                  activeTab === 'register'
                    ? 'bg-white text-[#582F8E] shadow-xs'
                    : 'text-[#64748B]'
                }`}
              >
                مزود جديد
              </button>
            </div>
          </div>

          {activeTab === 'login' ? (
            <div className="space-y-5">
              {/* Quick Demo Access Bar */}
              <div className="p-3.5 rounded-[12px] bg-[#F3EAFA]/50 border border-[#582F8E]/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#582F8E] block">
                    🧪 أداة تجربة الأدوار والصلاحيات (بيئة التطوير فقط):
                  </span>
                  <span className="text-[10px] text-[#64748B]">
                    اضغط لتسجيل الدخول فوراً بالدور المحدد
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('usr_owner_1')}
                    className="p-2.5 rounded-[10px] bg-white border border-[#E2E8F0] hover:border-[#582F8E] text-start transition-all cursor-pointer"
                  >
                    <span className="text-[11px] font-bold text-[#1E293B] block">
                      م. أحمد حسام الشريف
                    </span>
                    <span className="text-[10px] text-[#582F8E] font-semibold block">
                      المالك التنفيذي (Owner)
                    </span>
                    <span className="text-[9px] text-[#64748B] block mt-0.5">
                      صلاحيات كاملة للمنظومة
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('usr_manager_1')}
                    className="p-2.5 rounded-[10px] bg-white border border-[#E2E8F0] hover:border-[#582F8E] text-start transition-all cursor-pointer"
                  >
                    <span className="text-[11px] font-bold text-[#1E293B] block">
                      أ. نورهان السعدني
                    </span>
                    <span className="text-[10px] text-[#582F8E] font-semibold block">
                      مدير عام (Manager)
                    </span>
                    <span className="text-[9px] text-[#64748B] block mt-0.5">
                      إدارة العمليات والأنشطة
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('usr_branch_mgr_1')}
                    className="p-2.5 rounded-[10px] bg-white border border-[#E2E8F0] hover:border-[#582F8E] text-start transition-all cursor-pointer"
                  >
                    <span className="text-[11px] font-bold text-[#1E293B] block">
                      أ. طارق عبد العزيز
                    </span>
                    <span className="text-[10px] text-[#582F8E] font-semibold block">
                      مدير فرع (Branch Mgr)
                    </span>
                    <span className="text-[9px] text-[#64748B] block mt-0.5">
                      فرع التجمع الخامس
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('usr_accountant_1')}
                    className="p-2.5 rounded-[10px] bg-white border border-[#E2E8F0] hover:border-[#582F8E] text-start transition-all cursor-pointer"
                  >
                    <span className="text-[11px] font-bold text-[#1E293B] block">
                      أ. محمود عبد الرحمن
                    </span>
                    <span className="text-[10px] text-[#582F8E] font-semibold block">
                      محاسب مالي (Accountant)
                    </span>
                    <span className="text-[9px] text-[#64748B] block mt-0.5">
                      فواتير، سندات، وتقارير
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('usr_employee_1')}
                    className="p-2.5 rounded-[10px] bg-white border border-[#E2E8F0] hover:border-[#582F8E] text-start transition-all cursor-pointer"
                  >
                    <span className="text-[11px] font-bold text-[#1E293B] block">
                      منة الله الشناوي
                    </span>
                    <span className="text-[10px] text-[#582F8E] font-semibold block">
                      منسق فعاليات (Employee)
                    </span>
                    <span className="text-[9px] text-[#64748B] block mt-0.5">
                      حجوزات، عملاء، وكتالوج
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('usr_staff_1')}
                    className="p-2.5 rounded-[10px] bg-white border border-[#E2E8F0] hover:border-[#582F8E] text-start transition-all cursor-pointer"
                  >
                    <span className="text-[11px] font-bold text-[#1E293B] block">
                      كريم عبد الهادي
                    </span>
                    <span className="text-[10px] text-[#582F8E] font-semibold block">
                      طاقم تشغيلي (Staff)
                    </span>
                    <span className="text-[9px] text-[#64748B] block mt-0.5">
                      عرض الحجوزات والمحادثات
                    </span>
                  </button>
                </div>
              </div>

              {/* Login Form */}
              <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                <Input
                  label="البريد الإلكتروني المهني"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ahmed@laylatelomr.eg"
                  icon={<Mail className="w-4 h-4" />}
                />
                <Input
                  label="كلمة المرور"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  icon={<Lock className="w-4 h-4" />}
                />

                {errorMsg && (
                  <p className="text-xs text-rose-600 bg-rose-50 p-2.5 rounded-lg border border-rose-200">
                    {errorMsg}
                  </p>
                )}

                <Button type="submit" variant="primary" className="w-full h-11 text-sm font-bold">
                  تسجيل الدخول إلى شريك يومك
                </Button>
              </form>
            </div>
          ) : (
            /* Register Form */
            <form
              onSubmit={(e) => {
                e.preventDefault();
                login('ahmed@laylatelomr.eg');
                const allBiz = storage.getBusinesses('prov_egypt_1');
                const matching = allBiz.find((b) => b.type === regBusinessType);
                if (matching) {
                  selectBusiness(matching.id);
                }
              }}
              className="space-y-3.5"
            >
              <Input
                label="اسم منشأة أو مجموعة خدمات الزفاف *"
                required
                value={regProviderName}
                onChange={(e) => setRegProviderName(e.target.value)}
                placeholder="مثال: مجموعة ليلة العمر للأفراح والخدمات"
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="اسم المدير / المالك *"
                  required
                  value={regFullName}
                  onChange={(e) => setRegFullName(e.target.value)}
                  placeholder="الاسم الكامل"
                />
                <Input
                  label="رقم الهاتف المحمول *"
                  required
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="+20 100 000 0000"
                  dir="ltr"
                />
              </div>

              <Input
                label="البريد الإلكتروني المهني *"
                type="email"
                required
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="admin@laylatelomr.eg"
              />

              <Select
                label="اختر نوع النشاط *"
                value={regBusinessType}
                onChange={(e) => setRegBusinessType(e.target.value as BusinessType)}
                options={CANONICAL_REGISTRATION_ACTIVITIES.map((act) => ({
                  value: act.id,
                  label: act.label,
                }))}
              />

              <Button type="submit" variant="primary" className="w-full h-11 text-sm font-bold">
                إنشاء حساب المنظومة والبدء
              </Button>
            </form>
          )}

          <div className="pt-3 border-t border-[#E2E8F0] text-center text-xs text-[#64748B]">
            نظام موحد · تصميم معتمد باللون البنفسجي الملكي والخط العربي الأصيل Cairo
          </div>
        </div>
      </div>
    </div>
  );
};
