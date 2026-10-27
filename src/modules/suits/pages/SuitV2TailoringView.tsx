import React, { useState, useMemo } from 'react';
import {
  Scissors,
  User,
  Plus,
  Ruler,
  CheckCircle,
  Clock,
  AlertTriangle,
  Sparkles,
  Search,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Input, Select } from '../../../components/common/FormInputs';
import { Modal } from '../../../components/common/Modal';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { suitStorage } from '../services/suitStorage';
import { suitV2Storage } from '../services/suitV2Storage';
import {
  SuitTailoringWorkOrder,
  SuitTailoringStatus,
  GroomDropRatio,
  GroomFitPreference,
} from '../types/v2';
import { SuitAlterationType } from '../types';

export const SuitV2TailoringView: React.FC = () => {
  const { currentBusiness, currentProvider, hasPermission } = useAuth();
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'orders' | 'profiles'>('orders');
  const [refreshKey, setRefreshKey] = useState(0);

  // Modal State for new work order
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [selectedGarmentId, setSelectedGarmentId] = useState('');
  const [assignedEmployeeId, setAssignedEmployeeId] = useState('');
  const [alterationTypes, setAlterationTypes] = useState<SuitAlterationType[]>(['shortening', 'waist_adjustment']);
  const [orderDesc, setOrderDesc] = useState('');
  const [seamLimit, setSeamLimit] = useState('3');
  const [orderCost, setOrderCost] = useState('450');
  const [dueDate, setDueDate] = useState('');
  const [orderStatus, setOrderStatus] = useState<SuitTailoringStatus>('in_progress');
  const [errorMessage, setErrorMessage] = useState('');

  const branches = storage.getBranches(currentBusiness?.id);
  const bookings = storage.getBookings(currentBusiness?.id, selectedBranch).filter((b) => !!b.suitDetails);
  const employees = storage.getEmployees(currentProvider?.id);
  const garments = suitV2Storage.getPhysicalGarments(currentBusiness?.id, selectedBranch);

  const workOrders = useMemo(() => {
    return suitV2Storage.getTailoringWorkOrders(currentBusiness?.id, selectedBranch);
  }, [currentBusiness?.id, selectedBranch, refreshKey]);

  const measurementProfiles = useMemo(() => {
    return suitV2Storage.getMeasurementProfiles(currentBusiness?.id);
  }, [currentBusiness?.id, refreshKey]);

  const toggleType = (t: SuitAlterationType) => {
    setAlterationTypes((prev) => (prev.includes(t) ? prev.filter((item) => item !== t) : [...prev, t]));
  };

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!currentBusiness?.id) {
      setErrorMessage('سياق المنشأة غير محدد.');
      return;
    }
    if (!selectedBookingId) {
      setErrorMessage('يرجى اختيار العقد أو الحجز المرتبط.');
      return;
    }
    if (!assignedEmployeeId) {
      setErrorMessage('يرجى تحديد الترزي المسؤول.');
      return;
    }

    const booking = bookings.find((b) => b.id === selectedBookingId);
    const assignedEmp = employees.find((emp) => emp.id === assignedEmployeeId);

    const orderId = `ord_alt_${Date.now()}`;
    const garment = garments.find((g) => g.id === selectedGarmentId);

    const newOrder: SuitTailoringWorkOrder = {
      id: orderId,
      businessId: currentBusiness.id,
      branchId: booking?.branchId || branches[0]?.id || '',
      bookingId: selectedBookingId,
      bookingNumber: booking?.bookingNumber || 'BK-ST-NEW',
      customerId: booking?.customerId || '',
      suitId: booking?.suitDetails?.suitId || 'suit_default',
      garmentId: selectedGarmentId || undefined,
      garmentBarcode: garment?.barcode,
      assignedEmployeeId,
      assignedEmployeeName: assignedEmp?.name || 'ترزي أول',
      types: alterationTypes,
      description: orderDesc || 'تعديلات وضبط مقاسات البدلة',
      seamAllowanceLimitCm: Number(seamLimit) || 3,
      cost: Number(orderCost) || 0,
      status: orderStatus,
      dueDate: dueDate || new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
    };

    try {
      suitV2Storage.saveTailoringWorkOrder(newOrder);
      setIsOrderModalOpen(false);
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      setErrorMessage(err.message || 'فشل في حفظ أمر الخياطة.');
    }
  };

  const getStatusBadge = (status: SuitTailoringStatus) => {
    switch (status) {
      case 'ready':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">جاهز ومطابق</span>;
      case 'in_progress':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-amber-50 text-amber-700 border border-amber-200">قيد الخياطة</span>;
      case 'quality_check':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-blue-50 text-blue-700 border border-blue-200">فحص الجودة</span>;
      case 'assigned':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-purple-50 text-purple-700 border border-purple-200">مُسند للترزي</span>;
      case 'cancelled':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-rose-50 text-rose-700 border border-rose-200">ملغي</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-gray-50 text-gray-600">{status}</span>;
    }
  };

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold bg-[#F3EAFA] text-[#582F8E] px-2.5 py-0.5 rounded-full">
              ورشة الترزي وهندسة المقاسات V2
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight mt-1">
            أوامر تشغيل الخياطة وتاريخ مقاسات العريس (Tailoring & Drop Ratios)
          </h2>
          <p className="text-xs text-[#64748B]">
            إسناد المهام لترزية معتمدين، تتبع هوامش القماش المسموحة (Seam Allowance)، وحساب تصنيف Drop 6/7/8
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasPermission('suit.manage_alterations') && (
            <Button
              variant="primary"
              onClick={() => {
                if (bookings.length > 0) setSelectedBookingId(bookings[0].id);
                if (employees.length > 0) setAssignedEmployeeId(employees[0].id);
                setIsOrderModalOpen(true);
              }}
              icon={<Plus className="w-4 h-4" />}
            >
              أمر خياطة جديد
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E2E8F0]">
        <button
          onClick={() => setActiveTab('orders')}
          className={`pb-3 px-4 text-xs font-bold transition-colors border-b-2 cursor-pointer ${
            activeTab === 'orders'
              ? 'border-[#582F8E] text-[#582F8E]'
              : 'border-transparent text-[#64748B] hover:text-[#1E293B]'
          }`}
        >
          أوامر الخياطة الميدانية ({workOrders.length})
        </button>
        <button
          onClick={() => setActiveTab('profiles')}
          className={`pb-3 px-4 text-xs font-bold transition-colors border-b-2 cursor-pointer ${
            activeTab === 'profiles'
              ? 'border-[#582F8E] text-[#582F8E]'
              : 'border-transparent text-[#64748B] hover:text-[#1E293B]'
          }`}
        >
          سجل تاريخ مقاسات العملاء وتصنيف Drop ({measurementProfiles.length})
        </button>
      </div>

      {/* Content */}
      {activeTab === 'orders' ? (
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#F8FAFC] text-[#64748B] font-bold border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3.5 px-4">رقم الأمر / العقد</th>
                  <th className="py-3.5 px-4">الترزي المسؤول</th>
                  <th className="py-3.5 px-4">أنواع التعديل</th>
                  <th className="py-3.5 px-4">حد براح القماش</th>
                  <th className="py-3.5 px-4">موعد التسليم</th>
                  <th className="py-3.5 px-4">التكلفة</th>
                  <th className="py-3.5 px-4">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {workOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-[#94A3B8]">
                      لا توجد أوامر خياطة مسجلة حالياً.
                    </td>
                  </tr>
                ) : (
                  workOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#F8FAFC]/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-[#582F8E]">
                        <div>{ord.bookingNumber}</div>
                        {ord.garmentBarcode && (
                          <div className="text-[10px] text-[#94A3B8] font-normal">{ord.garmentBarcode}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-bold text-[#1E293B]">
                        {ord.assignedEmployeeName}
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-[11px] font-semibold text-[#475569]">
                          {ord.types.join(', ')}
                        </div>
                        <div className="text-[10px] text-[#94A3B8] max-w-xs truncate">{ord.description}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-[6px] font-bold text-[10px]">
                          أقصى براح: {ord.seamAllowanceLimitCm || 3} سم
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono">{ord.dueDate}</td>
                      <td className="py-3 px-4 font-bold text-[#1E293B]">{ord.cost} ج.م</td>
                      <td className="py-3 px-4">{getStatusBadge(ord.status)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {measurementProfiles.map((prof) => (
            <div key={prof.id} className="bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-extrabold text-sm text-[#1E293B]">{prof.customerName}</h4>
                  <p className="text-xs text-[#64748B] font-mono mt-0.5">{prof.customerPhone}</p>
                </div>
                {prof.dropClassification && (
                  <span className="px-3 py-1 bg-[#F3EAFA] text-[#582F8E] font-black text-xs rounded-full border border-purple-200">
                    {prof.dropClassification === 'drop_8'
                      ? 'Drop 8 رياضي V-Shape'
                      : prof.dropClassification === 'drop_7'
                      ? 'Drop 7 أثليتيك'
                      : 'Drop 6 كلاسيك'}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2 bg-[#F8FAFC] p-3 rounded-[12px] text-center text-xs">
                <div>
                  <div className="text-[10px] text-[#94A3B8]">الطول</div>
                  <div className="font-bold text-[#1E293B]">{prof.currentMeasurements.height || '-'} سم</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#94A3B8]">الصدر</div>
                  <div className="font-bold text-[#1E293B]">{prof.currentMeasurements.chest || '-'} سم</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#94A3B8]">الخصر</div>
                  <div className="font-bold text-[#1E293B]">{prof.currentMeasurements.waist || '-'} سم</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#94A3B8]">الكتف</div>
                  <div className="font-bold text-[#1E293B]">{prof.currentMeasurements.shoulder || '-'} سم</div>
                </div>
              </div>

              <div className="text-[11px] text-[#64748B]">
                <span className="font-bold text-[#1E293B]">عدد اللقطات التاريخية: </span>
                {prof.snapshots?.length || 1} قياسات مسجلة
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Create Tailoring Work Order */}
      <Modal
        isOpen={isOrderModalOpen}
        onClose={() => setIsOrderModalOpen(false)}
        title="إنشاء أمر تشغيل خياطة وتعديل بدلة عريس"
      >
        <form onSubmit={handleCreateOrder} className="space-y-4 text-xs">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-[10px] text-xs font-bold">
              {errorMessage}
            </div>
          )}

          <Select
            label="العقد أو الحجز المرتبط *"
            value={selectedBookingId}
            onChange={(e) => setSelectedBookingId(e.target.value)}
            options={bookings.map((b) => ({
              value: b.id,
              label: `${b.bookingNumber} - ${b.suitDetails?.suitName || 'بدلة'} (${b.eventDate})`,
            }))}
          />

          <Select
            label="الترزي المسؤول (يُشترط أن يكون موظفاً نشطاً) *"
            value={assignedEmployeeId}
            onChange={(e) => setAssignedEmployeeId(e.target.value)}
            options={employees.map((emp) => ({
              value: emp.id,
              label: `${emp.name} [${emp.status === 'active' ? 'نشط' : emp.status}]`,
            }))}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="تاريخ الاستحقاق والتسليم *"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
            <Input
              label="تكلفة الخياطة والتعديل (ج.م) *"
              type="number"
              value={orderCost}
              onChange={(e) => setOrderCost(e.target.value)}
            />
          </div>

          <Input
            label="حد براح القماش المسموح (سم) - Seam Allowance Limit"
            type="number"
            value={seamLimit}
            onChange={(e) => setSeamLimit(e.target.value)}
            placeholder="مثال: 3"
          />

          <Input
            label="تفاصيل التعديل المطلوبة"
            value={orderDesc}
            onChange={(e) => setOrderDesc(e.target.value)}
            placeholder="مثال: تقصير أكمام الجاكيت 1.5 سم وتضييق البنطلون"
          />

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button variant="ghost" onClick={() => setIsOrderModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              إصدار أمر الخياطة
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
