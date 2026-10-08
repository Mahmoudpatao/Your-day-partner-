import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { Vehicle, VehicleCategory, VehicleStatus } from '../types';
import { carStorage } from '../services/carStorage';
import { useAuth } from '../../../context/AuthContext';

interface VehicleModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle?: Vehicle | null;
  onSuccess: () => void;
}

export const VehicleModal: React.FC<VehicleModalProps> = ({
  isOpen,
  onClose,
  vehicle,
  onSuccess,
}) => {
  const { currentBusiness, currentBranchId, currency } = useAuth();

  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('2024');
  const [color, setColor] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [category, setCategory] = useState<VehicleCategory>('luxury_sedan');
  const [seats, setSeats] = useState('4');
  const [status, setStatus] = useState<VehicleStatus>('available');
  const [baseHourlyRate, setBaseHourlyRate] = useState('2000');
  const [baseTripRate, setBaseTripRate] = useState('15000');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [maintenanceNotes, setMaintenanceNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (vehicle) {
      setMake(vehicle.make);
      setModel(vehicle.model);
      setYear(String(vehicle.year));
      setColor(vehicle.color);
      setPlateNumber(vehicle.plateNumber);
      setCategory(vehicle.category);
      setSeats(String(vehicle.seats));
      setStatus(vehicle.status);
      setBaseHourlyRate(String(vehicle.baseHourlyRate));
      setBaseTripRate(String(vehicle.baseTripRate));
      setDescription(vehicle.description || '');
      setImageUrl(vehicle.images[0] || '');
      setMaintenanceNotes(vehicle.maintenanceNotes || '');
    } else {
      setMake('');
      setModel('');
      setYear('2024');
      setColor('أبيض لؤلؤي');
      setPlateNumber('');
      setCategory('luxury_sedan');
      setSeats('4');
      setStatus('available');
      setBaseHourlyRate('2000');
      setBaseTripRate('15000');
      setDescription('');
      setImageUrl('https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=800&q=80');
      setMaintenanceNotes('');
    }
    setError(null);
  }, [vehicle, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      if (!make.trim() || !model.trim() || !plateNumber.trim()) {
        setError('يرجى تعبئة كافة الحقول الإلزامية للسيارة.');
        return;
      }

      const vehicleData: Vehicle = {
        id: vehicle ? vehicle.id : `veh_${Date.now()}`,
        providerId: vehicle?.providerId || 'prov_egypt_1',
        businessId: currentBusiness?.id || 'biz_cars_1',
        branchId: currentBranchId !== 'all' ? currentBranchId : (vehicle?.branchId || 'br_cars_cairo'),
        make: make.trim(),
        model: model.trim(),
        year: parseInt(year) || 2024,
        color: color.trim(),
        plateNumber: plateNumber.trim(),
        category,
        seats: parseInt(seats) || 4,
        description: description.trim(),
        images: imageUrl.trim() ? [imageUrl.trim()] : [
          'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=800&q=80'
        ],
        active: status !== 'inactive',
        status,
        baseHourlyRate: Math.max(0, parseFloat(baseHourlyRate) || 0),
        baseTripRate: Math.max(0, parseFloat(baseTripRate) || 0),
        maintenanceNotes: status === 'maintenance' ? maintenanceNotes.trim() : undefined,
        createdAt: vehicle?.createdAt || new Date().toISOString(),
      };

      carStorage.saveVehicle(vehicleData);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء حفظ بيانات السيارة');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={vehicle ? 'تعديل بيانات سيارة الزفاف' : 'إضافة سيارة زفاف جديدة للأسطول'}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="ماركة السيارة (Make) *"
            value={make}
            onChange={(e) => setMake(e.target.value)}
            placeholder="مثال: مرسيدس-بنز، رولز رويس، كاديلاك"
            required
          />
          <Input
            label="الموديل والطراز (Model) *"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="مثال: S-Class Maybach، Silver Cloud"
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label="سنة الصنع *"
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            required
          />
          <Input
            label="لون السيارة *"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            placeholder="مثال: أبيض لؤلؤي، أسود ملكي"
            required
          />
          <Input
            label="رقم لوحة السيارة المرورية *"
            value={plateNumber}
            onChange={(e) => setPlateNumber(e.target.value)}
            placeholder="مثال: ق هـ ر 1984"
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Select
            label="فئة وتصنيف السيارة *"
            value={category}
            onChange={(e) => setCategory(e.target.value as VehicleCategory)}
            options={[
              { value: 'luxury_sedan', label: 'سيدان فاخرة (Luxury Sedan)' },
              { value: 'premium_sedan', label: 'سيدان بريميوم (Premium Sedan)' },
              { value: 'suv', label: 'دفع رباعي فارهة (SUV)' },
              { value: 'wedding_classic', label: 'كلاسيك زفاف فينتاج (Classic Vintage)' },
              { value: 'limousine', label: 'ليموزين سترتش ممتدة (Limousine)' },
              { value: 'luxury_van', label: 'فان VIP للمواكب (Luxury Van)' },
              { value: 'convertible', label: 'كابورليه مكشوفة (Convertible)' },
            ]}
          />
          <Input
            label="عدد الركاب (المقاعد)"
            type="number"
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
          />
          <Select
            label="حالة السيارة التشغيلية *"
            value={status}
            onChange={(e) => setStatus(e.target.value as VehicleStatus)}
            options={[
              { value: 'available', label: 'جاهزة ومتاحة للحجز' },
              { value: 'reserved', label: 'محجوزة' },
              { value: 'maintenance', label: 'في الصيانة الدورية والفحص' },
              { value: 'inactive', label: 'غير نشطة' },
            ]}
          />
        </div>

        {status === 'maintenance' && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
            <Input
              label="تفاصيل وملاحظات الصيانة *"
              value={maintenanceNotes}
              onChange={(e) => setMaintenanceNotes(e.target.value)}
              placeholder="مثال: صيانة نظام التكييف وتغيير الإطارات"
              required
            />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label={`سعر الساعة الإضافية (${currency})`}
            type="number"
            value={baseHourlyRate}
            onChange={(e) => setBaseHourlyRate(e.target.value)}
            min="0"
          />
          <Input
            label={`سعر المشوار / المشوار الأساسي (${currency})`}
            type="number"
            value={baseTripRate}
            onChange={(e) => setBaseTripRate(e.target.value)}
            min="0"
          />
        </div>

        <Input
          label="رابط صورة السيارة"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="https://..."
        />

        <Textarea
          label="وصف السيارة ومميزات الزفة"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="تفاصيل التجهيزات الداخلية، مساحة الفستان، التكييف، الشاشات..."
          rows={3}
        />

        <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button variant="secondary" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit">
            {vehicle ? 'حفظ التعديلات' : 'إضافة السيارة للأسطول'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
