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
  Briefcase,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Input, Select } from '../../../components/common/FormInputs';
import { SuitCard } from '../components/SuitCard';
import { SuitModal } from '../components/SuitModal';
import { SuitDetailsDrawer } from '../components/SuitDetailsDrawer';
import { SuitBookingModal } from '../components/SuitBookingModal';
import { FittingModal } from '../components/FittingModal';
import { Suit, SuitCategory, SuitStatus } from '../types';
import { suitStorage } from '../services/suitStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';

export const SuitsListView: React.FC = () => {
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
  const [editingSuit, setEditingSuit] = useState<Suit | null>(null);
  const [viewingSuit, setViewingSuit] = useState<Suit | null>(null);
  const [bookingSuit, setBookingSuit] = useState<Suit | null>(null);
  const [fittingSuit, setFittingSuit] = useState<Suit | null>(null);

  const [refreshKey, setRefreshKey] = useState(0);

  const branches = storage.getBranches(currentBusiness?.id);
  const collections = suitStorage.getCollections(currentBusiness?.id);
  const suits = useMemo(() => {
    return suitStorage.getSuits(currentBusiness?.id, selectedBranch);
  }, [currentBusiness?.id, selectedBranch, refreshKey]);

  // Filter and sort suits
  const filteredSuits = useMemo(() => {
    return suits.filter((s) => {
      // Search
      const matchesSearch =
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.designer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.color.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.fabric.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      // Category
      if (selectedCategory !== 'all' && s.category !== selectedCategory) return false;

      // Status
      if (selectedStatus !== 'all' && s.status !== selectedStatus) return false;

      // Collection
      if (selectedCollection !== 'all' && s.collectionId !== selectedCollection) return false;

      // Size
      if (selectedSize !== 'all' && !s.standardSizes.includes(selectedSize)) return false;

      return true;
    }).sort((a, b) => {
      if (sortBy === 'price_asc') return a.pricing.rentalPrice - b.pricing.rentalPrice;
      if (sortBy === 'price_desc') return b.pricing.rentalPrice - a.pricing.rentalPrice;
      if (sortBy === 'name') return a.name.localeCompare(b.name, 'ar');
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [suits, searchQuery, selectedCategory, selectedStatus, selectedCollection, selectedSize, sortBy]);

  const handleDelete = (suit: Suit) => {
    if (!hasPermission('suit.delete')) {
      return;
    }
    suitStorage.deleteSuit(suit.id);
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight">
            كتالوج ومخزون بدلات العريس (Groom Suits & Tuxedos)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            إدارة تشكيلات البدلات والتاكسيدو، القياسات، الأسعار، ومتابعة حالات التوافر والإيجار
          </p>
        </div>

        {hasPermission('suit.create') && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsAddModalOpen(true)}
          >
            إضافة بدلة عريس جديدة
          </Button>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] space-y-3 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          <Input
            placeholder="بحث بالاسم، الكود، المصمم، اللون، أو القماش..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          <Select
            label=""
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            options={[
              { value: 'all', label: 'كافة التصنيفات والقصات' },
              { value: 'tuxedo', label: 'تاكسيدو سهرة ملكي (Tuxedo)' },
              { value: 'three_piece', label: 'ثلاث قطع مع صدرية (Three Piece)' },
              { value: 'classic', label: 'كلاسيك راقي (Classic)' },
              { value: 'slim_fit', label: 'سليم فيت عصري (Slim Fit)' },
              { value: 'double_breasted', label: 'دبل بريستيد كلاسيك' },
              { value: 'wedding', label: 'بدلة زفاف كوتور' },
              { value: 'formal', label: 'رسمي فاخر' },
              { value: 'evening', label: 'سهرة بلاك تاي' },
            ]}
          />

          <Select
            label=""
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            options={[
              { value: 'all', label: 'كافة حالات البدلة' },
              { value: 'available', label: 'متاح للحجز' },
              { value: 'reserved', label: 'محجوز' },
              { value: 'rented', label: 'مؤجر حالياً' },
              { value: 'fitting', label: 'في البروفة' },
              { value: 'alteration', label: 'قيد التعديل' },
              { value: 'cleaning', label: 'تنظيف جاف وتعقيم' },
              { value: 'maintenance', label: 'صيانة وترميم' },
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
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
          <Select
            label=""
            value={selectedCollection}
            onChange={(e) => setSelectedCollection(e.target.value)}
            options={[
              { value: 'all', label: 'كافة المجموعات والكولكشنات' },
              ...collections.map((c) => ({ value: c.id, label: `${c.name} (${c.seasonYear})` })),
            ]}
          />

          <Select
            label=""
            value={selectedSize}
            onChange={(e) => setSelectedSize(e.target.value)}
            options={[
              { value: 'all', label: 'كافة المقاسات (44 - 60)' },
              { value: '46', label: 'مقاس 46' },
              { value: '48', label: 'مقاس 48' },
              { value: '50', label: 'مقاس 50' },
              { value: '52', label: 'مقاس 52' },
              { value: '54', label: 'مقاس 54' },
              { value: '56', label: 'مقاس 56' },
            ]}
          />

          <Select
            label=""
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            options={[
              { value: 'newest', label: 'الترتيب: الأحدث إضافة' },
              { value: 'price_asc', label: 'سعر الإيجار: من الأقل للأعلى' },
              { value: 'price_desc', label: 'سعر الإيجار: من الأعلى للأقل' },
              { value: 'name', label: 'الاسم: أ - ي' },
            ]}
          />
        </div>
      </div>

      {/* Suits Grid */}
      {filteredSuits.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSuits.map((suit) => (
            <SuitCard
              key={suit.id}
              suit={suit}
              onView={(s) => setViewingSuit(s)}
              onEdit={(s) => setEditingSuit(s)}
              onDelete={handleDelete}
            />
          ))}
        </div>
      ) : (
        <div className="p-12 text-center bg-white rounded-[16px] border border-[#E2E8F0] space-y-3">
          <div className="w-14 h-14 rounded-full bg-purple-50 text-[#582F8E] flex items-center justify-center mx-auto">
            <Briefcase className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-[#1E293B]">لا توجد بدلات تطابق خيارات البحث</h3>
          <p className="text-xs text-[#64748B] max-w-sm mx-auto leading-relaxed">
            جرّب تغيير فلاتر المقاس أو التصنيف، أو أضف بدلة عريس جديدة للمخزون في هذا الفرع.
          </p>
          {hasPermission('suit.create') && (
            <Button
              variant="outline"
              size="sm"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => setIsAddModalOpen(true)}
            >
              إضافة بدلة الآن
            </Button>
          )}
        </div>
      )}

      {/* Modals & Drawers */}
      <SuitModal
        isOpen={isAddModalOpen || !!editingSuit}
        suitToEdit={editingSuit}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingSuit(null);
        }}
        onSaved={() => setRefreshKey((k) => k + 1)}
      />

      <SuitDetailsDrawer
        isOpen={!!viewingSuit}
        suit={viewingSuit}
        onClose={() => setViewingSuit(null)}
        onEdit={(s) => {
          setViewingSuit(null);
          setEditingSuit(s);
        }}
        onBookSuit={(s) => {
          setViewingSuit(null);
          setBookingSuit(s);
        }}
        onScheduleFitting={(s) => {
          setViewingSuit(null);
          setFittingSuit(s);
        }}
      />

      <SuitBookingModal
        isOpen={!!bookingSuit}
        preselectedSuit={bookingSuit}
        onClose={() => setBookingSuit(null)}
        onBookingCreated={() => setRefreshKey((k) => k + 1)}
      />

      <FittingModal
        isOpen={!!fittingSuit}
        preselectedSuitId={fittingSuit?.id}
        onClose={() => setFittingSuit(null)}
        onSaved={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
};
