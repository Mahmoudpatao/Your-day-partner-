import React, { useState, useMemo } from 'react';
import { DJEquipmentItem, DJEquipmentCategory } from '../types';
import { djStorage } from '../services/djStorage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { Button } from '../../../components/common/Button';
import { EquipmentModal } from '../components/EquipmentModal';
import {
  Speaker,
  Lightbulb,
  Flame,
  Tv,
  Building,
  Plus,
  Search,
  CheckCircle,
  AlertTriangle,
  Wrench,
  Edit2,
  Trash2,
  Zap,
} from 'lucide-react';

export const DJEquipmentView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();

  const [refreshKey, setRefreshKey] = useState(0);
  const [editingItem, setEditingItem] = useState<DJEquipmentItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const reload = () => setRefreshKey((k) => k + 1);

  const branches = storage.getBranches(currentBusiness?.id);
  const equipment = useMemo(() => {
    return djStorage.getEquipment(currentBusiness?.id, currentBranchId);
  }, [currentBusiness?.id, currentBranchId, refreshKey]);

  // Statistics
  const totalItems = equipment.reduce((sum, e) => sum + e.quantity, 0);
  const availableItems = equipment.reduce((sum, e) => sum + e.availableQuantity, 0);
  const inUseItems = Math.max(0, totalItems - availableItems);
  const maintenanceItems = equipment.filter((e) => e.status === 'maintenance').length;

  const filteredEquipment = useMemo(() => {
    return equipment.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = item.name.toLowerCase().includes(q) || (item.nameEn && item.nameEn.toLowerCase().includes(q));
        const matchesSpecs = item.specs?.toLowerCase().includes(q);
        if (!matchesName && !matchesSpecs) return false;
      }
      return true;
    });
  }, [equipment, selectedCategory, searchQuery]);

  const handleDelete = (item: DJEquipmentItem) => {
    if (!hasPermission('dj.manage_equipment')) {
      alert('غير مصرح لك بحذف معدة صوت أو إضاءة.');
      return;
    }
    if (confirm(`هل أنت متأكد من حذف (${item.name}) نهائياً؟`)) {
      try {
        djStorage.deleteEquipment(item.id);
        reload();
      } catch (err: any) {
        alert(err.message || 'حدث خطأ أثناء الحذف');
      }
    }
  };

  const getCategoryIcon = (cat: DJEquipmentCategory) => {
    switch (cat) {
      case 'sound':
        return Speaker;
      case 'lighting':
        return Lightbulb;
      case 'effects':
        return Flame;
      case 'screens':
        return Tv;
      case 'stage':
        return Building;
    }
  };

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] flex items-center gap-2">
            <Speaker className="w-6 h-6 text-[#582F8E]" />
            <span>معدات الصوت والإضاءة والمؤثرات (Sound & Lighting Rigs)</span>
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            إدارة عتاد لاين أري، مكسرات بايونير، موفينج هيد، ماكينات الثلج الجاف، والسباركيلز
          </p>
        </div>

        {hasPermission('dj.manage_equipment') && (
          <Button
            variant="primary"
            onClick={() => {
              setEditingItem(null);
              setIsModalOpen(true);
            }}
            className="flex items-center gap-1.5 shadow-sm text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة جهاز / معدة جديدة</span>
          </Button>
        )}
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <span className="text-[11px] font-semibold text-[#64748B] block">إجمالي الوحدات بالمخزون</span>
          <span className="text-2xl font-black text-[#1E293B]">{totalItems} وحدة</span>
        </div>
        <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <span className="text-[11px] font-semibold text-[#64748B] block">الوحدات الجاهزة للإيجار</span>
          <span className="text-2xl font-black text-emerald-700">{availableItems} وحدة</span>
        </div>
        <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <span className="text-[11px] font-semibold text-[#64748B] block">قيد التشغيل بالحفلات</span>
          <span className="text-2xl font-black text-[#582F8E]">{inUseItems} وحدة</span>
        </div>
        <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-1">
          <span className="text-[11px] font-semibold text-[#64748B] block">في الفحص والصيانة</span>
          <span className="text-2xl font-black text-amber-700">{maintenanceItems} أجهزة</span>
        </div>
      </div>

      {/* Category Tabs & Search Bar */}
      <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث باسم الجهاز، الموديل، أو المواصفات الفنية..."
              className="w-full h-10 ps-9 pe-4 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium focus:bg-white focus:border-[#582F8E] focus:outline-hidden"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 shrink-0">
            {[
              { id: 'all', label: 'كافة المعدات' },
              { id: 'sound', label: 'أنظمة صوت' },
              { id: 'lighting', label: 'إضاءة وليزر' },
              { id: 'effects', label: 'مؤثرات ودخان' },
              { id: 'screens', label: 'شاشات ليد' },
              { id: 'stage', label: 'ترسات ومسرح' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedCategory(tab.id)}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedCategory === tab.id
                    ? 'bg-[#582F8E] text-white shadow-xs'
                    : 'text-[#64748B] hover:text-[#1E293B] hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Equipment List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredEquipment.map((item) => {
          const Icon = getCategoryIcon(item.category);
          const isFullAvailable = item.availableQuantity === item.quantity;
          return (
            <div
              key={item.id}
              className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs hover:border-purple-300 transition-all p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-[12px] bg-purple-50 text-[#582F8E] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-extrabold text-sm text-[#1E293B] leading-tight">{item.name}</h4>
                      {item.nameEn && <p className="text-[11px] text-[#64748B]">{item.nameEn}</p>}
                    </div>
                  </div>

                  <div>
                    {item.status === 'available' ? (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        متاح
                      </span>
                    ) : item.status === 'in_use' ? (
                      <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                        مؤجر بحفل
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                        صيانة
                      </span>
                    )}
                  </div>
                </div>

                {/* Specs and Power Watt */}
                {item.specs && (
                  <p className="text-xs text-[#475569] leading-relaxed bg-[#F8FAFC] p-2.5 rounded-[10px] border border-[#E2E8F0]">
                    {item.specs}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 bg-[#F8FAFC] rounded-lg">
                    <span className="text-[10px] text-[#64748B] block">المخزون المتوفر</span>
                    <span className="font-bold text-[#1E293B]">
                      {item.availableQuantity} من أصل {item.quantity} وحدة
                    </span>
                  </div>

                  <div className="p-2 bg-[#F8FAFC] rounded-lg">
                    <span className="text-[10px] text-[#64748B] block">سعر الإيجار الإضافي</span>
                    <span className="font-extrabold text-[#582F8E]">
                      {item.rentalPrice.toLocaleString()} {currency}
                    </span>
                  </div>
                </div>

                {item.powerWatt && (
                  <div className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                    <span>القدرة الكهربائية: {item.powerWatt} واط (Watt)</span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between">
                <span className="text-[11px] text-[#64748B]">
                  {isFullAvailable ? 'كافة الوحدات جاهزة' : `مؤجر منها ${item.quantity - item.availableQuantity}`}
                </span>

                <div className="flex items-center gap-1">
                  {hasPermission('dj.manage_equipment') && (
                    <button
                      onClick={() => {
                        setEditingItem(item);
                        setIsModalOpen(true);
                      }}
                      className="p-1.5 text-[#64748B] hover:text-[#582F8E] hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                      title="تعديل الجهاز"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  )}

                  {hasPermission('dj.manage_equipment') && (
                    <button
                      onClick={() => handleDelete(item)}
                      className="p-1.5 text-[#64748B] hover:text-rose-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                      title="حذف الجهاز"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <EquipmentModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          itemToEdit={editingItem}
          onSaved={reload}
        />
      )}
    </div>
  );
};
