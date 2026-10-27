import React, { useState, useMemo } from 'react';
import {
  Tag,
  Plus,
  QrCode,
  Search,
  Filter,
  CheckCircle,
  AlertTriangle,
  RotateCcw,
  Scissors,
  Sparkles,
  ShoppingBag,
  ExternalLink,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Input, Select } from '../../../components/common/FormInputs';
import { Modal } from '../../../components/common/Modal';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { suitStorage } from '../services/suitStorage';
import { suitV2Storage } from '../services/suitV2Storage';
import {
  SuitPhysicalGarment,
  GarmentLifecycleStatus,
  GarmentConditionGrade,
} from '../types/v2';

export const SuitV2GarmentsView: React.FC = () => {
  const { currentBusiness, currentProvider, currency, hasPermission } = useAuth();
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sizeFilter, setSizeFilter] = useState<string>('all');
  const [refreshKey, setRefreshKey] = useState(0);

  // Modal State for new physical unit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSuitId, setSelectedSuitId] = useState('');
  const [garmentSize, setGarmentSize] = useState('50');
  const [garmentColor, setGarmentColor] = useState('أسود ملكي');
  const [acquisitionCost, setAcquisitionCost] = useState('18000');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [conditionGrade, setConditionGrade] = useState<GarmentConditionGrade>('mint');
  const [maxLifecycle, setMaxLifecycle] = useState('18');
  const [turnaroundHours, setTurnaroundHours] = useState('24');
  const [notes, setNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Sale Modal State
  const [saleGarment, setSaleGarment] = useState<SuitPhysicalGarment | null>(null);
  const [salePrice, setSalePrice] = useState('22000');
  const [saleCustomerId, setSaleCustomerId] = useState('');

  const branches = storage.getBranches(currentBusiness?.id);
  const suits = suitStorage.getSuits(currentBusiness?.id, selectedBranch);
  const customers = storage.getCustomers(currentProvider?.id);

  const physicalGarments = useMemo(() => {
    return suitV2Storage.getPhysicalGarments(
      currentBusiness?.id,
      selectedBranch,
      undefined,
      sizeFilter === 'all' ? undefined : sizeFilter
    );
  }, [currentBusiness?.id, selectedBranch, sizeFilter, refreshKey]);

  const filteredGarments = useMemo(() => {
    return physicalGarments.filter((g) => {
      if (statusFilter !== 'all' && g.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchBarcode = g.barcode.toLowerCase().includes(q);
        const matchName = g.suitName.toLowerCase().includes(q);
        const matchSize = g.size.toLowerCase().includes(q);
        if (!matchBarcode && !matchName && !matchSize) return false;
      }
      return true;
    });
  }, [physicalGarments, statusFilter, searchQuery]);

  const handleCreateGarment = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!currentBusiness?.id) {
      setErrorMessage('سياق المنشأة غير محدد.');
      return;
    }
    if (!selectedSuitId) {
      setErrorMessage('يرجى اختيار موديل البدلة من الكتالوج.');
      return;
    }

    const parentSuit = suits.find((s) => s.id === selectedSuitId);
    const garmentId = `gar_${Date.now()}`;
    const generatedBarcode = barcodeInput.trim() || `GAR-ST-${Math.floor(1000 + Math.random() * 9000)}`;

    const newGarment: SuitPhysicalGarment = {
      id: garmentId,
      businessId: currentBusiness.id,
      branchId: parentSuit?.branchId || branches[0]?.id || '',
      suitId: selectedSuitId,
      suitName: parentSuit?.name || 'بدلة عريس',
      barcode: generatedBarcode,
      qrCodeValue: `YDP-SUIT-${generatedBarcode}`,
      size: garmentSize,
      color: garmentColor,
      components: [
        { id: `c_${Date.now()}_jk`, componentType: 'jacket', name: 'جاكيت البدلة', size: garmentSize, barcode: `JK-${generatedBarcode}`, condition: conditionGrade },
        { id: `c_${Date.now()}_tr`, componentType: 'trousers', name: 'بنطلون البدلة', size: garmentSize, barcode: `TR-${generatedBarcode}`, condition: conditionGrade },
      ],
      conditionGrade,
      status: 'available',
      acquisitionDate: new Date().toISOString().split('T')[0],
      acquisitionCost: Number(acquisitionCost) || 0,
      rentalCount: 0,
      maxRentalLifecycle: Number(maxLifecycle) || 18,
      turnaroundBufferHours: Number(turnaroundHours) || 24,
      notes,
      createdAt: new Date().toISOString(),
    };

    try {
      suitV2Storage.savePhysicalGarment(newGarment);
      setIsModalOpen(false);
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      setErrorMessage(err.message || 'فشل في حفظ القطعة الفيزيائية.');
    }
  };

  const handleConfirmSale = () => {
    if (!saleGarment) return;
    try {
      suitV2Storage.recordGarmentSale(
        saleGarment.id,
        Number(salePrice) || 0,
        saleCustomerId || customers[0]?.id || 'cust_walkin'
      );
      setSaleGarment(null);
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      alert(err.message || 'فشل في تسجيل عملية البيع.');
    }
  };

  const getStatusBadge = (status: GarmentLifecycleStatus) => {
    switch (status) {
      case 'available':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">متاح للإيجار</span>;
      case 'rented':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-purple-50 text-purple-700 border border-purple-200">مؤجر للعريس</span>;
      case 'cleaning':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-blue-50 text-blue-700 border border-blue-200">في التنظيف الجاف</span>;
      case 'alteration':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-amber-50 text-amber-700 border border-amber-200">في ورشة الترزي</span>;
      case 'maintenance':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-rose-50 text-rose-700 border border-rose-200">قيد الصيانة</span>;
      case 'sold':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-slate-100 text-slate-700 border border-slate-300">مباعة نهائياً</span>;
      case 'retired':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-gray-100 text-gray-500 border border-gray-300">متقاعدة ومُهلكة</span>;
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
              إدارة المخزون الفيزيائي V2
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight mt-1">
            مخزون قطع البدلات المسلسلة والباركود (Physical Garments)
          </h2>
          <p className="text-xs text-[#64748B]">
            تتبع القطع الفردية برقم الباركود والمقاس واللون وحالة الاستهلاك ودورات الإيجار الفعلية
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasPermission('suit.manage_garments') && (
            <Button
              variant="primary"
              onClick={() => {
                if (suits.length > 0) setSelectedSuitId(suits[0].id);
                setIsModalOpen(true);
              }}
              icon={<Plus className="w-4 h-4" />}
            >
              إضافة قطعة مسلسلة جديدة
            </Button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-[16px] border border-[#E2E8F0] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#94A3B8] absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="البحث بالباركود، اسم البدلة، أو المقاس..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pr-9 pl-3 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-[10px] focus:outline-none focus:border-[#582F8E]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            label=""
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            options={[
              { value: 'all', label: 'كافة الفروع' },
              ...branches.map((b) => ({ value: b.id, label: b.name })),
            ]}
          />
          <Select
            label=""
            value={sizeFilter}
            onChange={(e) => setSizeFilter(e.target.value)}
            options={[
              { value: 'all', label: 'كافة المقاسات' },
              { value: '46', label: 'مقاس 46' },
              { value: '48', label: 'مقاس 48' },
              { value: '50', label: 'مقاس 50' },
              { value: '52', label: 'مقاس 52' },
              { value: '54', label: 'مقاس 54' },
              { value: '56', label: 'مقاس 56' },
            ]}
          />
          <Select
            label=""
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'all', label: 'كافة الحالات' },
              { value: 'available', label: 'متاح' },
              { value: 'rented', label: 'مؤجر' },
              { value: 'cleaning', label: 'تنظيف جاف' },
              { value: 'alteration', label: 'تعديل خياطة' },
              { value: 'maintenance', label: 'صيانة' },
              { value: 'sold', label: 'مباعة' },
              { value: 'retired', label: 'متقاعدة' },
            ]}
          />
        </div>
      </div>

      {/* Garments Table */}
      <div className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-[#F8FAFC] text-[#64748B] font-bold border-b border-[#E2E8F0]">
              <tr>
                <th className="py-3.5 px-4">باركود القطعة</th>
                <th className="py-3.5 px-4">موديل البدلة</th>
                <th className="py-3.5 px-4">المقاس / اللون</th>
                <th className="py-3.5 px-4">مكونات الطقم</th>
                <th className="py-3.5 px-4">الحالة التشغيلية</th>
                <th className="py-3.5 px-4">دورات الإيجار</th>
                <th className="py-3.5 px-4">درجة الجودة</th>
                <th className="py-3.5 px-4">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filteredGarments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-[#94A3B8]">
                    لا توجد قطع فيزيائية مسجلة تطابق محددات البحث الحالية.
                  </td>
                </tr>
              ) : (
                filteredGarments.map((g) => (
                  <tr key={g.id} className="hover:bg-[#F8FAFC]/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-[#582F8E]">
                      <div className="flex items-center gap-1.5">
                        <QrCode className="w-4 h-4 text-purple-400" />
                        <span>{g.barcode}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-bold text-[#1E293B]">
                      {g.suitName}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-extrabold text-[#582F8E] bg-[#F3EAFA] px-2 py-0.5 rounded-[6px]">
                        {g.size}
                      </span>
                      <span className="text-[#64748B] mr-2 text-[11px]">{g.color}</span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 text-[11px] text-[#64748B]">
                        {g.components.map((c) => c.name).join(' + ')}
                      </div>
                    </td>
                    <td className="py-3 px-4">{getStatusBadge(g.status)}</td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-[#1E293B]">{g.rentalCount}</span>
                      <span className="text-[#94A3B8] text-[10px]"> / {g.maxRentalLifecycle} دورة</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-[11px] font-semibold text-[#475569]">
                        {g.conditionGrade === 'mint'
                          ? '🌟 جديد زيرو'
                          : g.conditionGrade === 'excellent'
                          ? 'ممتاز'
                          : g.conditionGrade === 'good'
                          ? 'جيد جداً'
                          : 'مقبول'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        {g.status === 'available' && hasPermission('suit.manage_garments') && (
                          <button
                            onClick={() => {
                              setSaleGarment(g);
                              setSalePrice('22000');
                            }}
                            className="px-2 py-1 text-[11px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-[6px] transition-colors"
                            title="تسجيل بيع مباشر نهائي"
                          >
                            بيع مباشر
                          </button>
                        )}
                        <span className="text-[10px] text-[#94A3B8]">
                          {g.turnaroundBufferHours}h فاصل
                        </span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Create Physical Garment */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="إضافة قطعة فيزيائية مسلسلة لمخزون البدلات"
      >
        <form onSubmit={handleCreateGarment} className="space-y-4 text-xs">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-[10px] text-xs font-bold">
              {errorMessage}
            </div>
          )}

          <Select
            label="موديل البدلة من الكتالوج *"
            value={selectedSuitId}
            onChange={(e) => setSelectedSuitId(e.target.value)}
            options={suits.map((s) => ({ value: s.id, label: `${s.name} (${s.code})` }))}
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="المقاس الفيزيائي *"
              value={garmentSize}
              onChange={(e) => setGarmentSize(e.target.value)}
              options={[
                { value: '46', label: '46' },
                { value: '48', label: '48' },
                { value: '50', label: '50' },
                { value: '52', label: '52' },
                { value: '54', label: '54' },
                { value: '56', label: '56' },
              ]}
            />
            <Input
              label="اللون"
              value={garmentColor}
              onChange={(e) => setGarmentColor(e.target.value)}
              placeholder="مثال: أسود ملكي"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="رقم الباركود (اختياري، يولد تلقائياً)"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="GAR-ST-XXXX"
            />
            <Input
              label="تكلفة الاقتناء والشراء (ج.م)"
              type="number"
              value={acquisitionCost}
              onChange={(e) => setAcquisitionCost(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Select
              label="درجة الحالة الأولية"
              value={conditionGrade}
              onChange={(e) => setConditionGrade(e.target.value as GarmentConditionGrade)}
              options={[
                { value: 'mint', label: 'جديد تماماً (Mint)' },
                { value: 'excellent', label: 'ممتاز (Excellent)' },
                { value: 'good', label: 'جيد (Good)' },
              ]}
            />
            <Input
              label="الحد الأقصى للإيجارات"
              type="number"
              value={maxLifecycle}
              onChange={(e) => setMaxLifecycle(e.target.value)}
            />
            <Input
              label="فاصل التعقيم والكي (ساعات)"
              type="number"
              value={turnaroundHours}
              onChange={(e) => setTurnaroundHours(e.target.value)}
            />
          </div>

          <Input
            label="ملاحظات القطعة"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="مثال: قماش صوف إيطالي خفيف يحتاج عناية خاصة بالبخار"
          />

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button variant="ghost" onClick={() => setIsModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              حفظ القطعة بالمخزون
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Direct Sale */}
      <Modal
        isOpen={!!saleGarment}
        onClose={() => setSaleGarment(null)}
        title="تسجيل بيع مباشر لقطعة بدلة فيزيائية"
      >
        <div className="space-y-4 text-xs">
          <p className="text-[#64748B]">
            تسجيل البيع المباشر سيقوم بتخريج القطعة [{saleGarment?.barcode}] نهائياً من دورة الإيجار مع الحفاظ على كامل السجلات التاريخية للحسابات والتقارير.
          </p>

          <Select
            label="العميل المشتري *"
            value={saleCustomerId}
            onChange={(e) => setSaleCustomerId(e.target.value)}
            options={customers.map((c) => ({ value: c.id, label: `${c.name} (${c.phone})` }))}
          />

          <Input
            label="سعر البيع المباشر المعتمد (ج.م) *"
            type="number"
            value={salePrice}
            onChange={(e) => setSalePrice(e.target.value)}
          />

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button variant="ghost" onClick={() => setSaleGarment(null)}>
              إلغاء
            </Button>
            <Button variant="primary" onClick={handleConfirmSale}>
              تأكيد البيع وتخريج الأصل
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
