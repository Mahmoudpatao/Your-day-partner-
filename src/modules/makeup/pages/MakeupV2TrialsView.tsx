import React, { useState, useMemo } from 'react';
import { Camera, Sparkles, CheckCircle2, Clock, FileCheck, AlertCircle, Eye, UserCheck, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { makeupV2Storage } from '../services/makeupV2Storage';
import { TrialLookCard, ApprovedLookSnapshot, FaceChartDetails } from '../types/v2';
import { Button } from '../../../components/common/Button';

export const MakeupV2TrialsView: React.FC = () => {
  const { currentBusiness, hasPermission, currentUser } = useAuth();
  const businessId = currentBusiness?.id || '';

  const trials = useMemo(() => makeupV2Storage.getTrialCardsV2(businessId), [businessId]);
  const [selectedTrial, setSelectedTrial] = useState<TrialLookCard | null>(trials[0] || null);

  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [approvalMethod, setApprovalMethod] = useState<'client_digital_ack' | 'signed_face_chart'>('client_digital_ack');
  const [daylightOk, setDaylightOk] = useState(true);
  const [warmIndoorOk, setWarmIndoorOk] = useState(true);
  const [flashOk, setFlashOk] = useState(true);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleApproveLook = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedTrial) return;

    if (!hasPermission('makeup.manage_trials')) {
      setError('ليس لديك صلاحية اعتماد بروفة العروس (makeup.manage_trials).');
      return;
    }

    try {
      const defaultFaceChart: FaceChartDetails = selectedTrial.faceChart || {
        skinToneClassification: 'Warm Olive (Medium 2W)',
        foundationFormula: 'Dior Forever Skin Glow 2W + Charlotte Tilbury Filter 3',
        contourTechnique: 'كونتور كريمي ناعم مع تحديد عظام الوجنتين والأنف',
        eyeLookStyle: 'سوفت جلام بألوان الشامبين والترابي مع آيلاينر ناعم',
        lashStyle: 'رموش حريرية فردية متدرجة 10-12 ملم',
        lipCombination: {
          liner: 'Pillow Talk Medium',
          lipstick: 'Velvet Teddy Matte',
          gloss: 'Fenty Sweet Mouth',
        },
        blushShade: 'NARS Orgasm Peachy Satin',
        settingTechnique: 'رذاذ تثبيت ماك فيكس بلس مع بودرة شفافة T-Zone',
      };

      const snap = makeupV2Storage.approveLookSnapshot({
        trialId: selectedTrial.id,
        customerId: selectedTrial.customerId,
        approvalAckMethod: approvalMethod,
        faceChart: defaultFaceChart,
        lightingTest: {
          daylightApproved: daylightOk,
          warmIndoorApproved: warmIndoorOk,
          flashPhotographyApproved: flashOk,
          notes: notes.trim() || 'تمت معاينة الإضاءة بنجاح مع الفلاش',
        },
        productsUsed: [
          { productName: 'Dior Forever Glow', shadeOrBatch: '2W' },
          { productName: 'Duo Lash Glue Latex-Free', shadeOrBatch: 'Clear' },
          { productName: 'Huda Beauty Easy Bake', shadeOrBatch: 'Pound Cake' },
        ],
        weddingExecutionChecklist: [
          { item: 'التأكد من إحضار الرموش الحريرية المعتمدة', completed: true },
          { item: 'فحص صمغ الرموش الخالي من اللاتكس', completed: true },
          { item: 'تحضير درجات أحمر الشفاه المعتمدة', completed: true },
        ],
        actingUserId: currentUser?.id,
      });

      setSelectedTrial({
        ...selectedTrial,
        status: 'client_approved',
        approvedSnapshot: snap,
      });
      setApprovalModalOpen(false);
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء اعتماد اللوك');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-purple-50 text-[#582F8E] rounded-xl">
            <Camera className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">بروفات وإطلالات العروس المعتمدة (Approved Look & Face Charts)</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              توثيق الفيس شارت الرقمي، خلطات كريم الأساس المعتمدة واختبارات الإضاءة قبل يوم الزفاف
            </p>
          </div>
        </div>

        {selectedTrial && selectedTrial.status !== 'client_approved' && (
          <Button
            onClick={() => setApprovalModalOpen(true)}
            className="bg-[#582F8E] hover:bg-[#4a267a] text-white flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            اعتماد اللوك رسمياً (Client Approval)
          </Button>
        )}
      </div>

      {/* Main Grid: Trial Cards on Right, Selected Look Details on Left */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Trials List */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-slate-700 px-1">جلسات البروفة المسجلة</h2>
          {trials.length === 0 ? (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center text-slate-400 text-sm">
              لا توجد جلسات بروفة مسجلة حالياً.
            </div>
          ) : (
            trials.map((t) => {
              const isSelected = selectedTrial?.id === t.id;
              return (
                <div
                  key={t.id}
                  onClick={() => setSelectedTrial(t)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-purple-50/50 border-[#582F8E] ring-1 ring-[#582F8E]'
                      : 'bg-white border-slate-200 hover:border-purple-200'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-bold text-slate-900">{t.customerName}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">الخبيرة: {t.artistName}</p>
                    </div>
                    {t.status === 'client_approved' ? (
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                        معتمد رسمي
                      </span>
                    ) : (
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                        مجدولة
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-500 mt-3 pt-3 border-t border-slate-100">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {t.scheduledDate} ({t.startTime} - {t.endTime})
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Face Chart & Approved Look Viewer */}
        <div className="lg:col-span-2">
          {!selectedTrial ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-400">
              اختر جلسة بروفة من القائمة لعرض تفاصيل الفيس شارت المعتمد
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-bold text-purple-700 uppercase tracking-wider">بطاقة اللوك المعتمد الرقمية</span>
                  <h2 className="text-lg font-bold text-slate-800 mt-0.5">{selectedTrial.customerName}</h2>
                </div>

                <div className="text-left text-xs text-slate-500">
                  <span>تاريخ البروفة: </span>
                  <span className="font-semibold text-slate-700">{selectedTrial.scheduledDate}</span>
                </div>
              </div>

              {/* Status Banner */}
              {selectedTrial.status === 'client_approved' ? (
                <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-bold text-emerald-800">اللوك معتمد رسمياً ومحفوظ في ليدجر التنفيذ المقفل (Immutable Snapshot)</p>
                    <p className="text-emerald-700 mt-0.5">
                      رمز اللوك: <span className="font-mono font-bold">{selectedTrial.approvedSnapshot?.snapshotId}</span> | تم الاعتماد بواسطة العروس عبر التحقق الرقمي
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-bold text-amber-800">البروفة قيد المراجعة بانتظار اعتماد العروس النهائي</p>
                    <p className="text-amber-700 mt-0.5">
                      يجب إجراء تجارب الإضاءة (نهاري، داخلي، وفلاش) قبل تثبيت اللوك النهائي ليوم الزفاف
                    </p>
                  </div>
                </div>
              )}

              {/* Face Chart Details */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#582F8E]" />
                  مواصفات الفيس شارت والمستحضرات (Digital Face Chart)
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="font-semibold text-slate-500 block mb-1">تصنيف لون ونوع البشرة</span>
                    <p className="font-bold text-slate-800">{selectedTrial.faceChart?.skinToneClassification || 'Warm Honey (MAC NC25)'}</p>
                  </div>

                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="font-semibold text-slate-500 block mb-1">تركيبة الفاونديشن المعتمدة</span>
                    <p className="font-bold text-slate-800">{selectedTrial.faceChart?.foundationFormula || 'Dior Forever Skin Glow 2W'}</p>
                  </div>

                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="font-semibold text-slate-500 block mb-1">ستايل مكياج العيون والآيلاينر</span>
                    <p className="font-bold text-slate-800">{selectedTrial.faceChart?.eyeLookStyle || 'سوفت جلام شامبين مع رسمة آيلاينر ناعمة'}</p>
                  </div>

                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="font-semibold text-slate-500 block mb-1">نوع وكثافة الرموش</span>
                    <p className="font-bold text-slate-800">{selectedTrial.faceChart?.lashStyle || 'حريرية فردية متدرجة 10-12 ملم'}</p>
                  </div>

                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 sm:col-span-2">
                    <span className="font-semibold text-slate-500 block mb-1">مزيج أحمر الشفاه المعتمد (Lip Combo)</span>
                    <p className="font-bold text-slate-800">
                      محدد: {selectedTrial.faceChart?.lipCombination?.liner || 'Pillow Talk Medium'} + روج: {selectedTrial.faceChart?.lipCombination?.lipstick || 'Velvet Teddy'} + ملمع: {selectedTrial.faceChart?.lipCombination?.gloss || 'Sweet Mouth'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Lighting Test Results */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <h3 className="text-sm font-bold text-slate-800">اختبارات إضاءة الكاميرا الاحترافية (Camera & Lighting Test)</h3>
                <div className="grid grid-cols-3 gap-3 text-center text-xs">
                  <div className="p-3 rounded-xl border border-slate-100 bg-slate-50">
                    <span className="block text-slate-500 mb-1">إضاءة ضوء النهار</span>
                    <span className="font-bold text-emerald-600 flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> معتمد
                    </span>
                  </div>
                  <div className="p-3 rounded-xl border border-slate-100 bg-slate-50">
                    <span className="block text-slate-500 mb-1">إضاءة القاعة الدافئة</span>
                    <span className="font-bold text-emerald-600 flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> معتمد
                    </span>
                  </div>
                  <div className="p-3 rounded-xl border border-slate-100 bg-slate-50">
                    <span className="block text-slate-500 mb-1">فلاش التصوير الاحترافي</span>
                    <span className="font-bold text-emerald-600 flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> لا يوجد Flashback
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Approval Modal */}
      {approvalModalOpen && selectedTrial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-800 mb-2">اعتماد اللوك النهائي للعروس</h3>
            <p className="text-xs text-slate-500 mb-4">
              اعتماد الفيس شارت يجعل هذا اللوك وثيقة تنفيذية غير قابلة للتغيير العشوائي يوم الزفاف.
            </p>

            {error && (
              <div className="p-3 mb-4 bg-red-50 text-red-700 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleApproveLook} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">طريقة اعتماد وتوقيع العروس</label>
                <select
                  value={approvalMethod}
                  onChange={(e) => setApprovalMethod(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582F8E] focus:outline-none bg-white"
                >
                  <option value="client_digital_ack">إقرار العروس الرقمي المعتمد (Digital Acknowledgment)</option>
                  <option value="signed_face_chart">توقيع يدوي على بطاقة الفيس شارت (Signed Face Chart)</option>
                </select>
              </div>

              <div className="space-y-2 p-3 bg-purple-50/50 rounded-xl border border-purple-100 text-xs">
                <span className="font-bold text-[#582F8E] block mb-1">مطابقة تجارب الإضاءة:</span>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={daylightOk}
                    onChange={(e) => setDaylightOk(e.target.checked)}
                    className="rounded text-[#582F8E]"
                  />
                  <span>اجتياز اختبار ضوء النهار الطبيعي (No color shift)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={warmIndoorOk}
                    onChange={(e) => setWarmIndoorOk(e.target.checked)}
                    className="rounded text-[#582F8E]"
                  />
                  <span>اجتياز إضاءة الفندق والقاعة الداخلية الدافئة</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={flashOk}
                    onChange={(e) => setFlashOk(e.target.checked)}
                    className="rounded text-[#582F8E]"
                  />
                  <span>اجتياز اختبار فلاش الكاميرا بدون أي بياض عاكس (No White Flashback)</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">ملاحظات العروس والخبيرة لصباح الزفاف</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="ملاحظات هامة حول الحساسية، اللف الملكي للطرحة، صمغ الرموش المعتمد..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582F8E] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setApprovalModalOpen(false)}
                >
                  إلغاء
                </Button>
                <Button
                  type="submit"
                  className="bg-[#582F8E] hover:bg-[#4a267a] text-white"
                >
                  تأكيد الاعتماد وحفظ اللوك
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
