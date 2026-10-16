import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { FlowerSupplier } from '../types';
import { flowerStorage } from '../services/flowerStorage';
import { useAuth } from '../../../context/AuthContext';

interface FlowerSupplierModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  supplier?: FlowerSupplier | null;
}

export const FlowerSupplierModal: React.FC<FlowerSupplierModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  supplier,
}) => {
  const { currentBusiness, currentUser } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';

  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('آجل 30 يوم');
  const [suppliedCategories, setSuppliedCategories] = useState('ورد بلدي، جوري، أوركيد');
  const [notes, setNotes] = useState('');
  const [active, setActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (supplier) {
      setName(supplier.name);
      setContactPerson(supplier.contactPerson);
      setPhone(supplier.phone);
      setEmail(supplier.email || '');
      setLocation(supplier.location);
      setPaymentTerms(supplier.paymentTerms);
      setSuppliedCategories(supplier.suppliedCategories.join('، '));
      setNotes(supplier.notes || '');
      setActive(supplier.active);
    } else {
      setName('');
      setContactPerson('');
      setPhone('');
      setEmail('');
      setLocation('القاهرة / الجيزة');
      setPaymentTerms('نقدي عند الاستلام');
      setSuppliedCategories('زهور قطف مستوردة ومحلية');
      setNotes('');
      setActive(true);
    }
    setError(null);
  }, [supplier, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setError('يرجى إدخال اسم المورد ورقم الهاتف');
      return;
    }

    try {
      const cats = suppliedCategories
        .split(/[،,]/)
        .map((s) => s.trim())
        .filter(Boolean);

      const supplierObj: FlowerSupplier = {
        id: supplier?.id || `sup_fl_${Date.now()}`,
        providerId: currentBusiness?.providerId || 'prov_egypt_1',
        businessId,
        name: name.trim(),
        contactPerson: contactPerson.trim() || name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        location: location.trim() || 'مصر',
        suppliedCategories: cats.length > 0 ? cats : ['زهور متنوعة'],
        paymentTerms: paymentTerms.trim(),
        active,
        notes: notes.trim() || undefined,
        createdAt: supplier?.createdAt || new Date().toISOString(),
      };

      flowerStorage.saveSupplier(supplierObj, currentUser?.id);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'حدث خطأ أثناء حفظ بيانات المورد');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={supplier ? 'تعديل بيانات مورد الزهور' : 'إضافة مورد زهور جديد'}
      subtitle="مزارع ومستوردو الزهور الهولندية والإكوادورية ومواد التغليف"
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {error && (
          <div className="p-3 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-xl">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="اسم المورد / الشركة *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: مزارع النيل للزهور المستوردة"
            required
          />
          <Input
            label="المسؤول المباشر *"
            value={contactPerson}
            onChange={(e) => setContactPerson(e.target.value)}
            placeholder="مثال: م. سامح القاضي"
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="رقم الهاتف والتواصل *"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+20 100 000 0000"
            dir="ltr"
            required
          />
          <Input
            label="البريد الإلكتروني"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="orders@supplier.com"
            dir="ltr"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="الموقع والمستودع"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="مثال: طريق مصر الإسكندرية الصحراوي"
          />
          <Input
            label="شروط الدفع والتسوية"
            value={paymentTerms}
            onChange={(e) => setPaymentTerms(e.target.value)}
            placeholder="مثال: آجل 15 يوم / كاش أسبوعي"
          />
        </div>

        <Input
          label="أصناف الزهور الموردة (مفصولة بفاصلة)"
          value={suppliedCategories}
          onChange={(e) => setSuppliedCategories(e.target.value)}
          placeholder="توليب، جوري هولندي، أوركيد، بيبي بريث"
        />

        <Textarea
          label="ملاحظات وسجل التعاون"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="جودة الزهور، مواعيد الشحن الجوي والتوريد..."
          rows={2}
        />

        <div className="flex items-center gap-2 pt-1">
          <input
            type="checkbox"
            id="supplierActive"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="w-4 h-4 rounded text-[#582F8E] focus:ring-[#582F8E] border-slate-300"
          />
          <label htmlFor="supplierActive" className="text-xs text-[#1E293B] font-medium cursor-pointer">
            المورد نشط ومتاح لربط منتجات الزهور الخام
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {supplier ? 'تحديث المورد' : 'حفظ المورد'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
