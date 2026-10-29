import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Crown,
  Lock,
  Mail,
  ArrowRight,
  ArrowLeft,
  Building2,
  Sparkles,
  CheckCircle2,
  Phone,
  User,
  ShieldCheck,
  Layers,
  ChevronDown,
  X,
  Palette,
  Scissors,
  Music,
  Car,
  Flower2,
  Gem,
  Check,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Input, Select } from '../common/FormInputs';
import { CANONICAL_REGISTRATION_ACTIVITIES } from '../../data/modulesMeta';
import { BusinessType } from '../../types';
import { storage } from '../../services/storage';

// Icon mapping for the 9 canonical wedding sectors
const SECTOR_ICONS: Partial<Record<BusinessType, React.FC<{ className?: string }>>> = {
  wedding_hall: Building2,
  dresses: Sparkles,
  wedding_dresses: Sparkles,
  suits: User,
  groom_suits: User,
  dj: Music,
  cars: Car,
  wedding_cars: Car,
  makeup: Palette,
  barber: Scissors,
  flowers: Flower2,
  accessories: Gem,
};

export const AuthView: React.FC = () => {
  const { login, switchUser, selectBusiness } = useAuth();
  const { lang, toggleLang } = useLanguage();

  const [activeTab, setActiveTab] = useState<'register' | 'login'>('register');
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  // Login form state
  const [email, setEmail] = useState('ahmed@laylatelomr.eg');
  const [password, setPassword] = useState('password123');
  const [errorMsg, setErrorMsg] = useState('');

  // Register form state (canonical fields preserved 100%)
  const [regProviderName, setRegProviderName] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regBusinessType, setRegBusinessType] = useState<BusinessType>('wedding_hall');
  const [regError, setRegError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const success = login(email);
    if (!success) {
      setErrorMsg('البريد الإلكتروني غير مسجل في المنظومة. يمكنك استخدام الحسابات التجريبية أدناه.');
    }
  };

  const handleQuickLogin = (userId: string) => {
    switchUser(userId);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    if (!regProviderName.trim()) {
      setRegError('يرجى إدخال اسم المنشأة أو مجموعة خدمات الزفاف.');
      return;
    }
    if (!regFullName.trim()) {
      setRegError('يرجى إدخال اسم المدير أو المالك المسؤول.');
      return;
    }
    if (!regEmail.trim()) {
      setRegError('يرجى إدخال البريد الإلكتروني المهني.');
      return;
    }
    if (!regPhone.trim()) {
      setRegError('يرجى إدخال رقم الهاتف المحمول.');
      return;
    }

    setIsSubmitting(true);
    // Preserving 100% of the canonical registration submission contract
    setTimeout(() => {
      login('ahmed@laylatelomr.eg');
      const allBiz = storage.getBusinesses('prov_egypt_1');
      const matching = allBiz.find((b) => b.type === regBusinessType);
      if (matching) {
        selectBusiness(matching.id);
      }
      setIsSubmitting(false);
    }, 400);
  };

  return (
    <div
      className="min-h-screen bg-[#F8FAFC] text-[#1E293B] flex flex-col justify-between p-3 sm:p-6 lg:p-8 relative overflow-hidden font-['Cairo',sans-serif]"
      dir="rtl"
    >
      {/* ============================================================== */}
      {/* 1. ELEGANT GEOMETRIC BACKGROUND & SOFT LIGHT ACCENTS          */}
      {/* ============================================================== */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
        {/* Soft top-centered ambient light */}
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[650px] h-[350px] bg-gradient-to-b from-[#F3EAFA] via-[#F3EAFA]/40 to-transparent rounded-full blur-3xl opacity-75" />

        {/* Delicate Corner Accents */}
        <div className="absolute -top-24 -left-24 w-80 h-80 bg-[#582F8E]/5 rounded-full blur-2xl" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-[#7C43C7]/5 rounded-full blur-3xl" />

        {/* Architectural SVG Curved Waves & Concentric Arcs */}
        <svg
          className="absolute inset-0 w-full h-full opacity-60"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="purpleGradientLines" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#582F8E" stopOpacity="0.08" />
              <stop offset="50%" stopColor="#7C43C7" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#582F8E" stopOpacity="0.04" />
            </linearGradient>
          </defs>

          {/* Flowing Curved Tech Lines */}
          <path
            d="M -100,120 Q 300,280 800,100 T 1700,240"
            fill="none"
            stroke="url(#purpleGradientLines)"
            strokeWidth="1.2"
          />
          <path
            d="M -100,160 Q 350,320 850,140 T 1700,280"
            fill="none"
            stroke="url(#purpleGradientLines)"
            strokeWidth="0.8"
            strokeDasharray="4 4"
          />
          <path
            d="M -100,600 Q 500,420 1100,680 T 1800,500"
            fill="none"
            stroke="url(#purpleGradientLines)"
            strokeWidth="1.2"
          />
          <path
            d="M -100,640 Q 550,460 1150,720 T 1800,540"
            fill="none"
            stroke="url(#purpleGradientLines)"
            strokeWidth="0.8"
            strokeDasharray="5 5"
          />

          {/* Delicate Geometric Concentric Rings (Top Right) */}
          <circle cx="88%" cy="12%" r="140" fill="none" stroke="#582F8E" strokeOpacity="0.04" strokeWidth="1" />
          <circle cx="88%" cy="12%" r="90" fill="none" stroke="#582F8E" strokeOpacity="0.05" strokeWidth="1" />
          <circle cx="88%" cy="12%" r="40" fill="none" stroke="#582F8E" strokeOpacity="0.06" strokeWidth="1" />

          {/* Delicate Geometric Concentric Rings (Bottom Left) */}
          <circle cx="10%" cy="85%" r="160" fill="none" stroke="#7C43C7" strokeOpacity="0.04" strokeWidth="1" />
          <circle cx="10%" cy="85%" r="100" fill="none" stroke="#7C43C7" strokeOpacity="0.05" strokeWidth="1" />
        </svg>

        {/* Minimal Decorative Subtle Viewport Frame */}
        <div className="absolute inset-3 sm:inset-4 border border-[#582F8E]/10 rounded-[20px] pointer-events-none" />
      </div>

      {/* ============================================================== */}
      {/* 2. TOP BRAND HEADER & UTILITIES                               */}
      {/* ============================================================== */}
      <header className="relative z-10 w-full max-w-5xl mx-auto flex items-center justify-between py-2 sm:py-3">
        {/* Brand & Badge */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[12px] bg-gradient-to-tr from-[#582F8E] to-[#7C43C7] text-white flex items-center justify-center font-black text-sm shadow-[0_4px_14px_rgba(88,47,142,0.25)] ring-2 ring-white">
            <Crown className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-black text-sm sm:text-base text-[#1E293B] tracking-wide">YOUR DAY PARTNER</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F3EAFA] text-[#582F8E] border border-[#582F8E]/20">
                شريك يومك ERP
              </span>
            </div>
            <p className="text-[11px] text-[#64748B]">منظومة تكنولوجيا وحفلات الزفاف المتكاملة</p>
          </div>
        </div>

        {/* Header Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Quick Tab Switcher */}
          <div className="flex items-center bg-white border border-[#E2E8F0] p-1 rounded-[12px] shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveTab('register')}
              className={`px-3 py-1.5 text-xs font-bold rounded-[8px] transition-all cursor-pointer ${
                activeTab === 'register'
                  ? 'bg-[#582F8E] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
            >
              تسجيل مزود جديد
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('login')}
              className={`px-3 py-1.5 text-xs font-bold rounded-[8px] transition-all cursor-pointer ${
                activeTab === 'login'
                  ? 'bg-[#582F8E] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
            >
              تسجيل الدخول
            </button>
          </div>

          {/* Language Switcher */}
          <button
            onClick={toggleLang}
            className="text-xs font-bold text-[#64748B] hover:text-[#1E293B] bg-white border border-[#E2E8F0] px-3 py-1.5 rounded-[10px] shadow-2xs transition-colors cursor-pointer hidden sm:block"
          >
            {lang === 'ar' ? 'English' : 'عربي'}
          </button>
        </div>
      </header>

      {/* ============================================================== */}
      {/* 3. MAIN CONTENT: INTERACTIVE EXPANDING REGISTRATION COMPONENT   */}
      {/* ============================================================== */}
      <main className="relative z-10 w-full max-w-4xl mx-auto my-auto py-6 sm:py-8 flex flex-col items-center">
        {activeTab === 'register' ? (
          <div className="w-full flex flex-col items-center space-y-6">
            {/* Page Heading & Context */}
            <div className="text-center max-w-xl space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F3EAFA] text-xs font-bold text-[#582F8E] border border-[#582F8E]/20">
                <Sparkles className="w-3.5 h-3.5 text-[#582F8E]" />
                <span>انضمام مزودي خدمات الأعراس للمنظومة</span>
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#1E293B] tracking-tight leading-snug">
                ابدأ شراكتك مع Your Day Partner
              </h1>
              <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
                الخطوة الأولى لإنشاء حساب منشأتك والوصول إلى أدوات إدارة حجوزات وفواتير الأعراس المركزية في مصر
              </p>
            </div>

            {/* Micro Wedding Sectors Preview Bar */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 max-w-2xl px-2">
              {CANONICAL_REGISTRATION_ACTIVITIES.map((act) => {
                const IconComponent = SECTOR_ICONS[act.id] || Building2;
                const isSelected = regBusinessType === act.id;
                return (
                  <span
                    key={act.id}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all ${
                      isSelected
                        ? 'bg-[#582F8E] text-white shadow-2xs ring-1 ring-[#582F8E]'
                        : 'bg-white/80 text-[#64748B] border border-[#E2E8F0] hover:border-[#582F8E]/40'
                    }`}
                  >
                    <IconComponent className="w-3 h-3 shrink-0" />
                    <span>{act.label}</span>
                  </span>
                );
              })}
            </div>

            {/* ========================================================== */}
            {/* INTERACTIVE EXPANDING BUTTON & REGISTRATION CARD CONTAINER */}
            {/* ========================================================== */}
            <div className="w-full max-w-2xl">
              <AnimatePresence mode="wait">
                {!isExpanded ? (
                  /* ==================================================== */
                  /* STATE 1: COLLAPSED INTERACTIVE HERO EXPANDER BUTTON  */
                  /* ==================================================== */
                  <motion.div
                    key="collapsed-trigger"
                    initial={{ opacity: 0, y: 15, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -15, scale: 0.98 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="w-full bg-white border border-[#E2E8F0] rounded-[16px] p-6 shadow-[0_10px_30px_rgba(88,47,142,0.06)] text-center space-y-4"
                  >
                    <div className="w-12 h-12 rounded-full bg-[#F3EAFA] text-[#582F8E] flex items-center justify-center mx-auto shadow-xs">
                      <Sparkles className="w-6 h-6" />
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-[#1E293B]">جاهز لربط منشأتك بالمنظومة؟</h3>
                      <p className="text-xs text-[#64748B] max-w-md mx-auto">
                        اضغط لفتح استمارة التسجيل الرسمية وبدء تفعيل حساب مزود الخدمة عبر القطاعات الـ 9.
                      </p>
                    </div>

                    <div className="pt-2">
                      <motion.button
                        type="button"
                        onClick={() => setIsExpanded(true)}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#582F8E] hover:bg-[#7C43C7] text-white font-bold text-sm rounded-[12px] shadow-[0_4px_16px_rgba(88,47,142,0.25)] transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>إنشاء الحساب وبدء التسجيل</span>
                        <ArrowLeft className="w-4 h-4 rtl:rotate-0" />
                      </motion.button>
                    </div>

                    <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-center gap-4 text-[11px] text-[#64748B]">
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#582F8E]" />
                        حساب موحد لكافة الفروع
                      </span>
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#582F8E]" />
                        فواتير وسندات ضريبية 14%
                      </span>
                    </div>
                  </motion.div>
                ) : (
                  /* ==================================================== */
                  /* STATE 2: EXPANDED REGISTRATION FORM CARD             */
                  /* ==================================================== */
                  <motion.div
                    key="expanded-form"
                    initial={{ opacity: 0, y: 20, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -20, scale: 0.98 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="w-full bg-white border border-[#E2E8F0] rounded-[16px] shadow-[0_12px_36px_rgba(88,47,142,0.06)] overflow-hidden"
                  >
                    {/* Form Card Header */}
                    <div className="bg-gradient-to-r from-[#F8FAFC] via-[#F3EAFA]/30 to-[#F8FAFC] border-b border-[#E2E8F0] px-6 py-4 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-[10px] bg-[#582F8E] text-white flex items-center justify-center font-bold">
                          <Crown className="w-4 h-4" />
                        </div>
                        <div>
                          <h2 className="text-sm font-bold text-[#1E293B]">بيانات تسجيل منشأة خدمات الزفاف</h2>
                          <p className="text-[11px] text-[#64748B]">
                            أدخل البيانات الأساسية لبدء تهيئة حساب المنشأة والفروع
                          </p>
                        </div>
                      </div>

                      {/* Interactive Collapse Toggle */}
                      <button
                        type="button"
                        onClick={() => setIsExpanded(false)}
                        className="text-xs text-[#64748B] hover:text-[#582F8E] p-1.5 rounded-[8px] hover:bg-white border border-transparent hover:border-[#E2E8F0] transition flex items-center gap-1 cursor-pointer"
                        title="تصغير الاستمارة"
                      >
                        <span className="text-[11px] hidden sm:inline">تصغير</span>
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Registration Form Body */}
                    <form onSubmit={handleRegisterSubmit} className="p-6 sm:p-7 space-y-5">
                      {/* Section 1: Business Activity Visual Selector */}
                      <div className="space-y-2">
                        <label className="block text-xs font-bold text-[#1E293B]">
                          اختر النشاط الرئيسي لمنشأتك <span className="text-rose-600">*</span>
                        </label>

                        {/* Interactive 9-Sector Grid */}
                        <div className="grid grid-cols-3 gap-2">
                          {CANONICAL_REGISTRATION_ACTIVITIES.map((act) => {
                            const IconComponent = SECTOR_ICONS[act.id] || Building2;
                            const isSelected = regBusinessType === act.id;
                            return (
                              <button
                                key={act.id}
                                type="button"
                                onClick={() => setRegBusinessType(act.id)}
                                className={`flex items-center gap-2 p-2.5 rounded-[12px] border text-start transition-all cursor-pointer ${
                                  isSelected
                                    ? 'bg-[#F3EAFA] border-[#582F8E] text-[#582F8E] shadow-2xs ring-1 ring-[#582F8E]'
                                    : 'bg-[#FFFFFF] border-[#E2E8F0] hover:border-[#582F8E]/40 text-[#1E293B]'
                                }`}
                              >
                                <div
                                  className={`w-7 h-7 rounded-[8px] flex items-center justify-center shrink-0 ${
                                    isSelected ? 'bg-[#582F8E] text-white' : 'bg-[#F5F5F5] text-[#64748B]'
                                  }`}
                                >
                                  <IconComponent className="w-3.5 h-3.5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <span className="text-xs font-bold block truncate">{act.label}</span>
                                </div>
                                {isSelected && <Check className="w-3.5 h-3.5 text-[#582F8E] shrink-0" />}
                              </button>
                            );
                          })}
                        </div>

                        {/* Native Select fallback for Accessibility */}
                        <div className="hidden">
                          <Select
                            label="النشاط المختار"
                            value={regBusinessType}
                            onChange={(e) => setRegBusinessType(e.target.value as BusinessType)}
                            options={CANONICAL_REGISTRATION_ACTIVITIES.map((act) => ({
                              value: act.id,
                              label: act.label,
                            }))}
                          />
                        </div>
                      </div>

                      {/* Section 2: Business & Provider Identity */}
                      <div className="space-y-3.5 pt-2 border-t border-[#E2E8F0]">
                        <div className="text-[11px] font-bold text-[#64748B]">بيانات المنشأة والمالك المسؤول</div>

                        <Input
                          label="اسم منشأة أو مجموعة خدمات الزفاف *"
                          required
                          value={regProviderName}
                          onChange={(e) => setRegProviderName(e.target.value)}
                          placeholder="مثال: مجموعة ليلة العمر للأفراح والخدمات"
                          icon={<Building2 className="w-4 h-4" />}
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <Input
                            label="اسم المدير / المالك *"
                            required
                            value={regFullName}
                            onChange={(e) => setRegFullName(e.target.value)}
                            placeholder="الاسم الكامل"
                            icon={<User className="w-4 h-4" />}
                          />
                          <Input
                            label="رقم الهاتف المحمول *"
                            required
                            value={regPhone}
                            onChange={(e) => setRegPhone(e.target.value)}
                            placeholder="+20 100 000 0000"
                            dir="ltr"
                            icon={<Phone className="w-4 h-4" />}
                          />
                        </div>

                        <Input
                          label="البريد الإلكتروني المهني *"
                          type="email"
                          required
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="admin@laylatelomr.eg"
                          icon={<Mail className="w-4 h-4" />}
                        />
                      </div>

                      {/* Validation / Error Feedback */}
                      {regError && (
                        <div className="text-xs text-rose-700 bg-rose-50 p-2.5 rounded-[10px] border border-rose-200">
                          {regError}
                        </div>
                      )}

                      {/* Form Actions */}
                      <div className="pt-2 space-y-3">
                        <motion.button
                          type="submit"
                          disabled={isSubmitting}
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.99 }}
                          className="w-full h-11 bg-[#582F8E] hover:bg-[#7C43C7] text-white font-bold text-sm rounded-[12px] shadow-[0_4px_14px_rgba(88,47,142,0.25)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                        >
                          {isSubmitting ? (
                            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <>
                              <Sparkles className="w-4 h-4" />
                              <span>إنشاء حساب المنظومة والبدء</span>
                              <ArrowLeft className="w-4 h-4 rtl:rotate-0" />
                            </>
                          )}
                        </motion.button>

                        <div className="text-center text-xs text-[#64748B]">
                          لديك حساب مسجل بالفعل؟{' '}
                          <button
                            type="button"
                            onClick={() => setActiveTab('login')}
                            className="font-bold text-[#582F8E] hover:underline cursor-pointer"
                          >
                            تسجيل الدخول للمنظومة
                          </button>
                        </div>
                      </div>
                    </form>

                    {/* Form Card Footer Badges */}
                    <div className="bg-[#F8FAFC] border-t border-[#E2E8F0] px-6 py-3 flex flex-wrap items-center justify-between text-[11px] text-[#64748B] gap-2">
                      <span className="flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#582F8E]" />
                        حماية وعزل كامل للمستأجرين
                      </span>
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#582F8E]" />
                        متوافق مع معايير الضرائب المصرية 14%
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        ) : (
          /* ============================================================== */
          /* LOGIN TAB & DEVELOPER ROLE DEMO SWITCHER                       */
          /* ============================================================== */
          <motion.div
            key="login-container"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-xl bg-white border border-[#E2E8F0] rounded-[16px] shadow-[0_12px_36px_rgba(88,47,142,0.06)] p-6 sm:p-7 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h2 className="text-base font-bold text-[#1E293B]">تسجيل الدخول إلى شريك يومك</h2>
                <p className="text-xs text-[#64748B]">أدخل بيانات حسابك أو اختر أحد أدوار التجربة السريعة</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('register')}
                className="text-xs font-bold text-[#582F8E] hover:underline cursor-pointer"
              >
                تسجيل مزود جديد ←
              </button>
            </div>

            {/* Quick Demo Access Bar */}
            <div className="p-3.5 rounded-[12px] bg-[#F3EAFA]/60 border border-[#582F8E]/20 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#582F8E] block">
                  🧪 أداة تجربة الأدوار والصلاحيات (بيئة التطوير):
                </span>
                <span className="text-[10px] text-[#64748B]">اضغط لتسجيل الدخول فوراً</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickLogin('usr_owner_1')}
                  className="p-2.5 rounded-[10px] bg-white border border-[#E2E8F0] hover:border-[#582F8E] text-start transition-all cursor-pointer"
                >
                  <span className="text-[11px] font-bold text-[#1E293B] block">م. أحمد حسام</span>
                  <span className="text-[10px] text-[#582F8E] font-semibold block">المالك (Owner)</span>
                  <span className="text-[9px] text-[#64748B] block mt-0.5">صلاحيات كاملة</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('usr_manager_1')}
                  className="p-2.5 rounded-[10px] bg-white border border-[#E2E8F0] hover:border-[#582F8E] text-start transition-all cursor-pointer"
                >
                  <span className="text-[11px] font-bold text-[#1E293B] block">أ. نورهان السعدني</span>
                  <span className="text-[10px] text-[#582F8E] font-semibold block">مدير عام (Manager)</span>
                  <span className="text-[9px] text-[#64748B] block mt-0.5">إدارة العمليات</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('usr_branch_mgr_1')}
                  className="p-2.5 rounded-[10px] bg-white border border-[#E2E8F0] hover:border-[#582F8E] text-start transition-all cursor-pointer"
                >
                  <span className="text-[11px] font-bold text-[#1E293B] block">أ. طارق عبد العزيز</span>
                  <span className="text-[10px] text-[#582F8E] font-semibold block">مدير فرع (Branch)</span>
                  <span className="text-[9px] text-[#64748B] block mt-0.5">التجمع الخامس</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('usr_accountant_1')}
                  className="p-2.5 rounded-[10px] bg-white border border-[#E2E8F0] hover:border-[#582F8E] text-start transition-all cursor-pointer"
                >
                  <span className="text-[11px] font-bold text-[#1E293B] block">أ. محمود عبد الرحمن</span>
                  <span className="text-[10px] text-[#582F8E] font-semibold block">محاسب (Accountant)</span>
                  <span className="text-[9px] text-[#64748B] block mt-0.5">فواتير وتقارير</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('usr_employee_1')}
                  className="p-2.5 rounded-[10px] bg-white border border-[#E2E8F0] hover:border-[#582F8E] text-start transition-all cursor-pointer"
                >
                  <span className="text-[11px] font-bold text-[#1E293B] block">منة الله الشناوي</span>
                  <span className="text-[10px] text-[#582F8E] font-semibold block">منسقة (Employee)</span>
                  <span className="text-[9px] text-[#64748B] block mt-0.5">حجوزات وكتالوج</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('usr_staff_1')}
                  className="p-2.5 rounded-[10px] bg-white border border-[#E2E8F0] hover:border-[#582F8E] text-start transition-all cursor-pointer"
                >
                  <span className="text-[11px] font-bold text-[#1E293B] block">كريم عبد الهادي</span>
                  <span className="text-[10px] text-[#582F8E] font-semibold block">طاقم (Staff)</span>
                  <span className="text-[9px] text-[#64748B] block mt-0.5">عرض الحجوزات</span>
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

              <button
                type="submit"
                className="w-full h-11 bg-[#582F8E] hover:bg-[#7C43C7] text-white font-bold text-sm rounded-[12px] shadow-[0_4px_14px_rgba(88,47,142,0.25)] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>تسجيل الدخول إلى شريك يومك</span>
                <ArrowLeft className="w-4 h-4 rtl:rotate-0" />
              </button>
            </form>
          </motion.div>
        )}
      </main>

      {/* ============================================================== */}
      {/* 4. FOOTER                                                     */}
      {/* ============================================================== */}
      <footer className="relative z-10 w-full max-w-5xl mx-auto py-3 border-t border-[#E2E8F0] text-center text-xs text-[#64748B] flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>منظومة Your Day Partner • SaaS ERP السحابي لمزودي خدمات الأعراس بمصر</span>
        </div>
        <div className="text-[11px] text-[#64748B]">
          تصميم معتمد بالبنفسجي الملكي <span className="text-[#582F8E] font-bold">#582F8E</span> والخط العربي الأصيل Cairo
        </div>
      </footer>
    </div>
  );
};
