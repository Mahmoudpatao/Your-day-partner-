import React, { useState, useEffect } from 'react';
import { Building2, Plus, Trash2, Image, MapPin, DollarSign, Users } from 'lucide-react';
import { Hall, HallType, HallStatus } from '../types';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { Input, Textarea, Select } from '../../../components/common/FormInputs';

interface HallModalProps {
  isOpen: boolean;
  onClose: () => void;
  hallToEdit?: Hall | null;
  onSave: (hall: Hall) => void;
}

export const HallModal: React.FC<HallModalProps> = ({
  isOpen,
  onClose,
  hallToEdit,
  onSave,
}) => {
  const { currentProvider, currentBusiness, currency, hasPermission } = useAuth();
  const branches = storage.getBranches(currentBusiness?.id);

  const [name, setName] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [code, setCode] = useState('');
  const [branchId, setBranchId] = useState(branches[0]?.id || '');
  const [hallType, setHallType] = useState<HallType>('wedding_hall');
  const [capacity, setCapacity] = useState('400');
  const [minCapacity, setMinCapacity] = useState('150');
  const [maxCapacity, setMaxCapacity] = useState('500');
  const [location, setLocation] = useState('التجمع الخامس');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('القاهرة الجديدة');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<HallStatus>('available');
  const [coverImage, setCoverImage] = useState(
    'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80'
  );
  const [basePrice, setBasePrice] = useState('65000');
  const [depositPercentage, setDepositPercentage] = useState('25');
  const [weekendSurcharge, setWeekendSurcharge] = useState('10000');
  const [amenitiesText, setAmenitiesText] = useState(
    'جناح العروس VIP, نظام صوت سينمائي JBL, شاشات عرض LED, جراج سيارات وفاليه'
  );
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (hallToEdit) {
      setName(hallToEdit.name);
      setNameEn(hallToEdit.nameEn || '');
      setCode(hallToEdit.code);
      setBranchId(hallToEdit.branchId);
      setHallType(hallToEdit.hallType);
      setCapacity(hallToEdit.capacity.toString());
      setMinCapacity(hallToEdit.minCapacity.toString());
      setMaxCapacity(hallToEdit.maxCapacity.toString());
      setLocation(hallToEdit.location);
      setAddress(hallToEdit.address);
      setCity(hallToEdit.city);
      setDescription(hallToEdit.description);
      setStatus(hallToEdit.status);
      setCoverImage(hallToEdit.coverImage);
      setBasePrice(hallToEdit.pricing.basePrice.toString());
      setDepositPercentage(hallToEdit.pricing.depositPercentage.toString());
      setWeekendSurcharge((hallToEdit.pricing.weekendSurcharge || 0).toString());
      setAmenitiesText(hallToEdit.amenities.join(', '));
      setNotes(hallToEdit.notes || '');
    } else {
      setName('');
      setNameEn('');
      setCode(`HL-${Math.floor(100 + Math.random() * 900)}`);
      setBranchId(branches[0]?.id || '');
      setHallType('wedding_hall');
      setCapacity('400');
      setMinCapacity('150');
      setMaxCapacity('500');
      setLocation('التجمع الخامس');
      setAddress('شارع التسعين، مجمع قصر البارون');
      setCity('القاهرة الجديدة');
      setDescription('');
      setStatus('available');
      setCoverImage('https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80');
      setBasePrice('65000');
      setDepositPercentage('25');
      setWeekendSurcharge('10000');
      setAmenitiesText('جناح العروس VIP, نظام صوت سينمائي JBL, شاشات عرض LED, جراج سيارات وفاليه');
      setNotes('');
    }
  }, [hallToEdit, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !branchId) return;

    if (hallToEdit && !hasPermission('hall.edit')) return;
    if (!hallToEdit && !hasPermission('hall.create')) return;

    const amenitiesArray = amenitiesText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    const canManagePricing = hasPermission('hall.manage_pricing');
    const finalPricing = hallToEdit && !canManagePricing
      ? hallToEdit.pricing
      : {
          basePrice: parseFloat(basePrice) || 50000,
          depositPercentage: parseFloat(depositPercentage) || 25,
          weekendSurcharge: parseFloat(weekendSurcharge) || 0,
        };

    const hallData: Hall = {
      id: hallToEdit?.id || 'hall_' + Date.now(),
      providerId: currentProvider?.id || 'prov_egypt_1',
      businessId: currentBusiness?.id || 'biz_hall_1',
      branchId,
      name,
      nameEn: nameEn || name,
      code: code || `HL-${Date.now().toString().slice(-4)}`,
      hallType,
      capacity: parseInt(capacity) || 300,
      minCapacity: parseInt(minCapacity) || 100,
      maxCapacity: parseInt(maxCapacity) || 500,
      location,
      address,
      city,
      description,
      status,
      coverImage: coverImage || 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80',
      gallery: hallToEdit?.gallery || [
        {
          id: 'g_' + Date.now(),
          url: coverImage,
          caption: 'القاعة الرئيسية',
          category: 'hall',
          displayOrder: 1,
        },
      ],
      amenities: amenitiesArray,
      pricing: finalPricing,
      notes,
      createdAt: hallToEdit?.createdAt || new Date().toISOString(),
    };

    onSave(hallData);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={hallToEdit ? 'تعديل بيانات القاعة' : 'إضافة قاعة أفراح جديدة'}
      subtitle="إدارة سعة القاعة، التجهيزات، الأسعار، والموقع الجغرافي"
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto px-1 py-1">
        {/* Basic Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="اسم القاعة بالعربية *"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: القاعة الملكية الكبرى"
          />
          <Input
            label="اسم القاعة بالإنجليزية"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="Example: Royal Grand Ballroom"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Select
            label="الفرع التابع له *"
            required
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            options={branches.map((b) => ({ value: b.id, label: b.name }))}
          />

          <Select
            label="نوع القاعة *"
            value={hallType}
            onChange={(e) => setHallType(e.target.value as HallType)}
            options={[
              { value: 'wedding_hall', label: 'قاعة زفاف كلاسيك' },
              { value: 'ballroom', label: 'قاعة احتفالات ملكية (Ballroom)' },
              { value: 'open_air', label: 'أفراح بالهواء الطلق (Open Air)' },
              { value: 'garden', label: 'حديقة زفاف وقصر مفتوح' },
              { value: 'rooftop', label: 'رووف بانورامي' },
              { value: 'hotel_hall', label: 'قاعة فندقية VIP' },
              { value: 'event_venue', label: 'مجمع قاعات ومناسبات' },
            ]}
          />

          <Select
            label="حالة توفر القاعة *"
            value={status}
            onChange={(e) => setStatus(e.target.value as HallStatus)}
            options={[
              { value: 'available', label: 'متاحة للحجز (Active)' },
              { value: 'temporarily_unavailable', label: 'غير متاحة مؤقتاً' },
              { value: 'maintenance', label: 'أعمال صيانة وتطوير' },
              { value: 'closed', label: 'مغلقة' },
            ]}
          />
        </div>

        {/* Capacity */}
        <div className="p-3.5 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
          <span className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#582F8E]" />
            سعة الضيوف والمعازيم
          </span>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input
              label="السعة المثالية *"
              type="number"
              required
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              placeholder="400"
            />
            <Input
              label="الحد الأدنى للضيوف"
              type="number"
              value={minCapacity}
              onChange={(e) => setMinCapacity(e.target.value)}
              placeholder="150"
            />
            <Input
              label="الحد الأقصى للضيوف"
              type="number"
              value={maxCapacity}
              onChange={(e) => setMaxCapacity(e.target.value)}
              placeholder="500"
            />
          </div>
        </div>

        {/* Location & Address */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label="المدينة *"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="مثال: القاهرة الجديدة"
          />
          <Input
            label="المنطقة / الحي"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="مثال: التجمع الخامس"
          />
          <Input
            label="كود القاعة"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="HL-TAG-01"
          />
        </div>

        <Input
          label="العنوان التفصيلي"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="مثال: شارع التسعين الجنوبي، مجمع قصر البارون للأفراح"
        />

        {/* Pricing */}
        <div className="p-3.5 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
          <span className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
            <DollarSign className="w-3.5 h-3.5 text-[#582F8E]" />
            تسعير إيجار القاعة ({currency})
          </span>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input
              label={`سعر الإيجار الأساسي (${currency}) *`}
              type="number"
              required
              value={basePrice}
              onChange={(e) => setBasePrice(e.target.value)}
              readOnly={!hasPermission('hall.manage_pricing')}
              placeholder="65000"
            />
            <Input
              label="نسبة العربون المطلوب (%)"
              type="number"
              value={depositPercentage}
              onChange={(e) => setDepositPercentage(e.target.value)}
              readOnly={!hasPermission('hall.manage_pricing')}
              placeholder="25"
            />
            <Input
              label={`إضافة عطلة نهاية الأسبوع (${currency})`}
              type="number"
              value={weekendSurcharge}
              onChange={(e) => setWeekendSurcharge(e.target.value)}
              readOnly={!hasPermission('hall.manage_pricing')}
              placeholder="10000"
            />
          </div>
        </div>

        {/* Cover Image & Amenities */}
        <Input
          label="رابط صورة الغلاف (Cover Image URL)"
          value={coverImage}
          onChange={(e) => setCoverImage(e.target.value)}
          placeholder="https://images.unsplash.com/..."
        />

        <Input
          label="التجهيزات والمرافق (مفصولة بفاصلة ,)"
          value={amenitiesText}
          onChange={(e) => setAmenitiesText(e.target.value)}
          placeholder="جناح عروس VIP, شاشات LED, نظام صوت, فاليه"
        />

        <Textarea
          label="وصف القاعة ومميزاتها"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="اكتب وصفاً مفصلاً للقاعة وتجهيزاتها وتصميم المسرح والممر..."
        />

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E2E8F0]">
          <Button variant="ghost" onClick={onClose} type="button">
            إلغاء
          </Button>
          <Button variant="primary" type="submit">
            {hallToEdit ? 'حفظ التعديلات' : 'إضافة القاعة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
