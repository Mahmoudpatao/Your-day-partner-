import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { flowerV2Storage } from '../services/flowerV2Storage';
import { WeddingFloralBrief } from '../types/v2';
import {
  FileText,
  Plus,
  Calendar,
  MapPin,
  Users,
  CheckCircle2,
  Lock,
  Sparkles,
  DollarSign,
  AlertTriangle,
  Eye,
  Check,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Modal } from '../../../components/common/Modal';
import { Input, Select } from '../../../components/common/FormInputs';

export const FlowerV2BriefsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission, currentUser } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';

  const [selectedBrief, setSelectedBrief] = useState<WeddingFloralBrief | null>(null);
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [approvingBrief, setApprovingBrief] = useState<WeddingFloralBrief | null>(null);
  const [approvalName, setApprovalName] = useState('');
  const [approvalAgreedPrice, setApprovalAgreedPrice] = useState('');
  const [approvalDeposit, setApprovalDeposit] = useState('');
  const [approvalNotes, setApprovalNotes] = useState('');

  const briefs = flowerV2Storage.getBriefs(businessId, currentBranchId);

  const handleOpenApproveModal = (b: WeddingFloralBrief) => {
    setApprovingBrief(b);
    setApprovalAgreedPrice(String(b.budget || 50000));
    setApprovalDeposit(String(Math.round((b.budget || 50000) * 0.3)));
    setApprovalName('العروس مريم الشريف');
    setApprovalModalOpen(true);
  };

  const handleConfirmApproval = (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvingBrief) return;

    try {
      flowerV2Storage.approveFloralDesign({
        briefId: approvingBrief.id,
        customerId: approvingBrief.customerId,
        approvedByRef: approvalName,
        businessId,
        agreedPrice: parseFloat(approvalAgreedPrice) || approvingBrief.budget,
        depositAgreed: parseFloat(approvalDeposit) || 0,
        notes: approvalNotes,
        actingUserId: currentUser?.id,
      });
      setApprovalModalOpen(false);
      setApprovingBrief(null);
    } catch (err: any) {
      alert(err.message || 'فشل اعتماد التصميم');
    }
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Header */}
      <div className="bg-white rounded-[16px] p-6 border border-[#E2E8F0] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#F3EAFA] text-[#582F8E]">
              مخططات الزهور وبريف العرسان V2
            </span>
            <span className="text-xs text-[#64748B]">·</span>
            <span className="text-xs text-[#64748B]">ربط مباشر مع حجز الزفاف والعميل المركزي</span>
          </div>
          <h2 className="text-xl font-extrabold text-[#1E293B]">مخططات زهور الأفراح (Wedding Floral Briefs)</h2>
          <p className="text-xs text-[#64748B]">
            توثيق متطلبات العروس، الكوشة، سنتربيس الطاولات، باقات الوصيفات، سيارة الزفاف واعتماد العقود نهائياً.
          </p>
        </div>
      </div>

      {/* Briefs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {briefs.map((b) => {
          const isApproved = b.status === 'approved' || b.status === 'production_ready';

          return (
            <div
              key={b.id}
              className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-xs hover:border-[#582F8E]/40 transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-[#1E293B]">
                      حجز #{b.bookingId}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        isApproved
                          ? 'bg-emerald-50 text-emerald-700'
                          : b.status === 'cancelled'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {b.status === 'approved'
                        ? 'معتمد ومقفل'
                        : b.status === 'proposed'
                        ? 'عرض مقترح قيد المراجعة'
                        : b.status === 'cancelled'
                        ? 'ملغي'
                        : b.status}
                    </span>
                  </div>

                  <span className="text-xs font-bold text-[#582F8E] bg-[#F3EAFA] px-2 py-0.5 rounded-md">
                    الإصدار {b.currentRevision}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-extrabold text-[#1E293B] flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#582F8E]" />
                    {b.venue}
                  </h3>
                  <div className="flex items-center gap-4 text-xs text-[#64748B] mt-1">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#64748B]" />
                      تاريخ الزفاف: {b.weddingDate}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#64748B]" />
                      {b.guestCount} معازيم ({b.tableCount} طاولة)
                    </span>
                  </div>
                </div>

                {/* Requirements Summary */}
                <div className="p-3 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] text-xs space-y-1.5">
                  <div>
                    <span className="text-[11px] font-bold text-[#1E293B] block">مسكة العروس:</span>
                    <p className="text-[#64748B] text-[11px]">{b.brideBouquetRequirements.style}</p>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-[#1E293B] block">الكوشة والمسرح:</span>
                    <p className="text-[#64748B] text-[11px]">{b.stageDecor.backdropType}</p>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-[#1E293B] block">تزيين الطاولات:</span>
                    <p className="text-[#64748B] text-[11px]">{b.tableDecor.guestTableCenterpiecesCount} سنتربيس ({b.tableDecor.centerpieceType})</p>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-[#64748B] block">الميزانية المستهدفة:</span>
                  <span className="text-sm font-extrabold text-[#582F8E]">
                    {b.budget.toLocaleString()} {currency}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs flex items-center gap-1"
                    onClick={() => setSelectedBrief(b)}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    عرض التفاصيل
                  </Button>

                  {!isApproved && b.status !== 'cancelled' && hasPermission('flower.manage_briefs') && (
                    <Button
                      size="sm"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs flex items-center gap-1"
                      onClick={() => handleOpenApproveModal(b)}
                    >
                      <Check className="w-3.5 h-3.5" />
                      اعتماد العميل
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Approve Modal */}
      {approvalModalOpen && approvingBrief && (
        <Modal
          isOpen={approvalModalOpen}
          onClose={() => setApprovalModalOpen(false)}
          title={`اعتماد مخطط زفاف: ${approvingBrief.venue}`}
          maxWidth="lg"
        >
          <form onSubmit={handleConfirmApproval} className="space-y-4 text-right" dir="rtl">
            <div className="p-3 bg-amber-50 rounded-[10px] border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>
                تنبيه: عند تأكيد الاعتماد سيتم إنشاء لقطة معتمدة (Approved Design Snapshot) غير قابلة للتعديل
                نهائياً لتثبيت التكلفة والخامات المتفق عليها مع العميل.
              </span>
            </div>

            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">اسم المفوض بالاعتماد / صفته *</label>
              <Input
                value={approvalName}
                onChange={(e) => setApprovalName(e.target.value)}
                placeholder="مثال: مريم الشريف (توقيع العروس في المعرض)"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-[#1E293B] block mb-1">إجمالي السعر المتفق عليه ({currency})</label>
                <Input
                  type="number"
                  value={approvalAgreedPrice}
                  onChange={(e) => setApprovalAgreedPrice(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#1E293B] block mb-1">العربون المتفق عليه ({currency})</label>
                <Input
                  type="number"
                  value={approvalDeposit}
                  onChange={(e) => setApprovalDeposit(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">ملاحظات وشروط خاصة بالعقد</label>
              <textarea
                value={approvalNotes}
                onChange={(e) => setApprovalNotes(e.target.value)}
                rows={2}
                className="w-full text-xs p-2.5 rounded-[10px] border border-[#E2E8F0] focus:border-[#582F8E] focus:outline-hidden"
                placeholder="ملاحظات العقد والالتزام بالجدول الزمني..."
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <Button type="button" variant="outline" onClick={() => setApprovalModalOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white">
                تأكيد الاعتماد وقفل المخطط
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Brief Details Modal */}
      {selectedBrief && (
        <Modal
          isOpen={!!selectedBrief}
          onClose={() => setSelectedBrief(null)}
          title={`مخطط زهور: ${selectedBrief.venue}`}
          maxWidth="2xl"
        >
          <div className="space-y-4 text-right text-xs" dir="rtl">
            <div className="grid grid-cols-2 gap-3 p-3 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0]">
              <div>
                <span className="text-[#64748B] block">تاريخ الزفاف:</span>
                <span className="font-bold text-[#1E293B]">{selectedBrief.weddingDate}</span>
              </div>
              <div>
                <span className="text-[#64748B] block">الميزانية المرصودة:</span>
                <span className="font-bold text-[#582F8E]">{selectedBrief.budget.toLocaleString()} {currency}</span>
              </div>
              <div>
                <span className="text-[#64748B] block">الطراز:</span>
                <span className="font-bold text-[#1E293B]">{selectedBrief.style}</span>
              </div>
              <div>
                <span className="text-[#64748B] block">الحالة:</span>
                <span className="font-bold text-[#1E293B]">{selectedBrief.status}</span>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-extrabold text-[#1E293B] text-xs">تفاصيل وتوزيعات الزهور بالقاعة</h4>
              <div className="p-3 bg-white border border-[#E2E8F0] rounded-[10px] space-y-1.5 leading-relaxed text-[#64748B]">
                <p><strong>مسكة العروس:</strong> {selectedBrief.brideBouquetRequirements.style} ({selectedBrief.brideBouquetRequirements.notes})</p>
                <p><strong>كوشة العروسين:</strong> {selectedBrief.stageDecor.backdropType} - أبعاد: {selectedBrief.stageDecor.dimensionsMeters || '3x3م'}</p>
                <p><strong>مدخل وممر الزفاف:</strong> قوس ترحيبي مع {selectedBrief.entranceDecor.aisleStandsCount} أعمدة زهور مضاءة</p>
                <p><strong>طاولات المعازيم:</strong> {selectedBrief.tableDecor.guestTableCenterpiecesCount} سنتربيس مرتفع + {selectedBrief.tableDecor.vipTablesCount} طاولات VIP</p>
                <p><strong>تزيين السيارة:</strong> {selectedBrief.carDecor.floralStyle}</p>
                <p><strong>كعكة الزفاف:</strong> {selectedBrief.cakeDecor.tierCount} أدوار ({selectedBrief.cakeDecor.floralStyle})</p>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-[#E2E8F0]">
              <Button onClick={() => setSelectedBrief(null)}>إغلاق</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
