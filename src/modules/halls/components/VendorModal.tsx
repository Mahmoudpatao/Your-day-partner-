import React, { useState } from 'react';
import { Truck, Star, Phone, Mail, MapPin, DollarSign, Plus, Trash2 } from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { Input, Textarea, Select } from '../../../components/common/FormInputs';
import { HallVendor, HallVendorService, VendorCategory } from '../types/v2';
import { useAuth } from '../../../context/AuthContext';

interface VendorModalProps {
  isOpen: boolean;
  onClose: () => void;
  vendor?: HallVendor | null;
  onSave: (v: HallVendor) => void;
}

export const VendorModal: React.FC<VendorModalProps> = ({
  isOpen,
  onClose,
  vendor,
  onSave,
}) => {
  const { currentBusiness, currentBranchId, currency } = useAuth();

  const [name, setName] = useState(vendor?.name || '');
  const [category, setCategory] = useState<VendorCategory>(vendor?.category || 'sound_lighting');
  const [contactPerson, setContactPerson] = useState(vendor?.contactPerson || '');
  const [phone, setPhone] = useState(vendor?.phone || '');
  const [email, setEmail] = useState(vendor?.email || '');
  const [address, setAddress] = useState(vendor?.address || '');
  const [rating, setRating] = useState(vendor?.rating?.toString() || '5');
  const [paymentTerms, setPaymentTerms] = useState(
    vendor?.paymentTerms || '50% مقدم، 50% بعد انتهاء الحفل'
  );
  const [status, setStatus] = useState<'active' | 'inactive' | 'suspended'>(vendor?.status || 'active');
  const [notes, setNotes] = useState(vendor?.notes || '');

  // Sub-services
  const [services, setServices] = useState<HallVendorService[]>(vendor?.services || []);
  const [newServiceName, setNewServiceName] = useState('');
  const [newServicePrice, setNewServicePrice] = useState('5000');
  const [newServiceUnit, setNewServiceUnit] = useState<'fixed' | 'per_guest' | 'per_hour' | 'per_item'>('fixed');

  const addService = () => {
    if (!newServiceName) return;
    const s: HallVendorService = {
      id: 'vnds_' + Date.now(),
      vendorId: vendor?.id || 'vnd_temp',
      serviceName: newServiceName,
      basePrice: parseFloat(newServicePrice) || 0,
      unit: newServiceUnit,
      isActive: true,
    };
    setServices([...services, s]);
    setNewServiceName('');
    setNewServicePrice('5000');
  };

  const removeService = (id: string) => {
    setServices(services.filter((s) => s.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !contactPerson || !phone) return;

    const vendorId = vendor?.id || 'vnd_' + Date.now();
    const updatedVendor: HallVendor = {
      id: vendorId,
      businessId: currentBusiness?.id || 'biz_halls_baron',
      branchId: currentBranchId || 'branch_halls_cairo',
      name,
      category,
      contactPerson,
      phone,
      email: email || undefined,
      address: address || undefined,
      status,
      rating: parseFloat(rating) || 5,
      paymentTerms,
      notes: notes || undefined,
      services: services.map((s) => ({ ...s, vendorId })),
      createdAt: vendor?.createdAt || new Date().toISOString(),
    };

    onSave(updatedVendor);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={vendor ? 'تعديل بيانات المورد الخارجي' : 'إضافة مورد خارجي جديد لسجل الموردين (Vendor Master)'}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="اسم الشركة / المورد الخارجي *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="مثال: مجموعة الماسة للإضاءة والمسارح"
          />
          <Select
            label="تصنيف الخدمة *"
            value={category}
            onChange={(e) => setCategory(e.target.value as VendorCategory)}
            options={[
              { value: 'sound_lighting', label: 'صوتيات وإضاءة ومسارح' },
              { value: 'photography', label: 'تصوير فوتوغرافي وسينمائي' },
              { value: 'zaffa', label: 'فرق زفة وموسيقى شعبية' },
              { value: 'dj', label: 'دي جي وفنانين' },
              { value: 'decoration', label: 'كوشة وتنسيق ديكور' },
              { value: 'florist', label: 'زهور وتنسيقات طبيعية' },
              { value: 'catering', label: 'تموين وبوفيه خارجي' },
              { value: 'cake', label: 'مخابز وتورتات زفاف' },
              { value: 'security', label: 'حراسة وأمن مناسبات' },
              { value: 'valet', label: 'فاليه وخدمات سيارات' },
              { value: 'furniture_rental', label: 'تأجير كراسي ومفروشات' },
              { value: 'cleaning', label: 'نظافة وتطهير' },
              { value: 'maintenance', label: 'صيانة وتكييف' },
              { value: 'other', label: 'أخرى' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label="اسم المسؤول / جهة الاتصال *"
            value={contactPerson}
            onChange={(e) => setContactPerson(e.target.value)}
            required
            placeholder="مثال: م. ياسر فوزي"
          />
          <Input
            label="رقم الهاتف *"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            placeholder="010XXXXXXXX"
          />
          <Input
            label="البريد الإلكتروني (اختياري)"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label="التقييم (1 إلى 5 نجوم)"
            type="number"
            min="1"
            max="5"
            step="0.1"
            value={rating}
            onChange={(e) => setRating(e.target.value)}
          />
          <Select
            label="حالة التعامل"
            value={status}
            onChange={(e) => setStatus(e.target.value as any)}
            options={[
              { value: 'active', label: 'نشط ومعتمد (Active)' },
              { value: 'inactive', label: 'غير نشط (Inactive)' },
              { value: 'suspended', label: 'موقوف ومحذور (Suspended)' },
            ]}
          />
          <Input
            label="شروط الدفع المتفق عليها"
            value={paymentTerms}
            onChange={(e) => setPaymentTerms(e.target.value)}
            placeholder="مثال: 50% مقدم، 50% بعد الحفل"
          />
        </div>

        {/* Vendor Services List */}
        <div className="border border-slate-200 rounded-[12px] p-3 space-y-2.5 bg-slate-50/50">
          <h4 className="text-xs font-bold text-slate-800 flex items-center justify-between">
            <span>خدمات وباقات المورد المسجلة ({services.length})</span>
          </h4>

          <div className="space-y-1.5">
            {services.map((s) => (
              <div key={s.id} className="flex items-center justify-between p-2 bg-white rounded border border-slate-200 text-xs">
                <span className="font-medium text-slate-800">{s.serviceName}</span>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-purple-900 font-bold">
                    {s.basePrice.toLocaleString()} {currency}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeService(s.id)}
                    className="text-rose-500 hover:text-rose-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2 border-t border-slate-200">
            <input
              type="text"
              placeholder="اسم الخدمة (مثل: زفة مصرية، إضاءة)..."
              value={newServiceName}
              onChange={(e) => setNewServiceName(e.target.value)}
              className="px-2.5 py-1 text-xs rounded border border-slate-200 bg-white"
            />
            <input
              type="number"
              placeholder="السعر الأساسي"
              value={newServicePrice}
              onChange={(e) => setNewServicePrice(e.target.value)}
              className="px-2.5 py-1 text-xs rounded border border-slate-200 bg-white font-mono"
            />
            <Button variant="outline" type="button" size="sm" onClick={addService} icon={<Plus className="w-3 h-3" />}>
              إضافة خدمة
            </Button>
          </div>
        </div>

        <Textarea
          label="ملاحظات وتوصيات خاصة بالمورد"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="سوابق الأعمال، شهادات السلامة، اشتراطات الكهرباء الخاصة..."
        />

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button variant="outline" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit">
            {vendor ? 'حفظ التعديلات' : 'تسجيل المورد'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
