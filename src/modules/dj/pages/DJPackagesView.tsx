import React, { useState, useMemo } from 'react';
import { DJPackage, DJ_GENRE_LABELS } from '../types';
import { djStorage } from '../services/djStorage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { Button } from '../../../components/common/Button';
import { PackageModal } from '../components/PackageModal';
import { DJBookingModal } from '../components/DJBookingModal';
import {
  Sparkles,
  Plus,
  Clock,
  Mic,
  Speaker,
  CheckCircle,
  Lightbulb,
  Edit2,
  Trash2,
  Crown,
  Calendar,
} from 'lucide-react';

export const DJPackagesView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();

  const [refreshKey, setRefreshKey] = useState(0);
  const [editingPackage, setEditingPackage] = useState<DJPackage | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [preselectedPackageId, setPreselectedPackageId] = useState<string | undefined>();
  const [filterTab, setFilterTab] = useState<'all' | 'featured' | 'active'>('all');

  const reload = () => setRefreshKey((k) => k + 1);

  const packages = useMemo(() => {
    return djStorage.getPackages(currentBusiness?.id, currentBranchId);
  }, [currentBusiness?.id, currentBranchId, refreshKey]);

  const filteredPackages = useMemo(() => {
    return packages.filter((p) => {
      if (filterTab === 'featured' && !p.featured) return false;
      if (filterTab === 'active' && !p.active) return false;
      return true;
    });
  }, [packages, filterTab]);

  const handleDeletePackage = (pkg: DJPackage) => {
    if (!hasPermission('dj.delete') && !hasPermission('dj.manage_packages')) {
      alert('غير مصرح لك بحذف باقة دي جي.');
      return;
    }
    if (confirm(`هل أنت متأكد من حذف (${pkg.name}) نهائياً؟`)) {
      try {
        djStorage.deletePackage(pkg.id);
        reload();
      } catch (err: any) {
        alert(err.message || 'حدث خطأ أثناء الحذف');
      }
    }
  };

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-[#582F8E]" />
            <span>باقات وعروض حفلات الزفاف (DJ Packages)</span>
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            تصميم وتسعير باقات الحفلات، تجهيزات الصوت والإضاءة، وهوامش وقت التجهيز والفك
          </p>
        </div>

        {(hasPermission('dj.manage_packages') || hasPermission('dj.create')) && (
          <Button
            variant="primary"
            onClick={() => {
              setEditingPackage(null);
              setIsModalOpen(true);
            }}
            className="flex items-center gap-1.5 shadow-sm text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة باقة جديدة</span>
          </Button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
        <button
          onClick={() => setFilterTab('all')}
          className={`px-3 py-1.5 rounded-[8px] text-xs font-bold cursor-pointer transition-colors ${
            filterTab === 'all'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'text-[#64748B] hover:text-[#1E293B] hover:bg-slate-100'
          }`}
        >
          كافة الباقات ({packages.length})
        </button>
        <button
          onClick={() => setFilterTab('featured')}
          className={`px-3 py-1.5 rounded-[8px] text-xs font-bold cursor-pointer transition-colors ${
            filterTab === 'featured'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'text-[#64748B] hover:text-[#1E293B] hover:bg-slate-100'
          }`}
        >
          الباقات الملكية الأكثر طلباً (VIP)
        </button>
        <button
          onClick={() => setFilterTab('active')}
          className={`px-3 py-1.5 rounded-[8px] text-xs font-bold cursor-pointer transition-colors ${
            filterTab === 'active'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'text-[#64748B] hover:text-[#1E293B] hover:bg-slate-100'
          }`}
        >
          المتاحة للحجز الآن
        </button>
      </div>

      {/* Packages Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPackages.map((pkg) => (
          <div
            key={pkg.id}
            className={`bg-white rounded-[18px] border shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden ${
              pkg.featured ? 'border-purple-300 ring-1 ring-[#582F8E]/20' : 'border-[#E2E8F0]'
            }`}
          >
            <div className="p-5 space-y-4">
              {/* Card Header & Price */}
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {pkg.featured && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-black bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full border border-amber-300">
                        <Crown className="w-3 h-3 text-amber-600" /> باقة مميزة VIP
                      </span>
                    )}
                    {!pkg.active && (
                      <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                        غير نشطة
                      </span>
                    )}
                  </div>

                  <div className="text-end">
                    <span className="text-xl font-black text-[#582F8E] block">
                      {pkg.basePrice.toLocaleString()} {currency}
                    </span>
                    <span className="text-[10px] text-[#64748B]">شامل مدة {pkg.durationHours} ساعات</span>
                  </div>
                </div>

                <h3 className="font-extrabold text-base text-[#1E293B]">{pkg.name}</h3>
                {pkg.nameEn && <p className="text-[11px] text-[#64748B]">{pkg.nameEn}</p>}
                <p className="text-xs text-[#475569] leading-relaxed pt-1">{pkg.description}</p>
              </div>

              {/* Timing & Buffer Details */}
              <div className="p-2.5 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] grid grid-cols-3 gap-2 text-center text-xs">
                <div>
                  <span className="text-[10px] text-[#64748B] block">مدة العرض</span>
                  <span className="font-bold text-[#1E293B] flex items-center justify-center gap-1">
                    <Clock className="w-3 h-3 text-[#582F8E]" />
                    {pkg.durationHours} ساعات
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[#64748B] block">تركيب مسبق</span>
                  <span className="font-bold text-[#1E293B]">{pkg.setupMinutes} دقيقة</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#64748B] block">فك وتحميل</span>
                  <span className="font-bold text-[#1E293B]">{pkg.teardownMinutes} دقيقة</span>
                </div>
              </div>

              {/* MC & Equipment Summaries */}
              <div className="space-y-1.5 text-xs text-[#475569]">
                <div className="flex items-center gap-2">
                  <Mic className="w-4 h-4 text-[#582F8E] shrink-0" />
                  <span>
                    <strong className="text-[#1E293B]">مقدم الحفل (MC):</strong>{' '}
                    {pkg.mcIncluded ? (
                      <span className="text-emerald-700 font-bold">
                        مشمول مجاناً {pkg.defaultMcName ? `(${pkg.defaultMcName})` : ''}
                      </span>
                    ) : (
                      <span className="text-[#64748B]">إضافة اختيارية عند التعاقد</span>
                    )}
                  </span>
                </div>

                {pkg.soundEquipmentSummary && (
                  <div className="flex items-start gap-2">
                    <Speaker className="w-4 h-4 text-[#582F8E] shrink-0 mt-0.5" />
                    <span className="truncate">
                      <strong className="text-[#1E293B]">عتاد الصوت:</strong> {pkg.soundEquipmentSummary}
                    </span>
                  </div>
                )}

                {pkg.lightingEquipmentSummary && (
                  <div className="flex items-start gap-2">
                    <Lightbulb className="w-4 h-4 text-[#582F8E] shrink-0 mt-0.5" />
                    <span className="truncate">
                      <strong className="text-[#1E293B]">الإضاءة:</strong> {pkg.lightingEquipmentSummary}
                    </span>
                  </div>
                )}
              </div>

              {/* Included Services List */}
              <div className="space-y-1.5 pt-2 border-t border-[#E2E8F0]">
                <span className="text-[11px] font-bold text-[#1E293B] block">الخدمات المشمولة في الباقة:</span>
                <ul className="space-y-1">
                  {pkg.includedServices.map((srv, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-[#475569]">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{srv}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Supported Genres */}
              <div className="pt-2 border-t border-[#E2E8F0]">
                <div className="flex flex-wrap gap-1">
                  {pkg.genres.map((g) => (
                    <span
                      key={g}
                      className="px-2 py-0.5 bg-purple-50 text-[#582F8E] font-bold rounded text-[10px] border border-purple-200"
                    >
                      {DJ_GENRE_LABELS[g] || g}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="p-3.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between">
              {(hasPermission('dj.manage_bookings') || hasPermission('manage_bookings')) ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setPreselectedPackageId(pkg.id);
                    setIsBookingModalOpen(true);
                  }}
                  className="text-xs font-bold flex items-center gap-1.5"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>حجز هذه الباقة</span>
                </Button>
              ) : <div />}

              <div className="flex items-center gap-1">
                {(hasPermission('dj.manage_packages') || hasPermission('dj.edit')) && (
                  <button
                    onClick={() => {
                      setEditingPackage(pkg);
                      setIsModalOpen(true);
                    }}
                    className="p-1.5 text-[#64748B] hover:text-[#582F8E] hover:bg-white rounded-lg transition-colors cursor-pointer"
                    title="تعديل الباقة"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                )}

                {hasPermission('dj.delete') && (
                  <button
                    onClick={() => handleDeletePackage(pkg)}
                    className="p-1.5 text-[#64748B] hover:text-rose-600 hover:bg-white rounded-lg transition-colors cursor-pointer"
                    title="حذف الباقة"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modals */}
      {isModalOpen && (
        <PackageModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          packageToEdit={editingPackage}
          onSaved={reload}
        />
      )}

      {isBookingModalOpen && (
        <DJBookingModal
          isOpen={isBookingModalOpen}
          onClose={() => setIsBookingModalOpen(false)}
          onSaved={reload}
        />
      )}
    </div>
  );
};
