import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Crown,
  Lock,
  Mail,
  ArrowLeft,
  Building2,
  Sparkles,
  CheckCircle2,
  Phone,
  User,
  ShieldCheck,
  Palette,
  Scissors,
  Music,
  Car,
  Flower2,
  Gem,
  Check,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Input } from '../common/FormInputs';
import { CANONICAL_REGISTRATION_ACTIVITIES } from '../../data/modulesMeta';
import { BusinessType } from '../../types';
import { storage } from '../../services/storage';
import { GoogleSignInButton } from '../auth/GoogleSignInButton';

// Sector specific metadata for the 9 canonical wedding sectors
interface SectorCardInfo {
  id: BusinessType;
  title: string;
  shortDesc: string;
  icon: React.FC<{ className?: string }>;
}

const WEDDING_SECTORS: SectorCardInfo[] = [
  {
    id: 'wedding_hall',
    title: 'قاعات الزفاف',
    shortDesc: 'حجوزات القاعات، السعة، وباقات الضيافة',
    icon: Building2,
  },
  {
    id: 'dresses',
    title: 'فساتين الزفاف',
    shortDesc: 'المقاسات، البروفات، وإدارة التأجير والبيع',
    icon: Sparkles,
  },
  {
    id: 'suits',
    title: 'بدل الزفاف',
    shortDesc: 'بدلات العريس الرسمية، الخياطة والتعديل',
    icon: User,
  },
  {
    id: 'dj',
    title: 'دي جي والصوتيات',
    shortDesc: 'تجهيزات الصوت والإضاءة وقوائم الحفلات',
    icon: Music,
  },
  {
    id: 'cars',
    title: 'سيارات الزفاف',
    shortDesc: 'أسطول السيارات الفاخرة والسائقين وخطوط السير',
    icon: Car,
  },
  {
    id: 'makeup',
    title: 'التجميل والميكاب',
    shortDesc: 'مواعيد تجهيز العروس وباقات الميك اب',
    icon: Palette,
  },
  {
    id: 'barber',
    title: 'الحلاقة وتجهيز العريس',
    shortDesc: 'باقات يوم الزفاف، العناية بالبشرة والحلاقة',
    icon: Scissors,
  },
  {
    id: 'flowers',
    title: 'الزهور والكوشة',
    shortDesc: 'مسكات العرائس، تزيين القاعات وتنسيق الورود',
    icon: Flower2,
  },
  {
    id: 'accessories',
    title: 'مجوهرات وإكسسوارات العروس',
    shortDesc: 'أطقم المجوهرات، التيجان، الطرح والساعات الفاخرة',
    icon: Gem,
  },
];

export const AuthView: React.FC = () => {
  const { login, registerProvider, switchUser, selectBusiness, lastAuthError, isCoreHttpMode } =
    useAuth();
  const { lang, toggleLang } = useLanguage();

  // Tabs: 'register' | 'login'
  const [activeTab, setActiveTab] = useState<'register' | 'login'>('register');

  // Interactive expanding pattern: starts in collapsed Hero CTA state
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // Login form state
  const [email, setEmail] = useState('ahmed@laylatelomr.eg');
  const [password, setPassword] = useState('password123');
  const [errorMsg, setErrorMsg] = useState('');

  // Register form state (canonical contracts preserved 100%)
  const [regProviderName, setRegProviderName] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regBusinessType, setRegBusinessType] = useState<BusinessType>('wedding_hall');
  const [regPassword, setRegPassword] = useState('');
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      // In http mode the password is sent to Core and discarded; in local mode
      // it is ignored by the contract (no credential is checked locally).
      const success = await login(email, password);
      if (!success) {
        // Prefer the classified Arabic message from the error catalog; never
        // render raw server text.
        setErrorMsg(
          lastAuthError?.messageAr ||
            'البريد الإلكتروني غير مسجل في المنظومة. يمكنك استخدام الحسابات التجريبية أدناه.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickLogin = (userId: string) => {
    // The development identity switcher only exists in local mode. In http mode
    // identity comes from Core and cannot be assumed.
    if (isCoreHttpMode) return;
    switchUser(userId);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    setRegSuccess('');

    if (!regProviderName.trim()) {
      setRegError('يرجى إدخال اسم منشأة أو مجموعة خدمات الزفاف.');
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
    if (regPassword.length < 8) {
      setRegError('كلمة المرور يجب أن تكون 8 أحرف على الأقل.');
      return;
    }

    setIsSubmitting(true);
    try {
      // The real endpoint, not /auth/staff/login. A failure comes back as a
      // sentence from describeSignupFailure — including Core's own code and
      // message — so the button can never look unresponsive.
      const failure = await registerProvider({
        providerName: regProviderName.trim(),
        ownerName: regFullName.trim(),
        email: regEmail.trim(),
        phone: regPhone.trim(),
        password: regPassword,
        businessName: regProviderName.trim(),
        businessType: regBusinessType,
      });

      if (failure) {
        setRegError(failure);
        return;
      }

      // Registration created the account; it did not sign anyone in. Say so and
      // move to the sign-in form with the email already filled.
      setRegSuccess('تم إنشاء حساب المنشأة. سجّل الدخول بالبريد وكلمة المرور لبدء العمل.');
      setEmail(regEmail.trim());
      setPassword('');
      setRegPassword('');
      setTimeout(() => setActiveTab('login'), 900);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-[#F8FAFC] text-[#1E293B] flex flex-col justify-between p-3 sm:p-6 lg:p-8 relative overflow-hidden font-['Cairo',sans-serif]"
      dir="rtl"
    >
      {/* ============================================================== */}
      {/* 1. SOFT ELEGANT BACKGROUND & ARCHITECTURAL PURPLE ACCENTS     */}
      {/* ============================================================== */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
        {/* Soft radial purple glow at top center */}
        <div className="absolute -top-36 left-1/2 -translate-x-1/2 w-[700px] h-[380px] bg-gradient-to-b from-[#F3EAFA] via-[#F3EAFA]/30 to-transparent rounded-full blur-3xl opacity-80" />

        {/* Ambient corners */}
        <div className="absolute -top-20 -left-20 w-72 h-72 bg-[#582F8E]/5 rounded-full blur-2xl" />
        <div className="absolute -bottom-24 -right-24 w-88 h-88 bg-[#7C43C7]/5 rounded-full blur-3xl" />

        {/* Subtle architectural curved lines & concentric arcs */}
        <svg
          className="absolute inset-0 w-full h-full opacity-55"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="purpleLines" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#582F8E" stopOpacity="0.08" />
              <stop offset="50%" stopColor="#7C43C7" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#582F8E" stopOpacity="0.04" />
            </linearGradient>
          </defs>

          {/* Elegant sinusoidal structural curves */}
          <path
            d="M -80,140 Q 350,290 850,110 T 1750,250"
            fill="none"
            stroke="url(#purpleLines)"
            strokeWidth="1.2"
          />
          <path
            d="M -80,180 Q 400,330 900,150 T 1750,290"
            fill="none"
            stroke="url(#purpleLines)"
            strokeWidth="0.8"
            strokeDasharray="4 4"
          />
          <path
            d="M -80,620 Q 550,440 1150,700 T 1850,520"
            fill="none"
            stroke="url(#purpleLines)"
            strokeWidth="1.2"
          />

          {/* Thin concentric geometric rings */}
          <circle cx="86%" cy="14%" r="130" fill="none" stroke="#582F8E" strokeOpacity="0.05" strokeWidth="1" />
          <circle cx="86%" cy="14%" r="80" fill="none" stroke="#582F8E" strokeOpacity="0.06" strokeWidth="1" />
          <circle cx="12%" cy="84%" r="150" fill="none" stroke="#7C43C7" strokeOpacity="0.04" strokeWidth="1" />
        </svg>

        {/* Subtle decorative frame */}
        <div className="absolute inset-3 sm:inset-4 border border-[#582F8E]/10 rounded-[20px] pointer-events-none" />
      </div>

      {/* ============================================================== */}
      {/* 2. TOP BRAND HEADER                                            */}
      {/* ============================================================== */}
      <header className="relative z-10 w-full max-w-5xl mx-auto flex items-center justify-between py-2 sm:py-3">
        {/* Brand identity */}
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
            <p className="text-[11px] text-[#64748B]">نظام إدارة وتشغيل خدمات وحفلات الزفاف</p>
          </div>
        </div>

        {/* Header navigation controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              if (activeTab === 'register') {
                setActiveTab('login');
              } else {
                setActiveTab('register');
              }
            }}
            className="text-xs font-bold px-3.5 py-1.5 rounded-[10px] border border-[#E2E8F0] bg-white text-[#582F8E] hover:bg-[#F3EAFA]/50 transition-colors shadow-2xs cursor-pointer"
          >
            {activeTab === 'register' ? 'تسجيل الدخول' : 'تسجيل مزود جديد'}
          </button>

          <button
            onClick={toggleLang}
            className="text-xs font-bold text-[#64748B] hover:text-[#1E293B] bg-white border border-[#E2E8F0] px-3 py-1.5 rounded-[10px] shadow-2xs transition-colors cursor-pointer hidden sm:block"
          >
            {lang === 'ar' ? 'English' : 'عربي'}
          </button>
        </div>
      </header>

      {/* ============================================================== */}
      {/* 3. MAIN WORKSPACE: HERO BUTTON EXPANDABLE REGISTRATION         */}
      {/* ============================================================== */}
      <main className="relative z-10 w-full max-w-4xl mx-auto my-auto py-4 sm:py-8 flex flex-col items-center">
        {activeTab === 'register' ? (
          <div className="w-full flex flex-col items-center">
            <AnimatePresence mode="wait">
              {!isExpanded ? (
                /* ==================================================== */
                /* STATE 1: COLLAPSED REGISTRATION HERO & EXPANDING CTA */
                /* ==================================================== */
                <motion.div
                  key="hero-collapsed"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full max-w-2xl text-center space-y-6 py-6 sm:py-10"
                >
                  {/* Badge */}
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F3EAFA] text-xs font-bold text-[#582F8E] border border-[#582F8E]/20 shadow-2xs">
                    <Sparkles className="w-3.5 h-3.5 text-[#582F8E]" />
                    <span>شريك يومك — Your Day Partner</span>
                  </div>

                  {/* Main Hero Heading */}
                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#1E293B] tracking-tight leading-[1.25]">
                    ابدأ إدارة نشاطك <span className="text-[#582F8E]">في عالم الأعراس باحتراف</span>
                  </h1>

                  {/* Hero Description */}
                  <p className="text-sm sm:text-base text-[#64748B] max-w-xl mx-auto leading-relaxed">
                    نظام متكامل لإدارة نشاطك، فروعك، عملائك، حجوزاتك وعملياتك من مكان واحد مصمم خصيصًا لمزودي خدمات الأعراس.
                  </p>

                  {/* Interactive Expanding Hero CTA Button */}
                  <div className="pt-2 flex flex-col items-center gap-4">
                    <motion.button
                      type="button"
                      onClick={() => setIsExpanded(true)}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="group relative inline-flex items-center gap-3 px-8 py-4 bg-[#582F8E] hover:bg-[#7C43C7] text-white font-bold text-base rounded-[14px] shadow-[0_10px_25px_rgba(88,47,142,0.3)] transition-all cursor-pointer select-none"
                    >
                      <Sparkles className="w-5 h-5 text-white/90 group-hover:rotate-12 transition-transform" />
                      <span>إنشاء حساب مزود خدمة</span>
                      <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                    </motion.button>

                    {/* Subtle Sector Indicators */}
                    <p className="text-xs text-[#64748B]">
                      يدعم 9 قطاعات متخصصة: قاعات • فساتين • بدلات • دي جي • سيارات • تجميل • حلاقة • زهور • إكسسوارات
                    </p>
                  </div>

                  {/* Key Highlights */}
                  <div className="pt-6 border-t border-[#E2E8F0]/80 flex flex-wrap items-center justify-center gap-4 sm:gap-8 text-xs text-[#64748B]">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#582F8E]" />
                      <span>حساب موحد لكافة الفروع والموظفين</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#582F8E]" />
                      <span>فواتير ضريبية 14% وسندات قبض EGP</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#582F8E]" />
                      <span>عزل آمن وخاص لبيانات منشأتك</span>
                    </div>
                  </div>
                </motion.div>
              ) : (
                /* ==================================================== */
                /* STATE 2: EXPANDED REGISTRATION FORM CARD             */
                /* ==================================================== */
                <motion.div
                  key="registration-expanded-card"
                  initial={{ opacity: 0, scale: 0.94, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: 20 }}
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full max-w-3xl bg-white border border-[#E2E8F0] rounded-[16px] shadow-[0_12px_40px_rgba(88,47,142,0.08)] overflow-hidden"
                >
                  {/* Card Header & Close Control */}
                  <div className="bg-gradient-to-r from-[#F8FAFC] via-[#F3EAFA]/25 to-[#F8FAFC] border-b border-[#E2E8F0] px-5 sm:px-7 py-4 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#582F8E]" />
                        <h2 className="text-base sm:text-lg font-bold text-[#1E293B]">أنشئ حساب نشاطك</h2>
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        ابدأ بإعداد نشاطك على Your Day Partner — سيحدد اختيار النشاط موديول الـ ERP الأنسب لمنشأتك
                      </p>
                    </div>

                    {/* Smooth Collapse Toggle */}
                    <button
                      type="button"
                      onClick={() => setIsExpanded(false)}
                      className="text-xs text-[#64748B] hover:text-[#582F8E] p-2 rounded-[10px] hover:bg-white border border-transparent hover:border-[#E2E8F0] transition flex items-center gap-1 cursor-pointer"
                      title="تصغير الاستمارة والعودة للرئيسية"
                      aria-label="تصغير الاستمارة"
                    >
                      <span className="hidden sm:inline font-semibold">تصغير</span>
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Form Container */}
                  <form onSubmit={handleRegisterSubmit} className="p-5 sm:p-7 space-y-6">
                    {/* ------------------------------------------------ */}
                    {/* SECTION 1: 9-SECTOR INTERACTIVE GRID (HIGHLIGHT) */}
                    {/* ------------------------------------------------ */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-bold text-[#1E293B]">
                          اختر نوع نشاطك في عالم الأعراس <span className="text-rose-600">*</span>
                        </label>
                        <span className="text-[11px] text-[#64748B]">9 قطاعات متخصصة</span>
                      </div>

                      {/* Responsive Grid: 2 columns on mobile, 3 columns on tablet/desktop */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {WEDDING_SECTORS.map((sec) => {
                          const IconComp = sec.icon;
                          const isSelected = regBusinessType === sec.id;
                          return (
                            <button
                              key={sec.id}
                              type="button"
                              onClick={() => setRegBusinessType(sec.id)}
                              className={`relative p-3 rounded-[14px] border text-start transition-all cursor-pointer flex flex-col justify-between min-h-[92px] ${
                                isSelected
                                  ? 'bg-[#F3EAFA] border-[#582F8E] text-[#582F8E] shadow-[0_4px_16px_rgba(88,47,142,0.12)] ring-1 ring-[#582F8E]'
                                  : 'bg-white border-[#E2E8F0] hover:border-[#582F8E]/40 text-[#1E293B]'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-1 w-full">
                                <div
                                  className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 ${
                                    isSelected ? 'bg-[#582F8E] text-white shadow-2xs' : 'bg-[#F5F5F5] text-[#64748B]'
                                  }`}
                                >
                                  <IconComp className="w-4 h-4" />
                                </div>
                                {isSelected && (
                                  <span className="w-5 h-5 rounded-full bg-[#582F8E] text-white flex items-center justify-center shrink-0">
                                    <Check className="w-3 h-3" />
                                  </span>
                                )}
                              </div>

                              <div className="mt-2">
                                <div className="text-xs font-bold block truncate">{sec.title}</div>
                                <div className="text-[10px] text-[#64748B] line-clamp-1 mt-0.5 font-medium">
                                  {sec.shortDesc}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* ------------------------------------------------ */}
                    {/* SECTION 2: CANONICAL REGISTRATION DETAILS        */}
                    {/* ------------------------------------------------ */}
                    <div className="space-y-3.5 pt-4 border-t border-[#E2E8F0]">
                      <div className="text-xs font-bold text-[#1E293B]">بيانات المنشأة والمسؤول الأساسية</div>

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
                          label="اسم المدير / المالك المسؤول *"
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

                      <Input
                        label="كلمة مرور حساب المالك *"
                        type="password"
                        required
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="8 أحرف على الأقل"
                        dir="ltr"
                        icon={<Lock className="w-4 h-4" />}
                      />
                    </div>

                    {/* Error display */}
                    {regError && (
                      <div
                        role="alert"
                        className="text-xs text-rose-700 bg-rose-50 p-2.5 rounded-[10px] border border-rose-200"
                      >
                        {regError}
                      </div>
                    )}

                    {regSuccess && (
                      <div
                        role="status"
                        className="text-xs text-emerald-800 bg-emerald-50 p-2.5 rounded-[10px] border border-emerald-200"
                      >
                        {regSuccess}
                      </div>
                    )}

                    {/* ------------------------------------------------ */}
                    {/* SECTION 3: ACTIONS & LOGIN TOGGLE                */}
                    {/* ------------------------------------------------ */}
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
                            <span>{isSubmitting ? 'جارٍ إنشاء الحساب…' : 'إنشاء حساب المنظومة والبدء'}</span>
                            <ArrowLeft className="w-4 h-4" />
                          </>
                        )}
                      </motion.button>

                      <div className="text-center text-xs text-[#64748B]">
                        لديك حساب بالفعل؟{' '}
                        <button
                          type="button"
                          onClick={() => setActiveTab('login')}
                          className="font-bold text-[#582F8E] hover:underline cursor-pointer"
                        >
                          تسجيل الدخول
                        </button>
                      </div>
                    </div>
                  </form>

                  {/* Card Security Footer */}
                  <div className="bg-[#F8FAFC] border-t border-[#E2E8F0] px-5 sm:px-7 py-3 flex flex-wrap items-center justify-between text-[11px] text-[#64748B] gap-2">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#582F8E]" />
                      تسجيل آمن ومحمي لمنشآت الأعراس
                    </span>
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#582F8E]" />
                      معتمد بالضريبة المصرية 14% EGP
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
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
                onClick={() => {
                  setActiveTab('register');
                  setIsExpanded(true);
                }}
                className="text-xs font-bold text-[#582F8E] hover:underline cursor-pointer"
              >
                إنشاء حساب جديد ←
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
                disabled={isSubmitting}
                className="w-full h-11 bg-[#582F8E] hover:bg-[#7C43C7] text-white font-bold text-sm rounded-[12px] shadow-[0_4px_14px_rgba(88,47,142,0.25)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <span>تسجيل الدخول إلى شريك يومك</span>
                <ArrowLeft className="w-4 h-4" />
              </button>

              {/* Only rendered against real Core — it needs a server to verify. */}
              <div className="flex items-center gap-3 pt-1">
                <span className="flex-1 h-px bg-[#E2E8F0]" />
                <span className="text-[11px] text-[#64748B]">أو</span>
                <span className="flex-1 h-px bg-[#E2E8F0]" />
              </div>
              <GoogleSignInButton onError={setErrorMsg} />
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
