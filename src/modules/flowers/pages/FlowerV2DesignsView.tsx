import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { flowerV2Storage } from '../services/flowerV2Storage';
import { FlowerArrangementV2, ApprovedDesignSnapshot, FloralDesignStatus } from '../types/v2';
import {
  Sparkles,
  Plus,
  CheckCircle2,
  Lock,
  Layers,
  Palette,
  Eye,
  Calendar,
  FileCheck,
  Tag,
  DollarSign,
  AlertCircle,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Modal } from '../../../components/common/Modal';
import { Input, Select } from '../../../components/common/FormInputs';

export const FlowerV2DesignsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission, currentUser } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';

  const [activeTab, setActiveTab] = useState<'catalog' | 'snapshots' | 'approvals'>('catalog');
  const [selectedArrangement, setSelectedArrangement] = useState<FlowerArrangementV2 | null>(null);
  const [selectedSnapshot, setSelectedSnapshot] = useState<ApprovedDesignSnapshot | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Form state
  const [formNameAr, setFormNameAr] = useState('');
  const [formCategory, setFormCategory] = useState<string>('bridal_bouquet');
  const [formStyle, setFormStyle] = useState<string>('classic_royal');
  const [formBasePrice, setFormBasePrice] = useState('3500');
  const [formLaborFee, setFormLaborFee] = useState('600');
  const [formDuration, setFormDuration] = useState('60');
  const [formDesc, setFormDesc] = useState('');
  const [formColors, setFormColors] = useState('#FFFFFF, #FEF3C7');

  const arrangements = flowerV2Storage.getArrangements(businessId, currentBranchId);
  const ledger = flowerV2Storage.getApprovalLedger(businessId);

  const handleCreateArrangement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNameAr) return;

    const newArr: FlowerArrangementV2 = {
      id: `fl_arr_${Date.now()}`,
      businessId,
      branchId: currentBranchId && currentBranchId !== 'all' ? currentBranchId : 'br_flowers_tagamoa',
      sku: `ARR-${Date.now().toString().slice(-4)}`,
      name: formNameAr,
      nameAr: formNameAr,
      category: formCategory as any,
      description: formDesc || 'تصميم استوديو زهور مخصص لحفلات الزفاف',
      style: formStyle as any,
      colorPalette: formColors.split(',').map((c) => c.trim()),
      seasonality: 'all_year',
      defaultDurationMinutes: parseInt(formDuration, 10) || 60,
      basePrice: parseFloat(formBasePrice) || 0,
      laborFee: parseFloat(formLaborFee) || 0,
      estimatedMaterialCost: Math.round((parseFloat(formBasePrice) || 0) * 0.4),
      targetMarginPercentage: 55,
      moodboardItems: [],
      revisions: [
        {
          revisionNumber: 1,
          updatedAt: new Date().toISOString(),
          notes: 'إنشاء التصميم الأولي',
          changesSummary: 'إطلاق أولي في الكتالوج',
          authorEmployeeId: currentUser?.id || 'usr_owner_1',
        },
      ],
      currentRevision: 1,
      status: 'production_ready',
      active: true,
      createdAt: new Date().toISOString(),
    };

    flowerV2Storage.saveArrangement(newArr, currentUser?.id);
    setCreateModalOpen(false);
    setFormNameAr('');
    setFormDesc('');
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Header */}
      <div className="bg-white rounded-[16px] p-6 border border-[#E2E8F0] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#F3EAFA] text-[#582F8E]">
              استوديو التصميم الزهري V2
            </span>
            <span className="text-xs text-[#64748B]">·</span>
            <span className="text-xs text-[#64748B]">إصدارات التصاميم وسجل الاعتماد غير القابل للتعديل</span>
          </div>
          <h2 className="text-xl font-extrabold text-[#1E293B]">كتالوج التصاميم، لوحات الإلهام واعتمادات العرائس</h2>
          <p className="text-xs text-[#64748B]">
            إدارة مسكات العرائس، سنتربيس الطاولات، أطواق الكوشة وسجلات الاعتماد (Snapshots) المغلقة تجارياً.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasPermission('flower.manage_designs') && (
            <Button
              size="sm"
              className="bg-[#582F8E] hover:bg-[#43236e] text-white flex items-center gap-1.5 shadow-xs"
              onClick={() => setCreateModalOpen(true)}
            >
              <Plus className="w-4 h-4" />
              إضافة تصميم جديد
            </Button>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
        <button
          onClick={() => setActiveTab('catalog')}
          className={`px-4 py-2 rounded-[10px] text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'catalog'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'text-[#64748B] hover:bg-[#F8FAFC]'
          }`}
        >
          كتالوج التصاميم ({arrangements.length})
        </button>
        <button
          onClick={() => setActiveTab('approvals')}
          className={`px-4 py-2 rounded-[10px] text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'approvals'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'text-[#64748B] hover:bg-[#F8FAFC]'
          }`}
        >
          سجل اعتمادات العميل Ledger ({ledger.length})
        </button>
      </div>

      {/* Tab: Catalog */}
      {activeTab === 'catalog' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {arrangements.map((arr) => {
            const margin =
              arr.basePrice > 0
                ? Math.round(
                    ((arr.basePrice - (arr.estimatedMaterialCost + arr.laborFee)) / arr.basePrice) * 100
                  )
                : 0;

            return (
              <div
                key={arr.id}
                className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-xs hover:border-[#582F8E]/40 transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#F3EAFA] text-[#582F8E]">
                      {arr.category}
                    </span>
                    <span className="text-[11px] font-semibold text-[#64748B] flex items-center gap-1">
                      <Tag className="w-3 h-3 text-[#64748B]" />
                      {arr.sku}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-extrabold text-[#1E293B]">{arr.nameAr}</h3>
                    <p className="text-xs text-[#64748B] line-clamp-2 mt-1 leading-relaxed">
                      {arr.description}
                    </p>
                  </div>

                  {/* Colors */}
                  <div className="flex items-center gap-1.5 pt-1">
                    <span className="text-[11px] text-[#64748B] ml-1">اللوحة اللونية:</span>
                    {arr.colorPalette.map((c, i) => (
                      <span
                        key={i}
                        className="w-4 h-4 rounded-full border border-gray-300 shadow-xs"
                        style={{ backgroundColor: c }}
                        title={c}
                      />
                    ))}
                  </div>

                  {/* Cost & Margins */}
                  <div className="bg-[#F8FAFC] rounded-[10px] p-2.5 text-xs grid grid-cols-3 gap-2 border border-[#E2E8F0]">
                    <div>
                      <span className="text-[10px] text-[#64748B] block">تكلفة الخامات:</span>
                      <span className="font-bold text-[#1E293B]">
                        {arr.estimatedMaterialCost.toLocaleString()} {currency}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#64748B] block">المصنعية:</span>
                      <span className="font-bold text-[#1E293B]">
                        {arr.laborFee.toLocaleString()} {currency}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#64748B] block">الهامش التقديري:</span>
                      <span className={`font-bold ${margin >= 45 ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {margin}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E2E8F0] mt-4 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-[#64748B] block">سعر البيع المعتمد:</span>
                    <span className="text-base font-extrabold text-[#582F8E]">
                      {arr.basePrice.toLocaleString()} {currency}
                    </span>
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs flex items-center gap-1 border-[#E2E8F0] text-[#1E293B]"
                    onClick={() => setSelectedArrangement(arr)}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    تفاصيل الوصفة
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab: Approvals Ledger */}
      {activeTab === 'approvals' && (
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <h3 className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
              <FileCheck className="w-4 h-4 text-[#582F8E]" />
              سجل اعتمادات التصاميم وقفل اللقطات (Design Approvals Ledger)
            </h3>
            <p className="text-[11px] text-[#64748B]">
              التصاميم المعتمدة يتم تجميد أسعارها وخاماتها ولا يمكن تعديلها بعد اعتماد العميل للحفاظ على مصداقية العقود.
            </p>
          </div>

          <div className="divide-y divide-[#E2E8F0]">
            {ledger.map((item) => (
              <div key={item.id} className="p-4 flex items-center justify-between hover:bg-[#F8FAFC] transition-all">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-[#1E293B]">
                      حجز #{item.bookingId}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      معتمد ومقفل (الإصدار {item.revisionNumber})
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B]">{item.clientComments}</p>
                  <span className="text-[10px] text-[#94A3B8]">
                    تاريخ الاعتماد: {item.approvedAt ? new Date(item.approvedAt).toLocaleString('ar-EG') : 'قيد التدقيق'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold px-2.5 py-1 rounded bg-[#F3EAFA] text-[#582F8E]">
                    كود اللقطة: {item.approvedSnapshotId || 'N/A'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Arrangement Modal */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="إضافة تصميم وتنسيق زهور جديد إلى الكتالوج"
        maxWidth="lg"
      >
        <form onSubmit={handleCreateArrangement} className="space-y-4 text-right" dir="rtl">
          <div>
            <label className="text-xs font-bold text-[#1E293B] block mb-1">اسم التصميم باللغة العربية *</label>
            <Input
              value={formNameAr}
              onChange={(e) => setFormNameAr(e.target.value)}
              placeholder="مثال: مسكة عروس هيدرانجيا وأوركيد ملكي"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">التصنيف</label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                className="w-full text-xs p-2.5 rounded-[12px] bg-[#F5F5F5] border border-[#E2E8F0] focus:bg-white focus:outline-hidden"
              >
                <option value="bridal_bouquet">مسكة عروس (Bridal Bouquet)</option>
                <option value="bridesmaid_bouquet">باقات وصيفات (Bridesmaid)</option>
                <option value="boutonniere">وردة عريس (Boutonniere)</option>
                <option value="centerpiece_tall">سنتربيس طاولات مرتفع</option>
                <option value="centerpiece_low">سنتربيس طاولات منخفض / رنر</option>
                <option value="stage_arrangement">كوشة وقوس المسرح</option>
                <option value="entrance_arch">قوس مدخل واستقبال</option>
                <option value="car_decoration">تزيين سيارة زفاف</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">الطراز (Style)</label>
              <select
                value={formStyle}
                onChange={(e) => setFormStyle(e.target.value)}
                className="w-full text-xs p-2.5 rounded-[12px] bg-[#F5F5F5] border border-[#E2E8F0] focus:bg-white focus:outline-hidden"
              >
                <option value="classic_royal">ملكي كلاسيكي (Classic Royal)</option>
                <option value="modern_minimal">مودرن عصري (Modern Minimal)</option>
                <option value="bohemian">بوهيمي ريفي (Bohemian Rustic)</option>
                <option value="romantic_pastel">رومانسي باستيل (Romantic)</option>
                <option value="glamorous_luxury">فاخر فخم (Glamorous)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">سعر البيع ({currency})</label>
              <Input
                type="number"
                value={formBasePrice}
                onChange={(e) => setFormBasePrice(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">المصنعية ({currency})</label>
              <Input
                type="number"
                value={formLaborFee}
                onChange={(e) => setFormLaborFee(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">وقت التنسيق (دقيقة)</label>
              <Input
                type="number"
                value={formDuration}
                onChange={(e) => setFormDuration(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-[#1E293B] block mb-1">الألوان (أكواد Hex مفصولة بفاصلة)</label>
            <Input
              value={formColors}
              onChange={(e) => setFormColors(e.target.value)}
              placeholder="#FFFFFF, #93C5FD, #64748B"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#1E293B] block mb-1">وصف التصميم وملاحظات الحفظ</label>
            <textarea
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              rows={3}
              className="w-full text-xs p-2.5 rounded-[10px] border border-[#E2E8F0] focus:border-[#582F8E] focus:outline-hidden"
              placeholder="اكتب مواصفات الزهور والشريط المفضل..."
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setCreateModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" className="bg-[#582F8E] text-white">
              حفظ التصميم
            </Button>
          </div>
        </form>
      </Modal>

      {/* Arrangement Details Modal */}
      {selectedArrangement && (
        <Modal
          isOpen={!!selectedArrangement}
          onClose={() => setSelectedArrangement(null)}
          title={selectedArrangement.nameAr}
          maxWidth="lg"
        >
          <div className="space-y-4 text-right" dir="rtl">
            <div className="p-3 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-[#64748B]">كود التصميم:</span>
                <span className="font-bold text-[#1E293B]">{selectedArrangement.sku}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">الطراز:</span>
                <span className="font-bold text-[#1E293B]">{selectedArrangement.style}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">وقت التجهيز المقدر:</span>
                <span className="font-bold text-[#1E293B]">{selectedArrangement.defaultDurationMinutes} دقيقة</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">سعر البيع:</span>
                <span className="font-bold text-[#582F8E]">{selectedArrangement.basePrice.toLocaleString()} {currency}</span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-[#1E293B] mb-1">وصف التصميم ومواصفاته</h4>
              <p className="text-xs text-[#64748B] leading-relaxed bg-white p-3 rounded-[10px] border border-[#E2E8F0]">
                {selectedArrangement.description}
              </p>
            </div>

            <div className="flex justify-end pt-2 border-t border-[#E2E8F0]">
              <Button onClick={() => setSelectedArrangement(null)}>إغلاق</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
