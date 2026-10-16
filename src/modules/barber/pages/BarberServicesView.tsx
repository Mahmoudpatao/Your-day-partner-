import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { barberStorage } from '../services/barberStorage';
import { BarberService, BarberServiceCategory } from '../types';
import { BarberServiceModal } from '../components/BarberServiceModal';
import { Button } from '../../../components/common/Button';
import {
  Sparkles,
  Scissors,
  Plus,
  Clock,
  DollarSign,
  Check,
  Edit2,
  Trash2,
  MapPin,
  Search,
} from 'lucide-react';

export const BarberServicesView: React.FC = () => {
  const { currentBusiness, currency, hasPermission, currentUser } = useAuth();
  const businessId = currentBusiness?.id || 'biz_barber_1';

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [serviceToEdit, setServiceToEdit] = useState<BarberService | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const services = barberStorage.getServices(businessId);

  const filteredServices = services.filter((s) => {
    if (selectedCategory !== 'all' && s.category !== selectedCategory) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
  });

  const handleDelete = (service: BarberService) => {
    if (!window.confirm(`هل أنت متأكد من حذف الخدمة (${service.name})؟`)) {
      return;
    }
    try {
      barberStorage.deleteService(service.id, currentUser?.id);
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      alert(err.message || 'فشل حذف الخدمة.');
    }
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-[#582F8E]" />
            باقات وخدمات صالون الحلاقة والعريس
          </h2>
          <p className="text-xs text-slate-500">
            كتالوج باقات الزفاف الملكية VIP، جلسات حلاقة وتهذيب اللحية، تنظيف البشرة، والأسعار المعتمدة.
          </p>
        </div>

        {hasPermission('barber.manage_services') && (
          <Button
            variant="primary"
            className="flex items-center gap-2 text-xs font-bold"
            onClick={() => {
              setServiceToEdit(null);
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            إضافة خدمة أو باقة جديدة
          </Button>
        )}
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-[16px] border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث في الخدمات والباقات..."
            className="w-full pl-3 pr-9 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          {[
            { id: 'all', label: 'كافة الخدمات' },
            { id: 'groom_package', label: 'باقات العريس VIP' },
            { id: 'combo', label: 'كومبو شعر ولحية' },
            { id: 'haircut', label: 'قص وتصفيف الشعر' },
            { id: 'beard', label: 'حلاقة وتهذيب اللحية' },
            { id: 'skin_care', label: 'عناية وتنظيف البشرة' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-[#582F8E] text-white'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Services Grid */}
      {filteredServices.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-[16px] border border-slate-200 text-slate-400 space-y-2">
          <Scissors className="w-10 h-10 mx-auto text-slate-300" />
          <p className="text-sm font-semibold">لا توجد خدمات مطابقة للتصنيف المختار.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredServices.map((service) => (
            <div
              key={service.id}
              className={`bg-white rounded-[16px] border shadow-sm p-5 space-y-4 flex flex-col justify-between transition-all ${
                service.isGroomPackage
                  ? 'border-purple-200 ring-1 ring-purple-100 hover:shadow-md'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="space-y-3">
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    {service.isGroomPackage && (
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-purple-100 text-[#582F8E] inline-flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        باقة عريس رسمية VIP
                      </span>
                    )}
                    <h4 className="font-bold text-slate-800 text-sm leading-snug">
                      {service.name}
                    </h4>
                  </div>

                  <div className="text-left">
                    <span className="text-base font-extrabold text-[#582F8E] block">
                      {service.price} {currency}
                    </span>
                    {service.depositRequired > 0 && (
                      <span className="text-[10px] text-slate-400 block">
                        عربون: {service.depositRequired} {currency}
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {service.description}
                </p>

                {/* Timing & Buffer Badges */}
                <div className="flex items-center gap-3 text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <div className="flex items-center gap-1 font-semibold text-slate-700">
                    <Clock className="w-3.5 h-3.5 text-[#582F8E]" />
                    <span>المدة: {service.durationMinutes} دقيقة</span>
                  </div>
                  <span>·</span>
                  <div className="text-slate-500">
                    عوازل تعقيم: {service.bufferMinutesBefore + service.bufferMinutesAfter} دقيقة
                  </div>
                </div>

                {/* Included Services Checklist */}
                {service.includedServices && service.includedServices.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[11px] font-bold text-slate-700 block">
                      تشمل الباقة:
                    </span>
                    <ul className="space-y-1 text-xs text-slate-600">
                      {service.includedServices.map((inc, idx) => (
                        <li key={idx} className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                          <span>{inc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Actions Footer */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-[11px] text-slate-400">
                  {service.locationType === 'shop'
                    ? 'صالون الحلاقة'
                    : service.locationType === 'home_visit'
                    ? 'زيارة فندق / منزل'
                    : 'صالون وخارجي'}
                </span>

                <div className="flex items-center gap-1">
                  {hasPermission('barber.manage_services') && (
                    <>
                      <button
                        onClick={() => {
                          setServiceToEdit(service);
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#582F8E] hover:bg-purple-50"
                        title="تعديل"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleDelete(service)}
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
      )}

      {/* Modal */}
      <BarberServiceModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        service={serviceToEdit}
        onSuccess={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
};
