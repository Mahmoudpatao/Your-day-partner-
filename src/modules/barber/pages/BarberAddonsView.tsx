import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { barberStorage } from '../services/barberStorage';
import { BarberAddon, BarberTravelZone } from '../types';
import { BarberAddonModal } from '../components/BarberAddonModal';
import { Button } from '../../../components/common/Button';
import {
  Shield,
  Plus,
  Edit2,
  Trash2,
  Clock,
  DollarSign,
  MapPin,
  Sparkles,
} from 'lucide-react';

export const BarberAddonsView: React.FC = () => {
  const { currentBusiness, currency, hasPermission, currentUser } = useAuth();
  const businessId = currentBusiness?.id || 'biz_barber_1';

  const [modalOpen, setModalOpen] = useState(false);
  const [addonToEdit, setAddonToEdit] = useState<BarberAddon | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const addons = barberStorage.getAddons(businessId);
  const travelZones = barberStorage.getTravelZones(businessId);

  const handleDeleteAddon = (addon: BarberAddon) => {
    if (!window.confirm(`هل أنت متأكد من حذف الإضافة (${addon.name})؟`)) {
      return;
    }
    try {
      barberStorage.deleteAddon(addon.id, currentUser?.id);
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      alert(err.message || 'فشل حذف الإضافة.');
    }
  };

  return (
    <div className="space-y-8 text-right" dir="rtl">
      {/* Addons Section */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
              <Shield className="w-6 h-6 text-[#582F8E]" />
              الإضافات وماسكات العناية بالعريس (Add-ons)
            </h2>
            <p className="text-xs text-slate-500">
              خدمات تكميلية تشمل ماسكات الذهب، بروتين الشعر، تنظيف الأنف والأذن، ومساج الرأس.
            </p>
          </div>

          {hasPermission('barber.manage_services') && (
            <Button
              variant="primary"
              className="flex items-center gap-2 text-xs font-bold"
              onClick={() => {
                setAddonToEdit(null);
                setModalOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              إضافة خدمة أو ماسك تكميلي
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {addons.map((addon) => (
            <div
              key={addon.id}
              className="bg-white rounded-[16px] border border-slate-200 p-4 shadow-sm flex flex-col justify-between hover:border-purple-200 transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between">
                  <h4 className="font-bold text-slate-800 text-sm">{addon.name}</h4>
                  <span className="text-sm font-extrabold text-[#582F8E]">
                    {addon.price} {currency}
                  </span>
                </div>

                {addon.description && (
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {addon.description}
                  </p>
                )}

                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Clock className="w-3.5 h-3.5" />
                  <span>المدة التقديرية: {addon.durationMinutes} دقيقة</span>
                </div>
              </div>

              <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
                  {addon.category === 'facial'
                    ? 'بشرة وماسكات'
                    : addon.category === 'hair_treatment'
                    ? 'علاج وفرد شعر'
                    : addon.category === 'massage'
                    ? 'مساج استرخائي'
                    : 'عناية خاصة'}
                </span>

                <div className="flex items-center gap-1">
                  {hasPermission('barber.manage_services') && (
                    <>
                      <button
                        onClick={() => {
                          setAddonToEdit(addon);
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#582F8E] hover:bg-purple-50"
                        title="تعديل"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleDeleteAddon(addon)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        title="حذف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Travel Zones Section */}
      <div className="space-y-4 pt-4 border-t border-slate-200">
        <div>
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#582F8E]" />
            مناطق الزيارات الخارجية ورسوم الانتقال (Travel Zones)
          </h3>
          <p className="text-xs text-slate-500">
            تسعير رسوم انتقال فريق الحلاقة لفنادق ومنازل العرسان حسب المنطقة والمسافة.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {travelZones.map((zone) => (
            <div
              key={zone.id}
              className="bg-white rounded-[16px] border border-slate-200 p-4 shadow-sm space-y-2"
            >
              <div className="flex items-center justify-between">
                <h5 className="font-bold text-slate-800 text-xs">{zone.zoneName}</h5>
                <span className="text-sm font-extrabold text-[#582F8E]">
                  +{zone.fee} {currency}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                الوقت التقديري للمشوار: {zone.estimatedTravelMinutes} دقيقة
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Modal */}
      <BarberAddonModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        addon={addonToEdit}
        onSuccess={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
};
