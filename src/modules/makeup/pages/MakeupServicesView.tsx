import React, { useState, useMemo } from 'react';
import { Plus, Search, Filter, Edit, Trash2, Sparkles, Clock, Check, ShieldCheck, DollarSign } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { makeupStorage } from '../services/makeupStorage';
import { MakeupService, MakeupServiceCategory } from '../types';
import { MakeupServiceModal } from '../components/MakeupServiceModal';
import { Button } from '../../../components/common/Button';

export const MakeupServicesView: React.FC = () => {
  const { currentBusiness, currentBranchId, currentUser, hasPermission, currency } = useAuth();
  const businessId = currentBusiness?.id || 'biz_makeup_1';
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<MakeupService | null>(null);

  const services = useMemo(() => {
    return makeupStorage.getServices(businessId, branchId);
  }, [businessId, branchId]);

  const filteredServices = useMemo(() => {
    return services.filter((s) => {
      const matchSearch =
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCat = categoryFilter === 'all' || s.category === categoryFilter;
      return matchSearch && matchCat;
    });
  }, [services, searchQuery, categoryFilter]);

  const handleEdit = (service: MakeupService) => {
    setSelectedService(service);
    setModalOpen(true);
  };

  const handleDelete = (serviceId: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذه الباقة؟')) {
      try {
        makeupStorage.deleteService(serviceId, currentUser?.id);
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
            <span>باقات وخدمات التجميل الملكية (Bridal & Beauty Packages)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            إدارة باقات الزفاف، ميكب الخطوبة والسواريه، الفترات العازلة للتعقيم (Buffers)، والعربونات المقررة.
          </p>
        </div>

        {hasPermission('makeup.manage_services') && (
          <Button
            variant="primary"
            onClick={() => {
              setSelectedService(null);
              setModalOpen(true);
            }}
            icon={<Plus className="w-4 h-4" />}
          >
            إنشاء باقة جديدة
          </Button>
        )}
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث في باقات التجميل..."
            className="w-full pl-3 pr-9 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#582F8E] focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full md:w-auto px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#582F8E]"
          >
            <option value="all">كافة الفئات</option>
            <option value="bridal">عرايس وزفاف (Bridal)</option>
            <option value="engagement">خطوبة وكتب كتاب</option>
            <option value="companion">مرافقات وسواريه</option>
            <option value="photoshoot">جلسات تصوير فوتوسيشن</option>
          </select>
        </div>
      </div>

      {/* Services Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredServices.length === 0 ? (
          <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-dashed border-slate-200 text-slate-400 text-xs">
            لا توجد باقات تجميل مطابقة لمعايير البحث.
          </div>
        ) : (
          filteredServices.map((service) => (
            <div
              key={service.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-purple-200 transition-all flex flex-col justify-between space-y-4"
            >
              <div>
                {/* Category & Status */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-bold text-[#582F8E] bg-purple-50 px-2.5 py-0.5 rounded-full">
                    {service.category === 'bridal'
                      ? 'باقة عرايس ملكية'
                      : service.category === 'engagement'
                      ? 'باقة خطوبة وكتب كتاب'
                      : service.category === 'companion'
                      ? 'باقة سواريه ومرافقات'
                      : 'جلسة تصوير فوتوسيشن'}
                  </span>

                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      service.active
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {service.active ? 'نشطة' : 'متوقفة'}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-900 leading-snug">{service.name}</h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                  {service.description}
                </p>

                {/* Duration & Buffer Engine */}
                <div className="mt-3 p-2.5 bg-slate-50 rounded-xl space-y-1.5 text-[11px] text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 font-medium">
                      <Clock className="w-3.5 h-3.5 text-purple-600" />
                      مدة الجلسة الفعلية:
                    </span>
                    <span className="font-bold text-slate-800">
                      {Math.floor(service.durationMinutes / 60)} س {service.durationMinutes % 60 > 0 ? `${service.durationMinutes % 60} د` : ''}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-purple-700">
                    <span>فترات التعقيم العازلة:</span>
                    <span className="font-semibold">
                      +{service.bufferMinutesBefore} د قبل / +{service.bufferMinutesAfter} د بعد
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-500">مكان التقديم:</span>
                    <span className="font-medium text-slate-700">
                      {service.locationType === 'both' ? 'الصالون أو خارجي' : service.locationType === 'studio' ? 'الصالون فقط' : 'خارجي فقط'}
                    </span>
                  </div>
                </div>

                {/* Included Features */}
                {service.includedServices && service.includedServices.length > 0 && (
                  <div className="mt-3 space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">تشمل الباقة:</span>
                    <ul className="space-y-1 text-xs text-slate-600">
                      {service.includedServices.slice(0, 4).map((inc, i) => (
                        <li key={i} className="flex items-center gap-1.5 text-[11px]">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">{inc}</span>
                        </li>
                      ))}
                      {service.includedServices.length > 4 && (
                        <li className="text-[10px] text-purple-700 font-semibold pr-4">
                          +{service.includedServices.length - 4} خدمات إضافية أخرى
                        </li>
                      )}
                    </ul>
                  </div>
                )}
              </div>

              {/* Price & Actions Footer */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <div>
                  <span className="text-base font-black text-slate-900 block leading-tight">
                    {service.price.toLocaleString()} <span className="text-xs font-normal text-slate-500">{currency}</span>
                  </span>
                  <span className="text-[10px] text-slate-400">
                    العربون: {service.depositRequired.toLocaleString()} {currency}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  {hasPermission('makeup.manage_services') && (
                    <button
                      onClick={() => handleEdit(service)}
                      className="p-1.5 text-slate-500 hover:text-[#582F8E] hover:bg-purple-50 rounded-lg transition-all"
                      title="تعديل"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                  )}
                  {hasPermission('makeup.manage_services') && (
                    <button
                      onClick={() => handleDelete(service.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                      title="حذف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Service Modal */}
      <MakeupServiceModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        service={selectedService}
        onSuccess={() => setModalOpen(false)}
      />
    </div>
  );
};
