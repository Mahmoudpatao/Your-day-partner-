import React, { useState, useMemo } from 'react';
import { Plus, Edit, Trash2, Shield, MapPin, Sparkles, DollarSign } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { makeupStorage } from '../services/makeupStorage';
import { MakeupAddon, MakeupTravelZone } from '../types';
import { MakeupAddonModal } from '../components/MakeupAddonModal';
import { Button } from '../../../components/common/Button';

export const MakeupAddonsView: React.FC = () => {
  const { currentBusiness, currentUser, hasPermission, currency } = useAuth();
  const businessId = currentBusiness?.id || 'biz_makeup_1';

  const [activeTab, setActiveTab] = useState<'addons' | 'travel'>('addons');
  const [addonModalOpen, setAddonModalOpen] = useState(false);
  const [selectedAddon, setSelectedAddon] = useState<MakeupAddon | null>(null);

  // Travel Zone Quick Form
  const [zoneName, setZoneName] = useState('');
  const [zoneFee, setZoneFee] = useState('1000');
  const [zoneMinAmount, setZoneMinAmount] = useState('5000');
  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);

  const addons = useMemo(() => makeupStorage.getAddons(businessId), [businessId]);
  const travelZones = useMemo(() => makeupStorage.getTravelZones(businessId), [businessId]);

  const handleEditAddon = (addon: MakeupAddon) => {
    setSelectedAddon(addon);
    setAddonModalOpen(true);
  };

  const handleDeleteAddon = (addonId: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذه الإضافة؟')) {
      try {
        makeupStorage.deleteAddon(addonId, currentUser?.id);
      } catch (err: any) {
        alert(err.message || 'حدث خطأ أثناء الحذف');
      }
    }
  };

  const handleSaveZone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneName.trim()) return;

    try {
      const zoneData: MakeupTravelZone = {
        id: editingZoneId || `zone_${Date.now()}`,
        providerId: currentBusiness?.providerId || 'prov_egypt_1',
        businessId,
        zoneName: zoneName.trim(),
        fee: Math.max(0, parseFloat(zoneFee) || 0),
        minimumBookingAmount: Math.max(0, parseFloat(zoneMinAmount) || 0),
        active: true,
      };

      makeupStorage.saveTravelZone(zoneData, currentUser?.id);
      setZoneName('');
      setZoneFee('1000');
      setZoneMinAmount('5000');
      setEditingZoneId(null);
    } catch (err: any) {
      alert(err.message || 'حدث خطأ أثناء حفظ منطقة الانتقال');
    }
  };

  const handleDeleteZone = (zoneId: string) => {
    if (window.confirm('هل أنت متأكد من حذف منطقة الانتقال؟')) {
      try {
        makeupStorage.deleteTravelZone(zoneId, currentUser?.id);
      } catch (err: any) {
        alert(err.message || 'حدث خطأ أثناء الحذف');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#582F8E]" />
            <span>الإضافات ورسوم الانتقال الخارجي (Add-ons & Travel Zones)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            إدارة الخدمات التكميلية (رموش، إكستنشن، عناية بشرة) ومناطق الانتقال للخدمات المنزلية والفندقية.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'addons' && hasPermission('makeup.manage_services') && (
            <Button
              variant="primary"
              onClick={() => {
                setSelectedAddon(null);
                setAddonModalOpen(true);
              }}
              icon={<Plus className="w-4 h-4" />}
            >
              إضافة خدمة تكميلية
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 text-xs">
        <button
          onClick={() => setActiveTab('addons')}
          className={`pb-2.5 px-3 font-bold transition-all relative ${
            activeTab === 'addons'
              ? 'text-[#582F8E] border-b-2 border-[#582F8E]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          الخدمات التكميلية والإضافات ({addons.length})
        </button>
        <button
          onClick={() => setActiveTab('travel')}
          className={`pb-2.5 px-3 font-bold transition-all relative ${
            activeTab === 'travel'
              ? 'text-[#582F8E] border-b-2 border-[#582F8E]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          مناطق ورسوم الانتقال الخارجي ({travelZones.length})
        </button>
      </div>

      {/* Tab 1: Addons */}
      {activeTab === 'addons' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {addons.length === 0 ? (
            <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-dashed border-slate-200 text-slate-400 text-xs">
              لا توجد خدمات تكميلية مسجلة حالياً.
            </div>
          ) : (
            addons.map((addon) => (
              <div
                key={addon.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:border-purple-200 transition-all flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10px] font-bold text-[#582F8E] bg-purple-50 px-2 py-0.5 rounded-md">
                      {addon.category === 'lashes'
                        ? 'رموش طبيعية 3D'
                        : addon.category === 'skin'
                        ? 'عناية بالبشرة'
                        : addon.category === 'hair'
                        ? 'شعر وإكستنشن'
                        : addon.category === 'touchup'
                        ? 'مرافقة وتاتش أب'
                        : 'إضافة تجميل'}
                    </span>
                    <span className="text-xs font-black text-slate-900">
                      {addon.price.toLocaleString()} {currency}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900">{addon.name}</h3>
                  {addon.description && (
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      {addon.description}
                    </p>
                  )}

                  {addon.durationMinutes > 0 && (
                    <div className="text-[11px] text-slate-400 mt-2">
                      الوقت الإضافي المتطلب: {addon.durationMinutes} دقيقة
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-1">
                  {hasPermission('makeup.manage_services') && (
                    <button
                      onClick={() => handleEditAddon(addon)}
                      className="p-1.5 text-slate-500 hover:text-[#582F8E] hover:bg-purple-50 rounded-lg transition-all"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                  )}
                  {hasPermission('makeup.manage_services') && (
                    <button
                      onClick={() => handleDeleteAddon(addon.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Travel Zones */}
      {activeTab === 'travel' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Quick Create / Edit Zone Form */}
          {hasPermission('makeup.manage_pricing') && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#582F8E]" />
                <span>{editingZoneId ? 'تعديل منطقة انتقال' : 'إضافة منطقة انتقال جديدة'}</span>
              </h3>

              <form onSubmit={handleSaveZone} className="space-y-3">
                <input
                  type="text"
                  value={zoneName}
                  onChange={(e) => setZoneName(e.target.value)}
                  placeholder="اسم المنطقة (مثال: الساحل الشمالي)"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#582F8E]"
                  required
                />

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">رسوم الانتقال ({currency})</label>
                    <input
                      type="number"
                      min="0"
                      value={zoneFee}
                      onChange={(e) => setZoneFee(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#582F8E]"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">الحد الأدنى للباقة ({currency})</label>
                    <input
                      type="number"
                      min="0"
                      value={zoneMinAmount}
                      onChange={(e) => setZoneMinAmount(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#582F8E]"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button type="submit" variant="primary" size="sm" className="w-full">
                    {editingZoneId ? 'حفظ التعديل' : 'إضافة المنطقة'}
                  </Button>
                  {editingZoneId && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingZoneId(null);
                        setZoneName('');
                        setZoneFee('1000');
                      }}
                    >
                      إلغاء
                    </Button>
                  )}
                </div>
              </form>
            </div>
          )}

          {/* Zones List */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900">المناطق المعتمدة للخدمات الخارجية</h3>
            <div className="space-y-2">
              {travelZones.map((zone) => (
                <div
                  key={zone.id}
                  className="p-3.5 rounded-xl border border-slate-100 flex items-center justify-between hover:bg-slate-50 transition-all text-xs"
                >
                  <div className="space-y-0.5">
                    <span className="font-bold text-slate-900 block">{zone.zoneName}</span>
                    <span className="text-[11px] text-slate-400">
                      الحد الأدنى للباقة المطلوبة: {(zone.minimumBookingAmount || 0).toLocaleString()} {currency}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-black text-[#582F8E] text-sm">
                      +{zone.fee.toLocaleString()} {currency}
                    </span>

                    {hasPermission('makeup.manage_pricing') && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditingZoneId(zone.id);
                            setZoneName(zone.zoneName);
                            setZoneFee(String(zone.fee));
                            setZoneMinAmount(String(zone.minimumBookingAmount || 0));
                          }}
                          className="p-1.5 text-slate-500 hover:text-[#582F8E] rounded-lg"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteZone(zone.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Addon Modal */}
      <MakeupAddonModal
        isOpen={addonModalOpen}
        onClose={() => setAddonModalOpen(false)}
        addon={selectedAddon}
        onSuccess={() => setAddonModalOpen(false)}
      />
    </div>
  );
};
