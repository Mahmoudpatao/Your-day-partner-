import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Filter,
  Sparkles,
  Ruler,
  MapPin,
  CalendarDays,
  Clock,
  Layers,
  CheckCircle,
  Eye,
  Edit,
  Trash2,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Input, Select } from '../../../components/common/FormInputs';
import { DressCard } from '../components/DressCard';
import { DressModal } from '../components/DressModal';
import { DressDetailsDrawer } from '../components/DressDetailsDrawer';
import { DressBookingModal } from '../components/DressBookingModal';
import { FittingModal } from '../components/FittingModal';
import { Dress, DressCategory, DressStatus } from '../types';
import { dressStorage } from '../services/dressStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

export const DressesListView: React.FC = () => {
  const { currentBusiness, hasPermission, currency } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedBranch, setSelectedBranch] = useState<string>('all');
  const [selectedSize, setSelectedSize] = useState<string>('all');
  const [selectedCollection, setSelectedCollection] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'name'>('newest');

  // Modals & Drawers
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingDress, setEditingDress] = useState<Dress | null>(null);
  const [viewingDress, setViewingDress] = useState<Dress | null>(null);
  const [bookingDress, setBookingDress] = useState<Dress | null>(null);
  const [fittingDress, setFittingDress] = useState<Dress | null>(null);

  const [refreshKey, setRefreshKey] = useState(0);

  const branches = storage.getBranches(currentBusiness?.id);
  const collections = dressStorage.getCollections(currentBusiness?.id);
  const dresses = useMemo(() => {
    return dressStorage.getDresses(currentBusiness?.id, selectedBranch);
  }, [currentBusiness?.id, selectedBranch, refreshKey]);

  // Filter and sort dresses
  const filteredDresses = useMemo(() => {
    return dresses.filter((d) => {
      // Search
      const matchesSearch =
        d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.designer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.fabric.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      // Category
      if (selectedCategory !== 'all' && d.category !== selectedCategory) return false;

      // Status
      if (selectedStatus !== 'all' && d.status !== selectedStatus) return false;

      // Collection
      if (selectedCollection !== 'all' && d.collectionId !== selectedCollection) return false;

      // Size
      if (selectedSize !== 'all' && !d.standardSizes.includes(selectedSize)) return false;

      return true;
    }).sort((a, b) => {
      if (sortBy === 'price_asc') return a.pricing.rentalPrice - b.pricing.rentalPrice;
      if (sortBy === 'price_desc') return b.pricing.rentalPrice - a.pricing.rentalPrice;
      if (sortBy === 'name') return a.name.localeCompare(b.name, 'ar');
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [dresses, searchQuery, selectedCategory, selectedStatus, selectedCollection, selectedSize, sortBy]);

  const handleDelete = (dress: Dress) => {
    if (!hasPermission('dress.delete')) return;
    dressStorage.deleteDress(dress.id);
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            كتالوج فساتين الزفاف (Bridal Dresses Collection)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            إدارة فساتين الزفاف، التصميمات، المقاسات، والأسعار ومتابعة حالة التوافر والإيجار
          </p>
        </div>

        {hasPermission('dress.create') && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsAddModalOpen(true)}
          >
            إضافة فستان جديد
          </Button>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] space-y-3 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          <Input
            placeholder="بحث بالاسم، الكود، المصمم، أو القماش..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          <Select
            label=""
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            options={[
              { value: 'all', label: 'كافة القصات والتصنيفات' },
              { value: 'ball_gown', label: 'كرة ملكية (Ball Gown)' },
              { value: 'princess', label: 'أميري (Princess)' },
              { value: 'a_line', label: 'إيه لاين (A-Line)' },
              { value: 'mermaid', label: 'حورية البحر (Mermaid)' },
              { value: 'hijab_friendly', label: 'محجبات راقي (Hijab-Friendly)' },
              { value: 'modern', label: 'عصري حديث (Modern)' },
              { value: 'classic', label: 'كلاسيكي فاخر' },
            ]}
          />

          <Select
            label=""
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            options={[
              { value: 'all', label: 'كافة حالات الفستان' },
              { value: 'available', label: 'متاح للحجز' },
              { value: 'reserved', label: 'محجوز' },
              { value: 'rented', label: 'مؤجر حالياً' },
              { value: 'fitting', label: 'في البروفة' },
              { value: 'alteration', label: 'قيد التعديل' },
              { value: 'cleaning', label: 'تنظيف جاف وتعقيم' },
            ]}
          />

          <Select
            label=""
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            options={[
              { value: 'all', label: 'كافة الفروع' },
              ...branches.map((b) => ({ value: b.id, label: b.name })),
            ]}
          />
        </div>

        {/* Secondary filters row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F1F5F9] text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-[#64748B]">المقاس:</span>
              <select
                value={selectedSize}
                onChange={(e) => setSelectedSize(e.target.value)}
                className="bg-[#F8FAFC] border border-[#CBD5E1] rounded-[8px] px-2 py-1 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
              >
                <option value="all">الكل</option>
                {['34', '36', '38', '40', '42', '44', '46', '48'].map((sz) => (
                  <option key={sz} value={sz}>{sz}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[#64748B]">المجموعة:</span>
              <select
                value={selectedCollection}
                onChange={(e) => setSelectedCollection(e.target.value)}
                className="bg-[#F8FAFC] border border-[#CBD5E1] rounded-[8px] px-2 py-1 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
              >
                <option value="all">كافة المجموعات</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[#64748B]">الترتيب حسب:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'price_asc' | 'price_desc' | 'name')}
              className="bg-[#F8FAFC] border border-[#CBD5E1] rounded-[8px] px-2.5 py-1 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
            >
              <option value="newest">الأحدث إضافة</option>
              <option value="price_asc">السعر: من الأقل للأعلى</option>
              <option value="price_desc">السعر: من الأعلى للأقل</option>
              <option value="name">الاسم أبجدياً</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid List */}
      {filteredDresses.length === 0 ? (
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-purple-50 text-[#582F8E] flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-[#1E293B]">لا توجد فساتين مطابقة للبحث</h3>
          <p className="text-xs text-[#64748B]">
            جرب تغيير معايير الفلترة أو إضافة فستان زفاف جديد إلى المجموعة
          </p>
          {hasPermission('dress.create') && (
            <Button
              variant="outline"
              icon={<Plus className="w-4 h-4 text-[#582F8E]" />}
              onClick={() => setIsAddModalOpen(true)}
            >
              إضافة فستان الآن
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDresses.map((dress) => (
            <DressCard
              key={dress.id}
              dress={dress}
              onView={(d) => setViewingDress(d)}
              onEdit={(d) => setEditingDress(d)}
              onDelete={(d) => handleDelete(d)}
            />
          ))}
        </div>
      )}

      {/* Dress Modal (Add / Edit) */}
      {(isAddModalOpen || editingDress) && (
        <DressModal
          isOpen={isAddModalOpen || !!editingDress}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingDress(null);
          }}
          dressToEdit={editingDress}
          onSaved={() => setRefreshKey((k) => k + 1)}
        />
      )}

      {/* Dress Details Drawer */}
      <DressDetailsDrawer
        dress={viewingDress}
        onClose={() => setViewingDress(null)}
        onOpenBooking={(d) => {
          setViewingDress(null);
          setBookingDress(d);
        }}
        onOpenFitting={(d) => {
          setViewingDress(null);
          setFittingDress(d);
        }}
        onEdit={(d) => {
          setViewingDress(null);
          setEditingDress(d);
        }}
      />

      {/* Booking Modal */}
      {bookingDress && (
        <DressBookingModal
          isOpen={!!bookingDress}
          onClose={() => setBookingDress(null)}
          preselectedDress={bookingDress}
          onBookingCreated={() => setRefreshKey((k) => k + 1)}
        />
      )}

      {/* Fitting Modal */}
      {fittingDress && (
        <FittingModal
          isOpen={!!fittingDress}
          onClose={() => setFittingDress(null)}
          preselectedDressId={fittingDress.id}
          onSaved={() => setRefreshKey((k) => k + 1)}
        />
      )}
    </div>
  );
};
