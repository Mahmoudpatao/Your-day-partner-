import React, { useState, useMemo } from 'react';
import {
  FileCheck,
  RotateCcw,
  Plus,
  QrCode,
  ShieldAlert,
  CheckCircle,
  Receipt,
  User,
  Calendar,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Input, Select } from '../../../components/common/FormInputs';
import { Modal } from '../../../components/common/Modal';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { suitStorage } from '../services/suitStorage';
import { suitV2Storage } from '../services/suitV2Storage';
import {
  SuitHandoverWaybill,
  SuitItemizedReturnInspection,
  GarmentConditionGrade,
} from '../types/v2';

export const SuitV2HandoverView: React.FC = () => {
  const { currentBusiness, currentProvider, currency, hasPermission } = useAuth();
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'handovers' | 'inspections'>('handovers');
  const [refreshKey, setRefreshKey] = useState(0);

  // Modal State for new Handover
  const [isHandoverModalOpen, setIsHandoverModalOpen] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [selectedGarmentId, setSelectedGarmentId] = useState('');
  const [handoverCondition, setHandoverCondition] = useState<GarmentConditionGrade>('excellent');
  const [customerSigned, setCustomerSigned] = useState(true);
  const [acknowledgementNote, setAcknowledgementNote] = useState('استلمت كامل طقم البدلة والملحقات بحالة ممتازة وجاهزة للاستخدام.');
  const [errorMessage, setErrorMessage] = useState('');

  const branches = storage.getBranches(currentBusiness?.id);
  const bookings = storage.getBookings(currentBusiness?.id, selectedBranch).filter((b) => !!b.suitDetails);
  const garments = suitV2Storage.getPhysicalGarments(currentBusiness?.id, selectedBranch);
  const employees = storage.getEmployees(currentProvider?.id);

  const handovers = useMemo(() => {
    return suitV2Storage.getHandovers(currentBusiness?.id, selectedBranch);
  }, [currentBusiness?.id, selectedBranch, refreshKey]);

  const inspections = useMemo(() => {
    return suitV2Storage.getReturnInspections(currentBusiness?.id, selectedBranch);
  }, [currentBusiness?.id, selectedBranch, refreshKey]);

  const handleCreateHandover = (e: React.FormEvent) => {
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
    if (!selectedGarmentId) {
      setErrorMessage('يرجى اختيار القطعة الفيزيائية المسلّمة.');
      return;
    }

    const booking = bookings.find((b) => b.id === selectedBookingId);
    const garment = garments.find((g) => g.id === selectedGarmentId);
    const customer = storage.getCustomerById(booking?.customerId || '');

    const waybillId = `way_st_${Date.now()}`;
    const waybillNumber = `WAY-ST-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;

    const newWaybill: SuitHandoverWaybill = {
      id: waybillId,
      waybillNumber,
      businessId: currentBusiness.id,
      branchId: booking?.branchId || branches[0]?.id || '',
      bookingId: selectedBookingId,
      bookingNumber: booking?.bookingNumber || 'BK-ST-NEW',
      customerId: booking?.customerId || '',
      customerName: customer?.name || 'عميل عريس',
      customerPhone: customer?.phone || '',
      garmentId: selectedGarmentId,
      garmentBarcode: garment?.barcode || 'GAR-UNKNOWN',
      size: garment?.size || '50',
      componentsIncluded: garment?.components || [],
      accessoriesIncluded: [],
      conditionBeforeRelease: handoverCondition,
      releaseDateTime: new Date().toISOString(),
      expectedReturnDate: booking?.suitDetails?.expectedReturnDate || booking?.eventDate || '',
      dispatchedByEmployeeId: employees[0]?.id || 'usr_employee_1',
      dispatchedByEmployeeName: employees[0]?.name || 'موظف التسليم',
      customerSigned,
      customerAcknowledgementNote: acknowledgementNote,
      createdAt: new Date().toISOString(),
    };

    try {
      suitV2Storage.saveHandover(newWaybill);
      setIsHandoverModalOpen(false);
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      setErrorMessage(err.message || 'فشل في حفظ بوليصة التسليم.');
    }
  };

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold bg-[#F3EAFA] text-[#582F8E] px-2.5 py-0.5 rounded-full">
              بوالص التشغيل والمحاضر الميدانية V2
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight mt-1">
            تسليم البدلات ومحاضر الفحص والاسترجاع المجزأة (Handovers & Inspections)
          </h2>
          <p className="text-xs text-[#64748B]">
            توثيق بوالص التسليم بإقرار العريس الرقمي، وفحص المكونات مجزأة وتسوية مبالغ التأمين المستردة
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasPermission('suit.manage_handover') && (
            <Button
              variant="primary"
              onClick={() => {
                if (bookings.length > 0) setSelectedBookingId(bookings[0].id);
                if (garments.length > 0) setSelectedGarmentId(garments[0].id);
                setIsHandoverModalOpen(true);
              }}
              icon={<Plus className="w-4 h-4" />}
            >
              إصدار بوليصة تسليم بدلة (Handover)
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E2E8F0]">
        <button
          onClick={() => setActiveTab('handovers')}
          className={`pb-3 px-4 text-xs font-bold transition-colors border-b-2 cursor-pointer ${
            activeTab === 'handovers'
              ? 'border-[#582F8E] text-[#582F8E]'
              : 'border-transparent text-[#64748B] hover:text-[#1E293B]'
          }`}
        >
          بوالص التسليم وخروج البدلات ({handovers.length})
        </button>
        <button
          onClick={() => setActiveTab('inspections')}
          className={`pb-3 px-4 text-xs font-bold transition-colors border-b-2 cursor-pointer ${
            activeTab === 'inspections'
              ? 'border-[#582F8E] text-[#582F8E]'
              : 'border-transparent text-[#64748B] hover:text-[#1E293B]'
          }`}
        >
          محاضر الفحص والاسترجاع المجزأة ({inspections.length})
        </button>
      </div>

      {/* Content */}
      {activeTab === 'handovers' ? (
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#F8FAFC] text-[#64748B] font-bold border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3.5 px-4">رقم البوليصة</th>
                  <th className="py-3.5 px-4">العقد / العريس</th>
                  <th className="py-3.5 px-4">باركود البدلة / المقاس</th>
                  <th className="py-3.5 px-4">تاريخ الخروج والتسليم</th>
                  <th className="py-3.5 px-4">الموعد المتوقع للإعادة</th>
                  <th className="py-3.5 px-4">الموظف المسلّم</th>
                  <th className="py-3.5 px-4">توقيع العريس</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {handovers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-[#94A3B8]">
                      لا توجد بوالص تسليم مسجلة حالياً.
                    </td>
                  </tr>
                ) : (
                  handovers.map((h) => (
                    <tr key={h.id} className="hover:bg-[#F8FAFC]/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-[#582F8E]">
                        {h.waybillNumber}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#1E293B]">{h.customerName}</div>
                        <div className="text-[10px] text-[#94A3B8] font-mono">{h.bookingNumber}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono text-[#582F8E] font-bold">{h.garmentBarcode}</span>
                        <span className="text-[#94A3B8] mr-2 text-[10px]">مقاس {h.size}</span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        {h.releaseDateTime.split('T')[0]}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] font-bold text-amber-700">
                        {h.expectedReturnDate}
                      </td>
                      <td className="py-3 px-4">{h.dispatchedByEmployeeName}</td>
                      <td className="py-3 px-4">
                        {h.customerSigned ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-[6px]">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                            موقّع رقمياً
                          </span>
                        ) : (
                          <span className="text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded-[6px]">
                            معلق
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {inspections.map((insp) => (
            <div key={insp.id} className="bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#1E293B]">محضر فحص العقد: {insp.bookingNumber}</span>
                    <span className="font-mono text-xs text-[#582F8E] font-bold bg-[#F3EAFA] px-2 py-0.5 rounded-[6px]">
                      {insp.garmentBarcode}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    تاريخ الفحص: {insp.inspectionDate} · الفاحص: {insp.inspectedByEmployeeName}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-full">
                    الحالة النهائية: {insp.finalConditionGrade}
                  </span>
                  <span className="text-xs font-bold text-purple-700 bg-purple-50 px-3 py-1 rounded-full">
                    الإجراء التالي: {insp.nextAction}
                  </span>
                </div>
              </div>

              {/* Items checklist */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {insp.itemsChecklist.map((item, idx) => (
                  <div key={idx} className="bg-[#F8FAFC] p-2.5 rounded-[10px] border border-[#E2E8F0] text-xs">
                    <div className="font-bold text-[#1E293B]">{item.name}</div>
                    <div className="flex items-center justify-between text-[11px] text-[#64748B] mt-1">
                      <span>{item.isReturned ? '✅ تم الاسترجاع' : '❌ مفقود'}</span>
                      <span className="font-semibold">{item.condition}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Financial settlement summary */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-purple-50/50 p-3 rounded-[12px] border border-purple-100 text-xs font-bold">
                <div className="text-purple-900">
                  رسوم الغسيل والتلفيات المستقطعة: {insp.totalCleaningCharge + insp.totalDamageCharge} {currency}
                </div>
                <div className="text-emerald-700">
                  مبلغ التأمين المسترد للعريس: {insp.depositRefunded} {currency}
                </div>
                {insp.refundPaymentMethod && (
                  <div className="text-[#64748B] text-[11px]">
                    طريقة الرد: {insp.refundPaymentMethod}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Create Handover */}
      <Modal
        isOpen={isHandoverModalOpen}
        onClose={() => setIsHandoverModalOpen(false)}
        title="إصدار بوليصة تسليم بدلة عريس (Digital Handover Waybill)"
      >
        <form onSubmit={handleCreateHandover} className="space-y-4 text-xs">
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
            label="القطعة الفيزيائية المسلّمة *"
            value={selectedGarmentId}
            onChange={(e) => setSelectedGarmentId(e.target.value)}
            options={garments
              .filter((g) => g.status === 'available')
              .map((g) => ({
                value: g.id,
                label: `${g.barcode} - ${g.suitName} [مقاس ${g.size}]`,
              }))}
          />

          <Select
            label="حالة القطعة قبل التسليم"
            value={handoverCondition}
            onChange={(e) => setHandoverCondition(e.target.value as GarmentConditionGrade)}
            options={[
              { value: 'mint', label: 'جديد تماماً (Mint)' },
              { value: 'excellent', label: 'ممتاز وخالي من أي عيوب (Excellent)' },
              { value: 'good', label: 'جيد جداً (Good)' },
            ]}
          />

          <Input
            label="إقرار واستلام العريس"
            value={acknowledgementNote}
            onChange={(e) => setAcknowledgementNote(e.target.value)}
          />

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="custSigned"
              checked={customerSigned}
              onChange={(e) => setCustomerSigned(e.target.checked)}
              className="rounded text-[#582F8E] focus:ring-[#582F8E]"
            />
            <label htmlFor="custSigned" className="font-bold text-[#1E293B]">
              اعتماد توقيع العريس الإلكتروني على بوليصة الاستلام
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button variant="ghost" onClick={() => setIsHandoverModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              إصدار البوليصة وتسليم البدلة
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
