import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { CarExpenseLog, CarExpenseCategory } from '../types';
import { carStorage } from '../services/carStorage';
import { carV2Storage } from '../services/carV2Storage';
import { useAuth } from '../../../context/AuthContext';
import { Fuel, DollarSign, Receipt, AlertTriangle } from 'lucide-react';

interface CarExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  expenseToEdit?: CarExpenseLog | null;
  preselectedVehicleId?: string;
  preselectedTripId?: string;
  onSaved: () => void;
}

export const CarExpenseModal: React.FC<CarExpenseModalProps> = ({
  isOpen,
  onClose,
  expenseToEdit,
  preselectedVehicleId,
  preselectedTripId,
  onSaved,
}) => {
  const { currentBusiness, currentBranchId, currentProvider, currency, hasPermission } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [vehicleId, setVehicleId] = useState('');
  const [tripId, setTripId] = useState('');
  const [category, setCategory] = useState<CarExpenseCategory>('fuel');
  const [amount, setAmount] = useState('800');
  const [expenseDate, setExpenseDate] = useState('');
  const [fuelLiters, setFuelLiters] = useState('50');
  const [fuelPricePerLiter, setFuelPricePerLiter] = useState('16');
  const [odometerKm, setOdometerKm] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<CarExpenseLog['paymentMethod']>('cash_petty');
  const [receiptReference, setReceiptReference] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const vehicles = businessId ? carStorage.getVehicles(businessId, branchId) : [];
  const trips = businessId ? carV2Storage.getTrips(businessId, branchId) : [];

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      if (expenseToEdit) {
        setVehicleId(expenseToEdit.vehicleId);
        setTripId(expenseToEdit.tripId || '');
        setCategory(expenseToEdit.category);
        setAmount(String(expenseToEdit.amount || 0));
        setExpenseDate(expenseToEdit.expenseDate);
        setFuelLiters(String(expenseToEdit.fuelLiters || ''));
        setFuelPricePerLiter(String(expenseToEdit.fuelPricePerLiter || ''));
        setOdometerKm(String(expenseToEdit.odometerKm || ''));
        setPaymentMethod(expenseToEdit.paymentMethod);
        setReceiptReference(expenseToEdit.receiptReference || '');
        setNotes(expenseToEdit.notes || '');
      } else {
        setVehicleId(preselectedVehicleId || vehicles[0]?.id || '');
        setTripId(preselectedTripId || '');
        setCategory('fuel');
        setAmount('800');
        setExpenseDate(new Date().toISOString().split('T')[0]);
        setFuelLiters('50');
        setFuelPricePerLiter('16');
        setOdometerKm('');
        setPaymentMethod('cash_petty');
        setReceiptReference('');
        setNotes('');
      }
    }
  }, [isOpen, expenseToEdit, preselectedVehicleId, preselectedTripId]);

  // If category is fuel and liters/price change, auto-calc amount
  const handleLitersChange = (liters: string) => {
    setFuelLiters(liters);
    const l = parseFloat(liters);
    const p = parseFloat(fuelPricePerLiter);
    if (!isNaN(l) && !isNaN(p) && l > 0 && p > 0) {
      setAmount(String(Math.round(l * p * 100) / 100));
    }
  };

  const handlePricePerLiterChange = (price: string) => {
    setFuelPricePerLiter(price);
    const l = parseFloat(fuelLiters);
    const p = parseFloat(price);
    if (!isNaN(l) && !isNaN(p) && l > 0 && p > 0) {
      setAmount(String(Math.round(l * p * 100) / 100));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!businessId) {
      setErrorMsg('سياق المنشأة غير متوفر. يرجى اختيار النشاط التجاري أولاً.');
      return;
    }
    if (!hasPermission('cars.manage_pricing')) {
      setErrorMsg('غير مصرح لك بتسجيل مصروفات الأسطول (صلاحية cars.manage_pricing مطلوبة).');
      return;
    }
    if (!vehicleId) {
      setErrorMsg('يرجى تحديد السيارة التابع لها هذا المصروف.');
      return;
    }

    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) {
      setErrorMsg('مبلغ المصروف التشغيلي يجب أن يكون أكبر من صفر.');
      return;
    }

    const selectedVeh = vehicles.find((v) => v.id === vehicleId);

    const expense: CarExpenseLog = {
      id: expenseToEdit ? expenseToEdit.id : `exp_car_${Date.now()}`,
      businessId,
      branchId: branchId || selectedVeh?.branchId || 'br_cars_cairo',
      providerId: currentProvider?.id || 'prov_egypt_1',
      vehicleId,
      tripId: tripId.trim() || undefined,
      category,
      amount: amt,
      expenseDate,
      fuelLiters: category === 'fuel' ? parseFloat(fuelLiters) || undefined : undefined,
      fuelPricePerLiter: category === 'fuel' ? parseFloat(fuelPricePerLiter) || undefined : undefined,
      odometerKm: odometerKm.trim() ? parseInt(odometerKm) : undefined,
      paymentMethod,
      receiptReference: receiptReference.trim() || undefined,
      notes: notes.trim() || undefined,
      createdAt: expenseToEdit ? expenseToEdit.createdAt : new Date().toISOString(),
    };

    try {
      carV2Storage.saveExpense(expense);
      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء تسجيل المصروف.');
    }
  };

  const categoryOptions: Array<{ value: CarExpenseCategory; label: string }> = [
    { value: 'fuel', label: 'وقود وبنزين (Fuel)' },
    { value: 'toll_gates', label: 'كارتة وبوابات ورسوم طرق (Toll Gates)' },
    { value: 'parking_valet', label: 'جراجات ورسوم فاليه (Parking & Valet)' },
    { value: 'car_wash', label: 'غسيل ونظافة طارئة للموكب (Car Wash)' },
    { value: 'decor_procurement', label: 'تكلفة خامات الزهور والشرائط (Decor Procurement Cost)' },
    { value: 'driver_per_diem', label: 'بدلات ووجبات ومصاريف سائق (Driver Per Diem)' },
    { value: 'other_operational', label: 'نثريات تشغيلية أخرى (Other OPEX)' },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={expenseToEdit ? 'تعديل مصروف تشغيلي للأسطول' : 'تسجيل مصروف تشغيلي مباشر للسيارة (OPEX)'}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="السيارة التابعة للمصروف *"
            value={vehicleId}
            onChange={(e) => setVehicleId(e.target.value)}
            options={vehicles.map((v) => ({
              value: v.id,
              label: `${v.make} ${v.model} (${v.plateNumber})`,
            }))}
            required
          />

          <Select
            label="بند المصروف التشغيلي *"
            value={category}
            onChange={(e) => setCategory(e.target.value as CarExpenseCategory)}
            options={categoryOptions}
          />
        </div>

        {category === 'fuel' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-purple-50/60 p-3 rounded-xl border border-purple-100">
            <Input
              label="كمية الوقود (لتر)"
              type="number"
              value={fuelLiters}
              onChange={(e) => handleLitersChange(e.target.value)}
              min="0"
              step="0.5"
            />
            <Input
              label={`سعر اللتر (${currency})`}
              type="number"
              value={fuelPricePerLiter}
              onChange={(e) => handlePricePerLiterChange(e.target.value)}
              min="0"
              step="0.25"
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label={`المبلغ الإجمالي المدفوع (${currency}) *`}
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            min="1"
            step="0.5"
            required
          />

          <Input
            label="تاريخ الصرف *"
            type="date"
            value={expenseDate}
            onChange={(e) => setExpenseDate(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="الرحلة المرتبطة (اختياري)"
            value={tripId}
            onChange={(e) => setTripId(e.target.value)}
            options={[
              { value: '', label: '-- مصروف عام للسيارة (غير مرتبط برحلة محددة) --' },
              ...trips.map((t) => ({
                value: t.id,
                label: `${t.bookingNumber} - ${t.scheduledDate} (${t.pickupLocation})`,
              })),
            ]}
          />

          <Select
            label="طريقة الدفع ومصدر السداد *"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as CarExpenseLog['paymentMethod'])}
            options={[
              { value: 'cash_petty', label: 'عهدة نقدية كاش (Petty Cash)' },
              { value: 'company_card', label: 'بطاقة فيزا الشركة (Company Card)' },
              { value: 'driver_reimbursement', label: 'تعويض مستحق للسائق (Reimbursement)' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="رقم إيصال أو بون الصرف"
            value={receiptReference}
            onChange={(e) => setReceiptReference(e.target.value)}
            placeholder="مثال: REC-PETRO-8819"
          />
          <Input
            label="قراءة العداد عند الصرف (كم)"
            type="number"
            value={odometerKm}
            onChange={(e) => setOdometerKm(e.target.value)}
            placeholder="مثال: 18500"
          />
        </div>

        <Textarea
          label="ملاحظات وتفاصيل المصروف"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="تفاصيل التموين، اسم محطة الوقود، رقم بوابة الكارتة..."
          rows={2}
        />

        <div className="flex justify-end gap-2 pt-4 border-t border-[#E2E8F0]">
          <Button variant="secondary" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit" className="bg-[#582F8E] hover:bg-[#6B3BA7] text-white font-bold">
            {expenseToEdit ? 'حفظ التعديلات' : 'تسجيل المصروف في الحسابات'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
