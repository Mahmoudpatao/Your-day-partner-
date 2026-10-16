import React, { useState } from 'react';
import {
  Building2,
  MapPin,
  Plus,
  ShieldCheck,
  RefreshCw,
  Globe,
  Check,
  Layers,
  Save,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { storage } from '../../services/storage';
import { Branch } from '../../types';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { Input, Select } from '../common/FormInputs';
import { BUSINESS_MODULES, CANONICAL_MODULE_KEYS } from '../../data/modulesMeta';

export const SettingsView: React.FC = () => {
  const { currentProvider, currentBusiness, refreshState } = useAuth();
  const { t, lang, setLang } = useLanguage();

  const [branches, setBranches] = useState<Branch[]>(() =>
    storage.getBranches(currentBusiness?.id)
  );
  const [isAddBranchModalOpen, setIsAddBranchModalOpen] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);

  // New branch form
  const [branchName, setBranchName] = useState('');
  const [branchNameEn, setBranchNameEn] = useState('');
  const [branchCity, setBranchCity] = useState('القاهرة');
  const [branchAddress, setBranchAddress] = useState('');
  const [branchPhone, setBranchPhone] = useState('');
  const [branchCapacity, setBranchCapacity] = useState('200');

  // Provider editable state
  const [provName, setProvName] = useState(currentProvider?.name || '');
  const [provLegalName, setProvLegalName] = useState(currentProvider?.legalName || '');
  const [provCr, setProvCr] = useState(currentProvider?.commercialRegistrationNumber || '');
  const [provTax, setProvTax] = useState(currentProvider?.taxRegistrationNumber || '');
  const [provTaxRate, setProvTaxRate] = useState(String(currentProvider?.taxRate ?? 14));
  const [provIsTaxEnabled, setProvIsTaxEnabled] = useState(currentProvider?.isTaxEnabled ?? true);
  const [provCurrency, setProvCurrency] = useState(currentProvider?.currency || 'EGP');
  const [provInvoicePrefix, setProvInvoicePrefix] = useState(currentProvider?.invoiceSettings?.prefix || 'INV-EG');
  const [provPaymentTerms, setProvPaymentTerms] = useState(String(currentProvider?.invoiceSettings?.paymentTermsDays ?? 14));
  const [provFooterNotes, setProvFooterNotes] = useState(currentProvider?.invoiceSettings?.footerNotes || '');
  const [provPhone, setProvPhone] = useState(currentProvider?.phone || '');
  const [provEmail, setProvEmail] = useState(currentProvider?.email || '');
  const [provCity, setProvCity] = useState(currentProvider?.city || 'القاهرة');
  const [provAddress, setProvAddress] = useState(currentProvider?.address || '');
  const [saveSuccess, setSaveSuccess] = useState(false);

  const reloadData = () => {
    setBranches(storage.getBranches(currentBusiness?.id));
  };

  const handleSaveProvider = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProvider) return;
    const updated = {
      ...currentProvider,
      name: provName,
      legalName: provLegalName,
      commercialRegistrationNumber: provCr,
      taxRegistrationNumber: provTax,
      taxRate: parseFloat(provTaxRate) || 0,
      isTaxEnabled: provIsTaxEnabled,
      currency: provCurrency,
      city: provCity,
      address: provAddress,
      phone: provPhone,
      email: provEmail,
      invoiceSettings: {
        prefix: provInvoicePrefix,
        paymentTermsDays: parseInt(provPaymentTerms, 10) || 14,
        footerNotes: provFooterNotes,
        showTaxBreakdown: true,
      },
    };
    storage.updateProvider(updated);
    refreshState();
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleAddBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchName) return;

    const newBranch: Branch = {
      id: 'br_' + Date.now(),
      businessId: currentBusiness?.id || 'biz_hall_1',
      providerId: currentProvider?.id || 'prov_egypt_1',
      name: branchName,
      nameEn: branchNameEn || branchName,
      code: `CAI-${Date.now().toString().slice(-4)}`,
      city: branchCity,
      address: branchAddress,
      phone: branchPhone || '+20 2 2810 5000',
      isActive: true,
      capacity: parseInt(branchCapacity, 10) || 100,
      createdAt: new Date().toISOString(),
    };

    storage.saveBranch(newBranch);
    setIsAddBranchModalOpen(false);
    setBranchName('');
    setBranchNameEn('');
    setBranchAddress('');
    reloadData();
    refreshState();
  };

  const handleResetData = () => {
    storage.resetToDefaults();
    setIsResetConfirmOpen(false);
    window.location.reload();
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div>
        <h2 className="text-lg font-bold text-[#1E293B]">{t('nav.settings')}</h2>
        <p className="text-xs text-[#64748B]">
          بيانات المزود القانونية، الإعدادات الضريبية (مصر)، إدارة الفروع، والصلاحيات
        </p>
      </div>

      {/* Provider Legal Profile & Tax Settings */}
      <Card className="p-6">
        <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0] mb-5">
          <div>
            <h3 className="text-sm font-bold text-[#1E293B]">
              الملف المؤسسي وإعدادات الضرائب والفواتير (مصر)
            </h3>
            <p className="text-xs text-[#64748B]">
              تكوين الحساب القانوني، أرقام السجل والتسجيل الضريبي، ونسبة ضريبة القيمة المضافة القابلة للتعديل
            </p>
          </div>
          {saveSuccess && (
            <span className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-md font-semibold flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              تم حفظ البيانات بنجاح
            </span>
          )}
        </div>

        <form onSubmit={handleSaveProvider} className="space-y-5">
          {/* Business & Legal Info */}
          <div>
            <h4 className="text-xs font-bold text-[#582F8E] mb-3">بيانات التسجيل التجاري والقانوني</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="الاسم التجاري للمنظومة *"
                value={provName}
                onChange={(e) => setProvName(e.target.value)}
                placeholder="مجموعة ليلة العمر لإدارة وخدمات الأعراس"
              />
              <Input
                label="الاسم القانوني للشركة / المنشأة *"
                value={provLegalName}
                onChange={(e) => setProvLegalName(e.target.value)}
                placeholder="شركة ليلة العمر لتنظيم الحفلات ش.م.م"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
              <Input
                label="رقم التسجيل الضريبي (مصلحة الضرائب المصرية) *"
                value={provTax}
                onChange={(e) => setProvTax(e.target.value)}
                placeholder="مثال: 450-892-311"
                dir="ltr"
              />
              <Input
                label="رقم السجل التجاري *"
                value={provCr}
                onChange={(e) => setProvCr(e.target.value)}
                placeholder="مثال: 198420"
                dir="ltr"
              />
            </div>
          </div>

          {/* Configurable Tax & Currency Engine */}
          <div className="pt-4 border-t border-[#E2E8F0]">
            <h4 className="text-xs font-bold text-[#582F8E] mb-3">إعدادات العملة والضريبة القابلة للتخصيص</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Select
                label="العملة الرسمية للنظام *"
                value={provCurrency}
                onChange={(e) => setProvCurrency(e.target.value)}
                options={[
                  { value: 'EGP', label: 'الجنيه المصري (EGP / ج.م)' },
                  { value: 'USD', label: 'الدولار الأمريكي (USD / $)' },
                  { value: 'EUR', label: 'اليورو (EUR / €)' },
                  { value: 'GBP', label: 'الجنيه الإسترليني (GBP / £)' },
                ]}
              />
              <Input
                label="نسبة ضريبة القيمة المضافة (%)"
                type="number"
                step="0.5"
                value={provTaxRate}
                onChange={(e) => setProvTaxRate(e.target.value)}
                placeholder="14 (النسبة القياسية بمصر)"
              />
              <div className="flex flex-col justify-center">
                <span className="text-xs font-medium text-[#1E293B] mb-2">تطبيق الضريبة على الفواتير</span>
                <label className="flex items-center gap-2 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={provIsTaxEnabled}
                    onChange={(e) => setProvIsTaxEnabled(e.target.checked)}
                    className="w-4 h-4 text-[#582F8E] rounded focus:ring-[#582F8E]"
                  />
                  <span className="font-semibold text-[#1E293B]">
                    {provIsTaxEnabled ? 'الضريبة مفعلة في الحساب' : 'معفى / غير خاضع للضريبة'}
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Invoice Settings */}
          <div className="pt-4 border-t border-[#E2E8F0]">
            <h4 className="text-xs font-bold text-[#582F8E] mb-3">إعدادات ترقيم وطباعة الفواتير</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="بادئة أرقام الفواتير (Prefix)"
                value={provInvoicePrefix}
                onChange={(e) => setProvInvoicePrefix(e.target.value)}
                placeholder="INV-EG"
              />
              <Input
                label="مهلة استحقاق الفاتورة الافتراضية (بالأيام)"
                type="number"
                value={provPaymentTerms}
                onChange={(e) => setProvPaymentTerms(e.target.value)}
              />
            </div>
            <div className="mt-3">
              <Input
                label="ملاحظات وتذييل الفاتورة القانونية"
                value={provFooterNotes}
                onChange={(e) => setProvFooterNotes(e.target.value)}
                placeholder="فاتورة ضريبية رسمية خاضعة لأحكام قانون الضريبة على القيمة المضافة بمصر"
              />
            </div>
          </div>

          {/* Contact & Location */}
          <div className="pt-4 border-t border-[#E2E8F0]">
            <h4 className="text-xs font-bold text-[#582F8E] mb-3">بيانات التواصل والمقر الرئيسي</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Select
                label="المحافظة / المدينة *"
                value={provCity}
                onChange={(e) => setProvCity(e.target.value)}
                options={[
                  { value: 'القاهرة', label: 'القاهرة' },
                  { value: 'القاهرة الجديدة', label: 'القاهرة الجديدة (التجمع)' },
                  { value: 'الجيزة', label: 'الجيزة' },
                  { value: 'الشيخ زايد', label: 'الشيخ زايد - 6 أكتوبر' },
                  { value: 'الإسكندرية', label: 'الإسكندرية' },
                  { value: 'المنصورة', label: 'المنصورة' },
                  { value: 'طنطا', label: 'طنطا' },
                  { value: 'أسيوط', label: 'أسيوط' },
                ]}
              />
              <Input
                label="رقم الهاتف"
                value={provPhone}
                onChange={(e) => setProvPhone(e.target.value)}
                dir="ltr"
              />
              <Input
                label="البريد الإلكتروني المعتمد"
                type="email"
                value={provEmail}
                onChange={(e) => setProvEmail(e.target.value)}
              />
            </div>
            <div className="mt-3">
              <Input
                label="العنوان التفصيلي للمقر"
                value={provAddress}
                onChange={(e) => setProvAddress(e.target.value)}
                placeholder="شارع التسعين الشمالي، مجمع البنوك، التجمع الخامس"
              />
            </div>
          </div>

          <div className="flex justify-end pt-3">
            <Button
              type="submit"
              variant="primary"
              icon={<Save className="w-4 h-4" />}
            >
              حفظ التعديلات والإعدادات
            </Button>
          </div>
        </form>
      </Card>

      {/* Branches Management for Current Business */}
      <Card className="p-6">
        <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0] mb-4">
          <div>
            <h3 className="text-sm font-bold text-[#1E293B]">
              فروع النشاط التجاري الحالي ({currentBusiness?.name})
            </h3>
            <p className="text-xs text-[#64748B]">
              إدارة الفروع، سعة القاعات، ومواقع تقديم الخدمة
            </p>
          </div>
          <Button
            size="sm"
            variant="soft"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsAddBranchModalOpen(true)}
          >
            إضافة فرع جديد
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {branches.map((br) => (
            <div
              key={br.id}
              className="p-4 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-2 text-xs"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-bold text-[#1E293B]">{br.name}</h4>
                  <span className="text-[10px] text-[#64748B] font-mono">{br.code}</span>
                </div>
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  فرع نشط
                </span>
              </div>
              <div className="space-y-1 text-[#64748B]">
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#582F8E]" />
                  {br.city} · {br.address}
                </p>
                {br.capacity && (
                  <p className="font-medium text-[#1E293B]">
                    السعة الاستيعابية: {br.capacity} شخص
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* 9 Specialized Modules Architecture Registry */}
      <Card className="p-6">
        <div className="pb-4 border-b border-[#E2E8F0] mb-4">
          <h3 className="text-sm font-bold text-[#1E293B] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#582F8E]" />
            سجل وتوافقية قطاعات الأعراس الـ 9 المتخصصة
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            المنظومة مصممة لتستوعب كافة القطاعات الـ 9 على نفس نواة الحساب وقاعدة البيانات الموحدة
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {CANONICAL_MODULE_KEYS.map((key) => {
            const mod = BUSINESS_MODULES[key];
            const isCurrent = currentBusiness?.type === mod.id;
            return (
              <div
                key={mod.id}
                className={`p-3 rounded-[12px] border text-xs space-y-1 transition-all ${
                  isCurrent
                    ? 'border-[#582F8E] bg-[#F3EAFA]/30 ring-1 ring-[#582F8E]'
                    : 'border-[#E2E8F0] bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#1E293B]">{mod.nameAr}</span>
                  {isCurrent && (
                    <span className="text-[10px] bg-[#582F8E] text-white px-2 py-0.5 rounded font-semibold">
                      نشط حالياً
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#64748B]">{mod.tag}</p>
                <p className="text-[10px] text-[#94A3B8] leading-tight pt-1 border-t border-[#F1F5F9]">
                  {mod.shortDescAr}
                </p>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Demo Controls */}
      <Card className="p-4 bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h4 className="text-xs font-bold text-[#1E293B]">
            إعادة تعيين البيانات التجريبية
          </h4>
          <p className="text-xs text-[#64748B]">
            استعادة بيانات الأعراس، الحجوزات، الفواتير، والمحادثات الافتراضية
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          icon={<RefreshCw className="w-3.5 h-3.5" />}
          onClick={() => setIsResetConfirmOpen(true)}
        >
          إعادة ضبط المنظومة
        </Button>
      </Card>

      {/* Reset Confirmation Modal */}
      <Modal
        isOpen={isResetConfirmOpen}
        onClose={() => setIsResetConfirmOpen(false)}
        title="تأكيد إعادة ضبط البيانات الافتراضية"
        subtitle="سيتم استرجاع بيانات المنظومة التجريبية المصرية وحفظها محلياً"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#64748B] leading-relaxed">
            هل أنت متأكد من رغبتك في إعادة تعيين كافة البيانات إلى الحالة الافتراضية الأولية (المنشأة، الفروع المصرية، الحجوزات، والفواتير)؟
          </p>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsResetConfirmOpen(false)}
            >
              إلغاء
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleResetData}
            >
              تأكيد الاستعادة والتهيئة
            </Button>
          </div>
        </div>
      </Modal>

      {/* Add Branch Modal */}
      <Modal
        isOpen={isAddBranchModalOpen}
        onClose={() => setIsAddBranchModalOpen(false)}
        title="إضافة فرع جديد"
        subtitle={`تسجيل فرع تابع لـ ${currentBusiness?.name}`}
      >
        <form onSubmit={handleAddBranch} className="space-y-4">
          <Input
            label="اسم الفرع بالعربية *"
            required
            value={branchName}
            onChange={(e) => setBranchName(e.target.value)}
            placeholder="مثال: فرع الشيخ زايد (مدينة 6 أكتوبر)"
          />
          <Input
            label="اسم الفرع بالإنجليزية"
            value={branchNameEn}
            onChange={(e) => setBranchNameEn(e.target.value)}
            placeholder="Sheikh Zayed Branch"
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="المدينة / المنطقة *"
              value={branchCity}
              onChange={(e) => setBranchCity(e.target.value)}
              options={[
                { value: 'القاهرة', label: 'القاهرة' },
                { value: 'القاهرة الجديدة', label: 'القاهرة الجديدة (التجمع)' },
                { value: 'الجيزة', label: 'الجيزة' },
                { value: 'الشيخ زايد', label: 'الشيخ زايد - 6 أكتوبر' },
                { value: 'الإسكندرية', label: 'الإسكندرية' },
                { value: 'المنصورة', label: 'المنصورة' },
                { value: 'طنطا', label: 'طنطا' },
                { value: 'أسيوط', label: 'أسيوط' },
              ]}
            />
            <Input
              label="السعة التقديرية (أشخاص)"
              type="number"
              value={branchCapacity}
              onChange={(e) => setBranchCapacity(e.target.value)}
            />
          </div>
          <Input
            label="العنوان التفصيلي"
            value={branchAddress}
            onChange={(e) => setBranchAddress(e.target.value)}
            placeholder="الشارع، الحي..."
          />
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAddBranchModalOpen(false)}
            >
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              إضافة الفرع
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
