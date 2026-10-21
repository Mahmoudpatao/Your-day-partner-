import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { Vehicle, VehicleCategory, VehicleStatus, FuelType, VehicleOperationalStatus } from '../types';
import { carStorage } from '../services/carStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { AlertTriangle, Car, Shield } from 'lucide-react';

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
  const { currentBusiness, currentProvider, currentBranchId, currency } = useAuth();
  const branches = currentBusiness?.id ? storage.getBranches(currentBusiness.id) : [];

  const [branchId, setBranchId] = useState('');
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

  // V2 Extensions
  const [odometerKm, setOdometerKm] = useState('18500');
  const [fuelType, setFuelType] = useState<FuelType>('gasoline_95');
  const [chassisNumberLastDigits, setChassisNumberLastDigits] = useState('');
  const [trafficLicenseExpiry, setTrafficLicenseExpiry] = useState('2027-01-15');
  const [periodicInspectionExpiry, setPeriodicInspectionExpiry] = useState('2027-05-30');
  const [insuranceExpiry, setInsuranceExpiry] = useState('2026-12-31');
  const [operationalStatus, setOperationalStatus] = useState<VehicleOperationalStatus>('in_garage');

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (vehicle) {
      setBranchId(vehicle.branchId || (currentBranchId !== 'all' ? currentBranchId : (branches[0]?.id || '')));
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
      setOdometerKm(String(vehicle.odometerKm || 18500));
      setFuelType(vehicle.fuelType || 'gasoline_95');
      setChassisNumberLastDigits(vehicle.chassisNumberLastDigits || '');
      setTrafficLicenseExpiry(vehicle.trafficLicenseExpiry || '2027-01-15');
      setPeriodicInspectionExpiry(vehicle.periodicInspectionExpiry || '2027-05-30');
      setInsuranceExpiry(vehicle.insuranceExpiry || '2026-12-31');
      setOperationalStatus(vehicle.operationalStatus || 'in_garage');
    } else {
      setBranchId(currentBranchId !== 'all' ? currentBranchId : (branches[0]?.id || ''));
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
      setOdometerKm('18500');
      setFuelType('gasoline_95');
      setChassisNumberLastDigits('');
      setTrafficLicenseExpiry('2027-01-15');
      setPeriodicInspectionExpiry('2027-05-30');
      setInsuranceExpiry('2026-12-31');
      setOperationalStatus('in_garage');
    }
    setError(null);
  }, [vehicle, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!currentBusiness?.id) {
      setError('سياق المنشأة غير متوفر. لا يمكن إضافة أو تعديل السيارة بدون اختيار النشاط التجاري.');
      return;
    }

    const effectiveBranchId = currentBranchId !== 'all' ? currentBranchId : (branchId || branches[0]?.id);
    if (!effectiveBranchId) {
      setError('يرجى تحديد الفرع التابعة له السيارة.');
      return;
    }

    try {
      if (!make.trim() || !model.trim() || !plateNumber.trim()) {
        setError('يرجى تعبئة كافة الحقول الإلزامية للسيارة (الماركة، الموديل، رقم اللوحة).');
        return;
      }

      const vehicleData: Vehicle = {
        id: vehicle ? vehicle.id : `veh_${Date.now()}`,
        providerId: currentProvider?.id || vehicle?.providerId || 'prov_egypt_1',
        businessId: currentBusiness.id,
        branchId: effectiveBranchId,
        make: make.trim(),
        model: model.trim(),
        year: parseInt(year) || 2024,
        color: color.trim(),
        plateNumber: plateNumber.trim(),
        category,
        seats: parseInt(seats) || 4,
        description: description.trim(),
        images: imageUrl.trim() ? [imageUrl.trim()] : [
          'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=800&q=80',
        ],
        active: status !== 'inactive',
        status,
        baseHourlyRate: Math.max(0, parseFloat(baseHourlyRate) || 0),
        baseTripRate: Math.max(0, parseFloat(baseTripRate) || 0),
        maintenanceNotes: status === 'maintenance' ? maintenanceNotes.trim() : undefined,
        // V2 Extensions
        odometerKm: Math.max(0, parseInt(odometerKm) || 0),
        fuelType,
        chassisNumberLastDigits: chassisNumberLastDigits.trim() || undefined,
        trafficLicenseExpiry,
        periodicInspectionExpiry,
        insuranceExpiry,
        operationalStatus,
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
      title={vehicle ? 'تعديل بيانات سيارة الزفاف (V2)' : 'إضافة سيارة زفاف جديدة للأسطول (V2)'}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {branches.length > 1 && currentBranchId === 'all' && (
          <Select
            label="الفرع التابع له السيارة *"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            options={branches.map((b) => ({ value: b.id, label: b.name }))}
            required
          />
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="ماركة السيارة (Make) *"
            value={make}
            onChange={(e) => setMake(e.target.value)}
            placeholder="مثال: مرسيدس-بنز، رولز رويس، بي إم دبليو"
            required
          />
          <Input
            label="الموديل والطراز (Model) *"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="مثال: S-Class Maybach S680"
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

        {/* V2 Technical & Telemetry Group */}
        <div className="p-3.5 bg-purple-50/50 rounded-2xl border border-purple-100 space-y-3">
          <div className="flex items-center gap-2">
            <Car className="w-4 h-4 text-[#582F8E]" />
            <span className="text-xs font-bold text-[#582F8E]">المواصفات الفنية والتشغيلية (V2)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="قراءة عداد السرعة الحالي (كم)"
              type="number"
              value={odometerKm}
              onChange={(e) => setOdometerKm(e.target.value)}
            />
            <Select
              label="نوع الوقود المعتمد *"
              value={fuelType}
              onChange={(e) => setFuelType(e.target.value as FuelType)}
              options={[
                { value: 'gasoline_95', label: 'بنزين 95 سوبر' },
                { value: 'gasoline_92', label: 'بنزين 92' },
                { value: 'gasoline_98', label: 'بنزين 98 بريميوم' },
                { value: 'hybrid', label: 'هايبرد هجين' },
                { value: 'electric', label: 'كهربائية بالكامل' },
              ]}
            />
            <Input
              label="آخر 6 أرقام من الشاسيه"
              value={chassisNumberLastDigits}
              onChange={(e) => setChassisNumberLastDigits(e.target.value)}
              placeholder="مثال: 948120"
              maxLength={8}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="تاريخ انتهاء رخصة التسيير *"
              type="date"
              value={trafficLicenseExpiry}
              onChange={(e) => setTrafficLicenseExpiry(e.target.value)}
              required
            />
            <Input
              label="تاريخ الفحص الفني الدوري *"
              type="date"
              value={periodicInspectionExpiry}
              onChange={(e) => setPeriodicInspectionExpiry(e.target.value)}
              required
            />
            <Input
              label="تاريخ انتهاء وثيقة التأمين *"
              type="date"
              value={insuranceExpiry}
              onChange={(e) => setInsuranceExpiry(e.target.value)}
              required
            />
          </div>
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
          rows={2}
        />

        <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button variant="secondary" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit" className="bg-[#582F8E] hover:bg-[#6B3BA7] text-white font-bold">
            {vehicle ? 'حفظ التعديلات' : 'إضافة السيارة للأسطول'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
