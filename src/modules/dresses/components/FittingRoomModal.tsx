import React, { useState, useEffect } from 'react';
import { MapPin, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { FittingRoom } from '../types/v2';
import { dressV2Storage } from '../services/dressV2Storage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

interface FittingRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  room?: FittingRoom | null;
  onSaved?: () => void;
}

export const FittingRoomModal: React.FC<FittingRoomModalProps> = ({
  isOpen,
  onClose,
  room,
  onSaved,
}) => {
  const { currentBusiness, currentBranch, currentBranchId, hasPermission } = useAuth();
  const branches = storage.getBranches(currentBusiness?.id);
  const [branchId, setBranchId] = useState('');
  const [name, setName] = useState('');
  const [capacity, setCapacity] = useState('5');
  const [hasMirrors360, setHasMirrors360] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      if (room) {
        setName(room.name);
        setCapacity(String(room.capacity));
        setHasMirrors360(room.hasMirrors360);
        setIsActive(room.isActive);
        setBranchId(room.branchId || '');
      } else {
        setName('');
        setCapacity('5');
        setHasMirrors360(true);
        setIsActive(true);
        const initialBranch =
          currentBranch?.id && currentBranch.id !== 'all'
            ? currentBranch.id
            : branches[0]?.id || '';
        setBranchId(initialBranch);
      }
    }
  }, [isOpen, room, currentBranch, branches]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('dress.edit')) {
      setErrorMsg('غير مصرح لك بإدارة غرف وأجنحة البروفات.');
      return;
    }
    if (!currentBusiness?.id) {
      setErrorMsg('سياق المنشأة غير متوفر. لا يمكن حفظ غرفة البروفات.');
      return;
    }
    const resolvedBranchId =
      branchId ||
      (currentBranch?.id !== 'all' ? currentBranch?.id : undefined) ||
      branches[0]?.id;

    if (!resolvedBranchId) {
      setErrorMsg('يرجى تحديد فرع الأتيليه التابع له غرفة البروفات.');
      return;
    }
    if (!name) {
      setErrorMsg('يرجى إدخال اسم الغرفة أو الجناح.');
      return;
    }

    const r: FittingRoom = {
      id: room?.id || 'room_' + Date.now(),
      businessId: currentBusiness.id,
      branchId: resolvedBranchId,
      name,
      capacity: Number(capacity) || 4,
      hasMirrors360,
      isActive,
    };

    dressV2Storage.saveFittingRoom(r);
    onSaved?.();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={room ? 'تعديل غرفة البروفات' : 'إضافة جناح أو غرفة قياس جديدة'}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-right font-['Cairo']">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {branches.length > 1 && (
          <Select
            label="فرع الأتيليه *"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            options={branches.map((b) => ({ value: b.id, label: b.name }))}
            required
          />
        )}

        <Input
          label="اسم الغرفة أو الجناح *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. جناح العروس الملكي VIP"
          required
        />

        <Input
          label="سعة مرافقي العروس (أفراد)"
          type="number"
          value={capacity}
          onChange={(e) => setCapacity(e.target.value)}
          required
        />

        <div className="space-y-2 pt-2">
          <label className="flex items-center gap-2 text-xs font-bold text-[#1E293B] cursor-pointer">
            <input
              type="checkbox"
              checked={hasMirrors360}
              onChange={(e) => setHasMirrors360(e.target.checked)}
              className="accent-[#582F8E]"
            />
            <span>مجهزة بمرايا رؤية بانورامية 360 درجة وإضاءة استوديو سينمائية</span>
          </label>

          <label className="flex items-center gap-2 text-xs font-bold text-[#1E293B] cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#582F8E]"
            />
            <span>الغرفة نشطة ومتاحة للاستقبال حالياً</span>
          </label>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            حفظ الغرفة
          </Button>
        </div>
      </form>
    </Modal>
  );
};
