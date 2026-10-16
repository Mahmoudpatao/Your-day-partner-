import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { flowerStorage } from '../services/flowerStorage';
import { FlowerPackage, FlowerService } from '../types';
import { FlowerPackageModal } from '../components/FlowerPackageModal';
import { FlowerServiceModal } from '../components/FlowerServiceModal';
import {
  Sparkles,
  Plus,
  Crown,
  CheckCircle2,
  Clock,
  Shield,
  Edit,
  Trash2,
  Truck,
  Layers,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';

export const FlowerServicesPackagesView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission, currentUser } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';

  const [activeTab, setActiveTab] = useState<'packages' | 'services'>('packages');
  const [packageModalOpen, setPackageModalOpen] = useState(false);
  const [editingPackage, setEditingPackage] = useState<FlowerPackage | null>(null);

  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<FlowerService | null>(null);

  const packages = flowerStorage.getPackages(businessId, currentBranchId);
  const services = flowerStorage.getServices(businessId, currentBranchId);

  const handleDeletePackage = (id: string, name: string) => {
    if (!window.confirm(`هل أنت متأكد من حذف باقة الزفاف «${name}»؟`)) return;
    try {
      flowerStorage.deletePackage(id, currentUser?.id);
    } catch (err: any) {
      alert(err?.message || 'فشل حذف الباقة');
    }
  };

  const handleDeleteService = (id: string, name: string) => {
    if (!window.confirm(`هل أنت متأكد من حذف الخدمة «${name}»؟`)) return;
    try {
      flowerStorage.deleteService(id, currentUser?.id);
    } catch (err: any) {
      alert(err?.message || 'فشل حذف الخدمة');
    }
  };

  const tierColors: Record<string, { bg: string; text: string; label: string }> = {
    silver: { bg: 'bg-slate-100', text: 'text-slate-700', label: 'الباقة الفضية' },
    gold: { bg: 'bg-amber-100', text: 'text-amber-800', label: 'الباقة الذهبية' },
    royal_vip: { bg: 'bg-purple-100', text: 'text-[#582F8E]', label: 'الباقة الملكية VIP' },
    custom: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'باقة مخصصة' },
  };

  return (
    <div className="space-y-5 text-right" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800">
            باقات زهور الزفاف وخدمات التنسيق الميداني
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            تجميع خدمات كوشة القاعة، طاولات المعازيم ومسكة العروس في باقات متكاملة، وإدارة خدمات التركيب.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {activeTab === 'packages' && hasPermission('flower.manage_packages') && (
            <Button
              variant="primary"
              className="flex items-center gap-1.5"
              onClick={() => {
                setEditingPackage(null);
                setPackageModalOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              إنشاء باقة زفاف جديدة
            </Button>
          )}

          {activeTab === 'services' && hasPermission('flower.manage_services') && (
            <Button
              variant="primary"
              className="flex items-center gap-1.5"
              onClick={() => {
                setEditingService(null);
                setServiceModalOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              إضافة خدمة جديدة
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-4">
        <button
          onClick={() => setActiveTab('packages')}
          className={`pb-2.5 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'packages'
              ? 'border-b-2 border-[#582F8E] text-[#582F8E]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Crown className="w-4 h-4" />
          <span>باقات الزفاف المتكاملة ({packages.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('services')}
          className={`pb-2.5 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'services'
              ? 'border-b-2 border-[#582F8E] text-[#582F8E]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>خدمات التركيب واللوجستيات الميدانية ({services.length})</span>
        </button>
      </div>

      {/* Content: Packages */}
      {activeTab === 'packages' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {packages.length === 0 ? (
            <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-[16px] border border-slate-200/80">
              لا توجد باقات زهور مسجلة حالياً
            </div>
          ) : (
            packages.map((pkg) => {
              const tierInfo = tierColors[pkg.tier] || tierColors.gold;

              return (
                <div
                  key={pkg.id}
                  className="bg-white rounded-[16px] border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between space-y-4 hover:border-purple-200 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${tierInfo.bg} ${tierInfo.text}`}>
                        {tierInfo.label}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        تحضير: {pkg.estimatedPreparationHours} ساعات
                      </span>
                    </div>

                    <h3 className="font-extrabold text-slate-800 text-base">{pkg.name}</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">{pkg.description}</p>

                    {/* Items Summary Bullets */}
                    <div className="p-3 bg-slate-50 rounded-xl space-y-1.5">
                      <span className="text-[11px] font-bold text-slate-700 block">
                        محتويات الباقة المشمولة:
                      </span>
                      {pkg.itemsSummary.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-1.5 text-xs text-slate-600">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#582F8E] shrink-0" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 block">سعر الباقة</span>
                      <span className="text-lg font-black text-[#582F8E]">
                        {pkg.price.toLocaleString()} {currency || 'ج.م'}
                      </span>
                      <span className="text-[10px] text-amber-700 block font-medium">
                        عربون: {pkg.depositRequired.toLocaleString()} {currency || 'ج.م'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {hasPermission('flower.manage_packages') && (
                        <>
                          <button
                            onClick={() => {
                              setEditingPackage(pkg);
                              setPackageModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#582F8E] hover:bg-purple-50 transition-colors cursor-pointer"
                            title="تعديل الباقة"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeletePackage(pkg.id, pkg.name)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="حذف الباقة"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Content: Services */}
      {activeTab === 'services' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.length === 0 ? (
            <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-[16px] border border-slate-200/80">
              لا توجد خدمات ميدانية مسجلة حالياً
            </div>
          ) : (
            services.map((srv) => (
              <div
                key={srv.id}
                className="bg-white rounded-[16px] border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                      {srv.serviceType === 'venue_decoration'
                        ? 'تنسيق قاعة'
                        : srv.serviceType === 'car_floral_setup'
                        ? 'تزيين سيارة'
                        : srv.serviceType === 'onsite_installation'
                        ? 'تركيب كوشة'
                        : srv.serviceType === 'dismantling_pickup'
                        ? 'فك واسترجاع'
                        : srv.serviceType === 'delivery'
                        ? 'توصيل مبرد'
                        : 'استشارة وتصميم'}
                    </span>
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {srv.durationMinutes} دقيقة
                    </span>
                  </div>

                  <h3 className="font-bold text-slate-800 text-sm">{srv.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{srv.description}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-base font-black text-[#582F8E]">
                      {srv.price.toLocaleString()} {currency || 'ج.م'}
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      فترة تجهيز: {srv.bufferMinutesBefore + srv.bufferMinutesAfter} دقيقة
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {hasPermission('flower.manage_services') && (
                      <>
                        <button
                          onClick={() => {
                            setEditingService(srv);
                            setServiceModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#582F8E] hover:bg-purple-50 transition-colors cursor-pointer"
                          title="تعديل الخدمة"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteService(srv.id, srv.name)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="حذف الخدمة"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Modals */}
      {packageModalOpen && (
        <FlowerPackageModal
          isOpen={packageModalOpen}
          onClose={() => setPackageModalOpen(false)}
          onSuccess={() => setPackageModalOpen(false)}
          pkg={editingPackage}
        />
      )}

      {serviceModalOpen && (
        <FlowerServiceModal
          isOpen={serviceModalOpen}
          onClose={() => setServiceModalOpen(false)}
          onSuccess={() => setServiceModalOpen(false)}
          service={editingService}
        />
      )}
    </div>
  );
};
