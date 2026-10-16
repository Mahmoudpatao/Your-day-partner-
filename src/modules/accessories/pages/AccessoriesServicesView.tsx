import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { accessoryStorage } from '../services/accessoryStorage';
import { AccessoryService, AccessoryServiceType } from '../types';
import { AccessoryServiceModal } from '../components/AccessoryServiceModal';
import { Button } from '../../../components/common/Button';
import { Sparkles, Plus, Clock, Search, Edit2, Trash2 } from 'lucide-react';

export const AccessoriesServicesView: React.FC = () => {
  const { currentProvider, currentBusiness, currentBranch, hasPermission, currentUser } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<AccessoryService | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const providerId = currentProvider?.id || currentBusiness?.providerId || 'prov_egypt_1';
  const businessId = currentBusiness?.id || 'biz_accessories_1';
  const branchId = currentBranch?.id;
  const services = accessoryStorage.getServices(businessId, branchId);

  const filteredServices = services.filter((s) =>
    (s.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.description || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDelete = (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذه الخدمة؟')) {
      accessoryStorage.deleteService(id, 'usr_owner_1');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#582F8E]" />
            خدمات وباقات إكسسوارات الزفاف
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            إدارة خدمات التوصيل الآمن، البروفات الخاصة، الحفر بالليزر، التلميع والصيانة، وتغليف الهدايا
          </p>
        </div>
        {hasPermission('accessory.manage_services') && (
          <Button
            variant="primary"
            onClick={() => {
              setEditingService(null);
              setIsModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4 ml-1.5" />
            إضافة خدمة جديدة
          </Button>
        )}
      </div>

      {/* Search */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="البحث في الخدمات..."
            className="w-full pl-3 pr-10 py-2.5 bg-white border border-[#E2E8F0] rounded-xl text-xs focus:outline-none focus:border-[#582F8E]"
          />
        </div>
      </div>

      {/* Services Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredServices.map((srv) => (
          <div
            key={srv.id}
            className="bg-white rounded-[16px] p-5 border border-[#E2E8F0] shadow-sm hover:border-[#582F8E]/30 transition-all flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-[#1E293B] text-sm">{srv.name}</h3>
                  <span className="text-[10px] text-[#582F8E] bg-[#F3EAFA] px-2 py-0.5 rounded-full font-semibold mt-1 inline-block">
                    {srv.serviceType}
                  </span>
                </div>
                <div className="text-left">
                  <div className="text-base font-extrabold text-[#582F8E]">{srv.price} ج.م</div>
                </div>
              </div>
              <p className="text-xs text-[#64748B] line-clamp-2 leading-relaxed">{srv.description}</p>
              <div className="flex items-center gap-2 text-[11px] text-[#64748B] pt-2 border-t border-slate-100">
                <Clock className="w-3.5 h-3.5 text-[#582F8E]" />
                <span>المدة المتوقعة: {srv.durationMinutes} دقيقة</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 mt-3 border-t border-slate-100">
              {hasPermission('accessory.manage_services') && (
                <>
                  <button
                    onClick={() => {
                      setEditingService(srv);
                      setIsModalOpen(true);
                    }}
                    className="p-1.5 text-slate-500 hover:text-[#582F8E] hover:bg-purple-50 rounded-lg transition-colors"
                    title="تعديل"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(srv.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      <AccessoryServiceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={(srv) => {
          accessoryStorage.saveService(srv, currentUser?.id || 'usr_owner_1');
          setIsModalOpen(false);
          setRefreshKey((k) => k + 1);
        }}
        service={editingService}
        businessId={businessId}
        providerId={providerId}
        branchId={branchId}
      />
    </div>
  );
};
