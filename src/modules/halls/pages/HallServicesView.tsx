import React, { useState } from 'react';
import { Sparkles, Plus, CheckCircle2, XCircle, Trash2, Edit2 } from 'lucide-react';
import { HallService, HallServicePricingType } from '../types';
import { hallStorage } from '../services/hallStorage';
import { useAuth } from '../../../context/AuthContext';
import { Button } from '../../../components/common/Button';
import { Modal } from '../../../components/common/Modal';
import { Input, Textarea, Select } from '../../../components/common/FormInputs';
import { DataTable, Column } from '../../../components/common/DataTable';

export const HallServicesView: React.FC = () => {
  const { currentBusiness, currency, hasPermission } = useAuth();

  const [services, setServices] = useState<HallService[]>(() =>
    hallStorage.getServices(currentBusiness?.id)
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [serviceToEdit, setServiceToEdit] = useState<HallService | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState<HallService['category']>('stage');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('15000');
  const [pricingType, setPricingType] = useState<HallServicePricingType>('fixed');
  const [isIncludedInBase, setIsIncludedInBase] = useState(false);

  const reloadData = () => {
    setServices(hallStorage.getServices(currentBusiness?.id));
  };

  const canManage = hasPermission('hall.manage_services');

  const handleOpenAdd = () => {
    if (!canManage) return;
    setServiceToEdit(null);
    setName('');
    setCategory('stage');
    setDescription('');
    setPrice('15000');
    setPricingType('fixed');
    setIsIncludedInBase(false);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (s: HallService) => {
    if (!canManage) return;
    setServiceToEdit(s);
    setName(s.name);
    setCategory(s.category);
    setDescription(s.description);
    setPrice(s.price.toString());
    setPricingType(s.pricingType);
    setIsIncludedInBase(s.isIncludedInBase);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    if (!name || !price) return;

    const newService: HallService = {
      id: serviceToEdit?.id || 'srv_' + Date.now(),
      businessId: currentBusiness?.id || 'biz_hall_1',
      hallIds: [],
      name,
      category,
      description,
      price: parseFloat(price) || 0,
      pricingType,
      isIncludedInBase,
      isAvailable: true,
    };

    hallStorage.saveService(newService);
    setIsModalOpen(false);
    reloadData();
  };

  const handleDelete = (id: string) => {
    if (!canManage) return;
    hallStorage.deleteService(id);
    reloadData();
  };

  const getCategoryLabel = (cat: string) => {
    const map: Record<string, string> = {
      stage: 'المسرح والكوشة',
      sound: 'الصوتيات والمايكات',
      lighting: 'الإضاءة والليزر',
      screens: 'شاشات العرض LED',
      valet: 'فاليه وصف سيارات',
      bridal_room: 'جناح العروس VIP',
      catering: 'ضيافة وبوفيه',
      cake: 'تورتة زفاف',
      decoration: 'ديكور وزهور',
      welcome_area: 'منطقة الاستقبال والترحيب',
      security: 'أمن وتنظيم',
      photography: 'تصوير وسينما',
      entertainment: 'فقرات استعراضية',
    };
    return map[cat] || cat;
  };

  const columns: Column<HallService>[] = [
    {
      key: 'name',
      header: 'اسم الخدمة / التجهيز',
      render: (s) => (
        <div>
          <span className="font-bold text-[#1E293B] block">{s.name}</span>
          <span className="text-[11px] text-[#64748B] line-clamp-1">{s.description}</span>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'التصنيف',
      render: (s) => (
        <span className="text-[11px] font-bold text-[#582F8E] bg-[#F3EAFA] px-2.5 py-1 rounded-full border border-purple-200">
          {getCategoryLabel(s.category)}
        </span>
      ),
    },
    {
      key: 'price',
      header: 'السعر وطريقة الحساب',
      render: (s) => (
        <div>
          <span className="font-extrabold text-[#1E293B] text-xs">
            {s.price.toLocaleString()} {currency}
          </span>
          <span className="text-[10px] text-[#64748B] block">
            {s.pricingType === 'fixed' && 'سعر ثابت للحفل'}
            {s.pricingType === 'per_person' && 'لكل ضيف'}
            {s.pricingType === 'per_hour' && 'لكل ساعة'}
          </span>
        </div>
      ),
    },
    {
      key: 'isIncludedInBase',
      header: 'مشمولة بالأساسي',
      render: (s) => (
        <span
          className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${
            s.isIncludedInBase ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
          }`}
        >
          {s.isIncludedInBase ? 'نعم (مشمولة)' : 'خدمة اختيارية إضافية'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'الإجراءات',
      render: (s) =>
        canManage && (
          <div className="flex items-center gap-1">
            <button
              onClick={() => handleOpenEdit(s)}
              className="p-1.5 rounded hover:bg-slate-100 text-[#64748B] hover:text-[#582F8E] cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => handleDelete(s.id)}
              className="p-1.5 rounded hover:bg-rose-50 text-rose-500 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#582F8E]" />
            خدمات وتجهيزات القاعة
          </h2>
          <p className="text-xs text-[#64748B]">
            المسارح، الصوتيات، الشاشات، الفاليه، أجنحة العروس، وتجهيزات الحفل الإضافية
          </p>
        </div>

        {canManage && (
          <Button variant="primary" icon={<Plus className="w-4 h-4" />} onClick={handleOpenAdd}>
            إضافة خدمة جديدة
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={services}
        keyExtractor={(s) => s.id}
        searchPlaceholder="البحث في خدمات القاعة..."
        searchFilter={(s, q) =>
          s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
        }
      />

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={serviceToEdit ? 'تعديل الخدمة والتجهيز' : 'إضافة خدمة وتجهيز للقاعة'}
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="اسم الخدمة / التجهيز *"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: شاشات عرض LED سينمائية P2.5"
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="تصنيف الخدمة *"
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              options={[
                { value: 'stage', label: 'المسرح والكوشة' },
                { value: 'sound', label: 'الهندسة الصوتية' },
                { value: 'lighting', label: 'الإضاءة والليزر' },
                { value: 'screens', label: 'شاشات العرض' },
                { value: 'valet', label: 'الفاليه وخدمة السيارات' },
                { value: 'bridal_room', label: 'جناح العروس' },
                { value: 'catering', label: 'الضيافة والبوفيه' },
                { value: 'cake', label: 'تورتة الزفاف' },
                { value: 'decoration', label: 'الديكور والزهور' },
                { value: 'welcome_area', label: 'منطقة الاستقبال' },
                { value: 'security', label: 'الأمن والتنظيم' },
                { value: 'photography', label: 'التصوير' },
                { value: 'entertainment', label: 'الفقرات الاستعراضية' },
              ]}
            />

            <Select
              label="طريقة حساب السعر *"
              value={pricingType}
              onChange={(e) => setPricingType(e.target.value as any)}
              options={[
                { value: 'fixed', label: 'سعر ثابت للحفل' },
                { value: 'per_person', label: 'حسب عدد الضيوف (لكل فرد)' },
                { value: 'per_hour', label: 'لكل ساعة' },
              ]}
            />
          </div>

          <Input
            label={`سعر الخدمة (${currency}) *`}
            type="number"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="15000"
          />

          <Textarea
            label="وصف تفصيلي للخدمة"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="مواصفات الأجهزة والمعدات أو طاقم العمل..."
          />

          <label className="flex items-center gap-2 text-xs font-bold text-[#1E293B] cursor-pointer">
            <input
              type="checkbox"
              checked={isIncludedInBase}
              onChange={(e) => setIsIncludedInBase(e.target.checked)}
              className="accent-[#582F8E] rounded"
            />
            مشمولة تلقائياً ضمن سعر حجز القاعة الأساسي
          </label>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button variant="ghost" onClick={() => setIsModalOpen(false)} type="button">
              إلغاء
            </Button>
            <Button variant="primary" type="submit">
              {serviceToEdit ? 'حفظ التعديلات' : 'إضافة الخدمة'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
