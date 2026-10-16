import React, { useState, useRef } from 'react';
import { FileCheck, PenTool, CheckCircle2, RotateCcw, ShieldCheck, Printer } from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { Input, Textarea, Select } from '../../../components/common/FormInputs';
import { HallContract, ContractClause } from '../types/v2';
import { hallV2Storage } from '../services/hallV2Storage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';

interface ContractModalProps {
  isOpen: boolean;
  onClose: () => void;
  contract?: HallContract | null;
  onSave: (c: HallContract) => void;
}

export const ContractModal: React.FC<ContractModalProps> = ({
  isOpen,
  onClose,
  contract,
  onSave,
}) => {
  const { currentBusiness, currentBranchId, currentProvider, currency } = useAuth();
  const bookings = storage.getBookings(currentBusiness?.id, currentBranchId);
  const templates = hallV2Storage.getContractTemplates(currentBusiness?.id);
  const activeTemplate = templates[0];

  const [selectedBookingId, setSelectedBookingId] = useState(contract?.bookingId || bookings[0]?.id || '');
  const [customerName, setCustomerName] = useState(contract?.customerName || '');
  const [customerPhone, setCustomerPhone] = useState(contract?.customerPhone || '');
  const [optionalNationalId, setOptionalNationalId] = useState(contract?.optionalNationalId || '');
  const [groomName, setGroomName] = useState(contract?.groomName || '');
  const [brideName, setBrideName] = useState(contract?.brideName || '');
  const [eventDate, setEventDate] = useState(contract?.eventDate || '2026-11-20');
  const [curfewTime, setCurfewTime] = useState(contract?.curfewTime || '02:00 صباحاً');
  const [totalAmount, setTotalAmount] = useState(contract?.totalAmount?.toString() || '150000');
  const [depositAmount, setDepositAmount] = useState(contract?.depositAmount?.toString() || '40000');
  const [securityDepositAmount, setSecurityDepositAmount] = useState(contract?.securityDepositAmount?.toString() || '10000');

  // Configurable Clauses
  const [clauses, setClauses] = useState<ContractClause[]>(
    contract?.clauses || activeTemplate?.clauses || []
  );

  // Digital Signature state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(!!contract?.signatureDataUrl);
  const [signatureDataUrl, setSignatureDataUrl] = useState(contract?.signatureDataUrl || '');
  const [signedByName, setSignedByName] = useState(contract?.signedByName || '');

  // Auto-sync customer & booking data when booking changes
  const handleBookingSelect = (bookingId: string) => {
    setSelectedBookingId(bookingId);
    const b = bookings.find((item) => item.id === bookingId);
    if (b) {
      const cust = storage.getCustomerById(b.customerId);
      if (cust) {
        setCustomerName(cust.name);
        setCustomerPhone(cust.phone);
        if (cust.nationalId) setOptionalNationalId(cust.nationalId);
        if (cust.groomName) setGroomName(cust.groomName);
        if (cust.brideName) setBrideName(cust.brideName);
      }
      setEventDate(b.eventDate);
      setTotalAmount(b.totalAmount.toString());
      setDepositAmount(b.depositAmount.toString());
    }
  };

  // Canvas drawing handlers
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#582F8E';
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasSignature(true);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    if (canvasRef.current) {
      setSignatureDataUrl(canvasRef.current.toDataURL());
    }
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasSignature(false);
    setSignatureDataUrl('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !customerPhone || !selectedBookingId) return;

    const updatedContract: HallContract = {
      id: contract?.id || 'cont_' + Date.now(),
      contractNumber: contract?.contractNumber || `CNT-HALL-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      businessId: currentBusiness?.id || 'biz_halls_baron',
      branchId: currentBranchId || 'branch_halls_cairo',
      bookingId: selectedBookingId,
      customerId: contract?.customerId || 'cust_1',
      customerName,
      customerPhone,
      optionalNationalId: optionalNationalId || undefined,
      hallId: contract?.hallId || 'hall_baron_royal',
      eventDate,
      groomName: groomName || undefined,
      brideName: brideName || undefined,
      totalAmount: parseFloat(totalAmount) || 0,
      depositAmount: parseFloat(depositAmount) || 0,
      securityDepositAmount: parseFloat(securityDepositAmount) || 0,
      curfewTime,
      clauses,
      signatureDataUrl: signatureDataUrl || undefined,
      signedByName: signedByName || customerName,
      signedAt: hasSignature ? new Date().toISOString() : undefined,
      status: hasSignature ? 'signed' : 'draft',
      createdAt: contract?.createdAt || new Date().toISOString(),
    };

    onSave(updatedContract);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={contract ? 'تعديل عقد حجز القاعة' : 'صياغة وتوقيع عقد استضافة حفل زفاف جديد'}
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Booking & Customer Linking */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Select
            label="ربط الحجز المعتمد بالمنظومة *"
            value={selectedBookingId}
            onChange={(e) => handleBookingSelect(e.target.value)}
            options={[
              { value: '', label: 'اختر حجز قاعة من النظام...' },
              ...bookings.map((b) => ({
                value: b.id,
                label: `حجز رقم ${b.bookingNumber} (${b.eventDate}) - ${b.totalAmount.toLocaleString()} ${currency}`,
              })),
            ]}
          />
          <Input
            label="تاريخ المناسبة *"
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label="اسم المستأجر / العميل *"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            required
          />
          <Input
            label="رقم الهاتف للتواصل *"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            required
          />
          <Input
            label="الرقم القومي (اختياري تماماً)"
            value={optionalNationalId}
            onChange={(e) => setOptionalNationalId(e.target.value)}
            placeholder="حقل اختياري غير إلزامي"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="اسم العريس (اختياري)"
            value={groomName}
            onChange={(e) => setGroomName(e.target.value)}
            placeholder="مثال: أحمد محمود النجار"
          />
          <Input
            label="اسم العروسة (اختياري)"
            value={brideName}
            onChange={(e) => setBrideName(e.target.value)}
            placeholder="مثال: ياسمين محمد الشريف"
          />
        </div>

        {/* Financials & Deposit Terms */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-purple-50/50 p-3.5 rounded-[12px] border border-purple-100">
          <Input
            label="إجمالي قيمة التعاقد"
            type="number"
            value={totalAmount}
            onChange={(e) => setTotalAmount(e.target.value)}
          />
          <Input
            label="العربون المدفوع"
            type="number"
            value={depositAmount}
            onChange={(e) => setDepositAmount(e.target.value)}
          />
          <Input
            label="تأمين التلفيات والنظافة"
            type="number"
            value={securityDepositAmount}
            onChange={(e) => setSecurityDepositAmount(e.target.value)}
          />
          <Input
            label="موعد إخلاء القاعة"
            value={curfewTime}
            onChange={(e) => setCurfewTime(e.target.value)}
          />
        </div>

        {/* Configurable Contract Clauses Section */}
        <div className="border border-slate-200 rounded-[12px] p-3.5 space-y-3 bg-slate-50/60">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#582F8E]" />
              <span>بنود وسياسات العقد (قابلة للتخصيص الكامل حسب سياسة القاعة)</span>
            </h4>
            <span className="text-[11px] text-slate-500 font-medium">نموذج تشغيلي قابل للتعديل</span>
          </div>

          <div className="space-y-2">
            {clauses.map((clause, idx) => (
              <div key={clause.id} className="p-2.5 bg-white rounded-lg border border-slate-200 text-xs space-y-1">
                <span className="font-bold text-slate-800">
                  {idx + 1}. {clause.title}
                </span>
                <p className="text-slate-600 text-[11px] leading-relaxed">{clause.body}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Digital Signature Canvas */}
        <div className="border border-purple-200 rounded-[12px] p-3.5 space-y-2 bg-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#582F8E] flex items-center gap-1.5">
              <PenTool className="w-4 h-4" />
              <span>توقيع العميل الإلكتروني المباشر (Digital Signature)</span>
            </span>
            {hasSignature && (
              <button
                type="button"
                onClick={clearSignature}
                className="text-[11px] text-rose-600 hover:underline flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" /> مسح التوقيع وإعادة الرسم
              </button>
            )}
          </div>

          <p className="text-[11px] text-slate-500">
            يمكن للعميل التوقيع بواسطة اللمس أو الماوس مباشرة على الشاشة أدناه:
          </p>

          <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50 flex justify-center">
            <canvas
              ref={canvasRef}
              width={540}
              height={140}
              className="cursor-crosshair bg-white touch-none"
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
            />
          </div>

          <div className="pt-2">
            <Input
              label="اسم الموقع (المستأجر أو وكيله)"
              value={signedByName}
              onChange={(e) => setSignedByName(e.target.value)}
              placeholder="الاسم الثلاثي للشخص الموقع"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button variant="outline" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit" icon={<FileCheck className="w-4 h-4" />}>
            {hasSignature ? 'حفظ وتأكيد توقيع العقد' : 'حفظ كمسودة عقد'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
