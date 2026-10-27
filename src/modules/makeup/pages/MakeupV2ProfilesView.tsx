import React, { useState, useMemo } from 'react';
import { UserCheck, ShieldAlert, Heart, Sparkles, Plus, AlertCircle, Phone, Search } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { makeupV2Storage } from '../services/makeupV2Storage';
import { ClientBeautyProfile, ClientSkinType, SkinUndertone } from '../types/v2';
import { Button } from '../../../components/common/Button';

export const MakeupV2ProfilesView: React.FC = () => {
  const { currentBusiness, hasPermission, currentUser } = useAuth();
  const businessId = currentBusiness?.id || '';

  const profiles = useMemo(() => makeupV2Storage.getClientProfilesV2(businessId), [businessId]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProfile, setSelectedProfile] = useState<ClientBeautyProfile | null>(profiles[0] || null);

  const [sensitivityModalOpen, setSensitivityModalOpen] = useState(false);
  const [sensIngredient, setSensIngredient] = useState('');
  const [sensType, setSensType] = useState<'allergy' | 'irritation' | 'avoid_preferred'>('allergy');
  const [sensNotes, setSensNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const filteredProfiles = useMemo(() => {
    return profiles.filter((p) => {
      const matchName = p.customerName.toLowerCase().includes(searchQuery.toLowerCase());
      const matchPhone = p.customerPhone.includes(searchQuery);
      return matchName || matchPhone;
    });
  }, [profiles, searchQuery]);

  const handleAddSensitivity = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedProfile) return;

    if (!hasPermission('makeup.manage_profiles')) {
      setError('ليس لديك صلاحية تعديل ملفات العرائس (makeup.manage_profiles).');
      return;
    }

    if (!sensIngredient.trim()) {
      setError('يرجى تحديد المستحضر أو المكون الحساس.');
      return;
    }

    const updatedLedger = [
      ...selectedProfile.sensitivityLedger,
      {
        id: `sens_${Date.now()}`,
        ingredientOrProduct: sensIngredient.trim(),
        reactionType: sensType,
        notes: sensNotes.trim() || undefined,
      },
    ];

    try {
      makeupV2Storage.saveClientProfileV2(
        {
          ...selectedProfile,
          sensitivityLedger: updatedLedger,
        },
        currentUser?.id
      );

      setSelectedProfile({
        ...selectedProfile,
        sensitivityLedger: updatedLedger,
      });
      setSensitivityModalOpen(false);
      setSensIngredient('');
      setSensNotes('');
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء حفظ حساسية المستحضر');
    }
  };

  const skinTypeLabels: Record<ClientSkinType, string> = {
    normal: 'بشرة عادية (Normal)',
    dry: 'بشرة جافة (Dry)',
    oily: 'بشرة دهنية (Oily)',
    combination: 'بشرة مختلطة (Combination)',
    sensitive: 'بشرة حساسة (Sensitive)',
  };

  const undertoneLabels: Record<SkinUndertone, string> = {
    warm: 'دافئ ذهبي (Warm Undertone)',
    cool: 'بارد وردي (Cool Undertone)',
    neutral: 'محايد متوازن (Neutral)',
    olive: 'زيتوني طبيعي (Olive Undertone)',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-purple-50 text-[#582F8E] rounded-xl">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">ملفات العرائس والبشرة (Client Beauty Profiles)</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              توثيق نوع البشرة، الأندرتون، سجل التحسس من المستحضرات، والإطلالات المفضلة
            </p>
          </div>
        </div>

        <div className="relative max-w-xs w-full">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
          <input
            type="text"
            placeholder="بحث باسم العروس أو الهاتف..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pr-10 pl-4 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-[#582F8E] focus:outline-none"
          />
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profiles List */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-slate-700 px-1">سجل عميلات التجميل</h2>
          {filteredProfiles.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-400 text-sm">
              لا توجد ملفات متطابقة مع البحث.
            </div>
          ) : (
            filteredProfiles.map((p) => {
              const isSelected = selectedProfile?.id === p.id;
              const hasAllergies = p.sensitivityLedger.some((s) => s.reactionType === 'allergy');

              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedProfile(p)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-purple-50/50 border-[#582F8E] ring-1 ring-[#582F8E]'
                      : 'bg-white border-slate-200 hover:border-purple-200'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-bold text-slate-900">{p.customerName}</h3>
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-400" />
                        {p.customerPhone}
                      </p>
                    </div>

                    {hasAllergies && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700 flex items-center gap-1">
                        <ShieldAlert className="w-3 h-3" />
                        تنبيه حساسية
                      </span>
                    )}
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                    <span>{skinTypeLabels[p.skinType]}</span>
                    <span className="text-[#582F8E] font-medium">{undertoneLabels[p.skinUndertone]}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Selected Profile Detail */}
        <div className="lg:col-span-2">
          {!selectedProfile ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-400">
              اختر ملف عميلة لعرض التفاصيل
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">{selectedProfile.customerName}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">{selectedProfile.customerPhone}</p>
                </div>

                <Button
                  onClick={() => setSensitivityModalOpen(true)}
                  className="bg-purple-50 hover:bg-purple-100 text-[#582F8E] border border-purple-200 text-xs flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  تسجيل حساسية لمستحضر
                </Button>
              </div>

              {/* Skin Characteristics */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-xs text-slate-400 block mb-1">طبيعة ونوع البشرة</span>
                  <span className="text-sm font-bold text-slate-800">{skinTypeLabels[selectedProfile.skinType]}</span>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-xs text-slate-400 block mb-1">أندرتون وتدرج اللون (Undertone)</span>
                  <span className="text-sm font-bold text-[#582F8E]">{undertoneLabels[selectedProfile.skinUndertone]}</span>
                </div>
              </div>

              {/* Sensitivity & Allergy Ledger */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-600" />
                  سجل حساسية المستحضرات والأمان التشغيلي (Product Sensitivity Ledger)
                </h3>

                {selectedProfile.sensitivityLedger.length === 0 ? (
                  <p className="text-xs text-slate-500 bg-slate-50 p-4 rounded-xl border border-slate-100">
                    لا توجد حساسيات مسجلة لهذه العروس. كافة المستحضرات القياسية آمنة للاستخدام.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedProfile.sensitivityLedger.map((s) => (
                      <div
                        key={s.id}
                        className={`p-3.5 rounded-xl border text-xs flex items-start justify-between ${
                          s.reactionType === 'allergy'
                            ? 'bg-red-50/60 border-red-200 text-red-900'
                            : 'bg-amber-50/60 border-amber-200 text-amber-900'
                        }`}
                      >
                        <div>
                          <span className="font-bold block mb-0.5">{s.ingredientOrProduct}</span>
                          <span className="text-slate-600">{s.notes || 'يُمنع استخدام هذا المكون لتجنب التحسس'}</span>
                        </div>
                        <span className="font-bold px-2 py-0.5 rounded text-[10px] bg-white border shrink-0">
                          {s.reactionType === 'allergy' ? 'حساسية شديدة' : 'تهيج خفيف'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Preferences & Trial History */}
              <div className="space-y-3 pt-3 border-t border-slate-100 text-xs">
                <h3 className="text-sm font-bold text-slate-800">الستايل المفضل وملاحظات الجلسات</h3>
                <div className="p-4 bg-purple-50/40 rounded-xl border border-purple-100 space-y-2 text-slate-700">
                  <p>
                    <span className="font-semibold text-slate-900">الستايل المفضل: </span>
                    {selectedProfile.preferredStyle || 'مكياج سوفت جلام أوروبي هادئ'}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-900">ملاحظات عامة: </span>
                    {selectedProfile.generalBeautyNotes || 'لا توجد ملاحظات إضافية'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Sensitivity Modal */}
      {sensitivityModalOpen && selectedProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-800 mb-2">تسجيل حساسية لمستحضر</h3>
            <p className="text-xs text-slate-500 mb-4">
              إضافة مكون أو منتج محظور لحماية بشرة العروس ({selectedProfile.customerName})
            </p>

            {error && (
              <div className="p-3 mb-4 bg-red-50 text-red-700 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleAddSensitivity} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">المكون أو المستحضر المحظور</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: صمغ الرموش المحتوي على لاتكس، عطور نفاذة..."
                  value={sensIngredient}
                  onChange={(e) => setSensIngredient(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582F8E] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">درجة التأثير / التحسس</label>
                <select
                  value={sensType}
                  onChange={(e) => setSensType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582F8E] focus:outline-none bg-white"
                >
                  <option value="allergy">حساسية طبية مؤكدة (Allergy - يُحظر تماماً)</option>
                  <option value="irritation">تهيج واحمرار موضعي (Irritation)</option>
                  <option value="avoid_preferred">تفضيل شخصي بالتجنب (Avoid Preferred)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">البديل الموصى به وملاحظات الخبيرة</label>
                <textarea
                  rows={2}
                  placeholder="مثال: استخدام صمغ Duo Latex-Free الشفاف فقط"
                  value={sensNotes}
                  onChange={(e) => setSensNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#582F8E] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSensitivityModalOpen(false)}
                >
                  إلغاء
                </Button>
                <Button
                  type="submit"
                  className="bg-[#582F8E] hover:bg-[#4a267a] text-white"
                >
                  حفظ التحذير
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
