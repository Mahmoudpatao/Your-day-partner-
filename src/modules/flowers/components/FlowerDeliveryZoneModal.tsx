import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { FlowerDeliveryZone } from '../types';
import { flowerStorage } from '../services/flowerStorage';
import { useAuth } from '../../../context/AuthContext';

interface FlowerDeliveryZoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  zone?: FlowerDeliveryZone | null;
}

export const FlowerDeliveryZoneModal: React.FC<FlowerDeliveryZoneModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  zone,
}) => {
  const { currentBusiness, currentUser, currency } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';

  const [zoneName, setZoneName] = useState('');
  const [fee, setFee] = useState('350');
  const [estimatedDeliveryMinutes, setEstimatedDeliveryMinutes] = useState('60');
  const [active, setActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (zone) {
      setZoneName(zone.zoneName);
      setFee(zone.fee.toString());
      setEstimatedDeliveryMinutes(zone.estimatedDeliveryMinutes.toString());
      setActive(zone.active);
    } else {
      setZoneName('');
      setFee('350');
      setEstimatedDeliveryMinutes('60');
      setActive(true);
    }
    setError(null);
  }, [zone, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneName.trim()) {
      setError('يرجى إدخال اسم نطاق التوصيل');
      return;
    }

    const feeNum = parseFloat(fee);
    if (isNaN(feeNum) || feeNum < 0) {
      setError('يرجى إدخال رسوم توصيل صحيحة');
      return;
    }

    try {
      const zoneObj: FlowerDeliveryZone = {
        id: zone?.id || `zone_fl_${Date.now()}`,
        providerId: currentBusiness?.providerId || 'prov_egypt_1',
        businessId,
        zoneName: zoneName.trim(),
        fee: feeNum,
        estimatedDeliveryMinutes: parseInt(estimatedDeliveryMinutes, 10) || 60,
        active,
      };

      flowerStorage.saveDeliveryZone(zoneObj, currentUser?.id);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'حدث خطأ أثناء حفظ نطاق التوصيل');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={zone ? 'تعديل نطاق ورسوم التوصيل' : 'إضافة نطاق توصيل جديد'}
      subtitle="تحديد تكاليف التوصيل المبرد ونقل ديكورات الزهور حسب المناطق والقاعات"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-xs bg-rose-50 text-rose-700 border border-rose-200 rounded-xl">
            {error}
          </div>
        )}

        <Input
          label="اسم المنطقة أو النطاق الجغرافي *"
          value={zoneName}
          onChange={(e) => setZoneName(e.target.value)}
          placeholder="مثال: التجمع الخامس والقاهرة الجديدة"
          required
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label={`رسوم التوصيل (${currency || 'ج.م'}) *`}
            type="number"
            min="0"
            step="10"
            value={fee}
            onChange={(e) => setFee(e.target.value)}
            required
          />
          <Input
            label="وقت التوصيل المقدر (دقائق)"
            type="number"
            min="10"
            step="5"
            value={estimatedDeliveryMinutes}
            onChange={(e) => setEstimatedDeliveryMinutes(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 pt-1">
          <input
            type="checkbox"
            id="zoneActive"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="w-4 h-4 rounded text-[#582F8E] focus:ring-[#582F8E] border-slate-300"
          />
          <label htmlFor="zoneActive" className="text-xs text-[#1E293B] font-medium cursor-pointer">
            النطاق نشط ومتاح للحساب التلقائي لرسوم التوصيل
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {zone ? 'تحديث النطاق' : 'إضافة النطاق'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
