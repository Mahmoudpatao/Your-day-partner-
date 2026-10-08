import React, { useState, useMemo } from 'react';
import { DJProfile, DJ_GENRE_LABELS, DJGenre } from '../types';
import { djStorage } from '../services/djStorage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { Button } from '../../../components/common/Button';
import { DJModal } from '../components/DJModal';
import { DJDetailsDrawer } from '../components/DJDetailsDrawer';
import {
  Users,
  User,
  Plus,
  Search,
  Star,
  Phone,
  Clock,
  Music,
  MapPin,
  CheckCircle,
  XCircle,
  Edit2,
  Trash2,
  Filter,
} from 'lucide-react';

export const DJListView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission } = useAuth();

  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedDJ, setSelectedDJ] = useState<DJProfile | null>(null);
  const [editingDJ, setEditingDJ] = useState<DJProfile | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'solo' | 'team'>('all');
  const [filterGenre, setFilterGenre] = useState<string>('all');

  const reload = () => setRefreshKey((k) => k + 1);

  const branches = storage.getBranches(currentBusiness?.id);
  const djs = useMemo(() => {
    return djStorage.getDJs(currentBusiness?.id, currentBranchId);
  }, [currentBusiness?.id, currentBranchId, refreshKey]);

  // Filtering
  const filteredDJs = useMemo(() => {
    return djs.filter((dj) => {
      // Type filter
      if (filterType === 'solo' && dj.isTeam) return false;
      if (filterType === 'team' && !dj.isTeam) return false;

      // Genre filter
      if (filterGenre !== 'all' && !dj.genres.includes(filterGenre as DJGenre)) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = dj.name.toLowerCase().includes(q) || dj.displayName.toLowerCase().includes(q);
        const matchesPhone = dj.phone.includes(q);
        const matchesStyle = dj.soundStyle?.toLowerCase().includes(q);
        const matchesGenre = dj.genres.some((g) => DJ_GENRE_LABELS[g]?.toLowerCase().includes(q));
        if (!matchesName && !matchesPhone && !matchesStyle && !matchesGenre) {
          return false;
        }
      }

      return true;
    });
  }, [djs, filterType, filterGenre, searchQuery]);

  const handleDeleteDJ = (dj: DJProfile) => {
    if (!hasPermission('dj.delete')) {
      alert('غير مصرح لك بحذف فنان دي جي.');
      return;
    }
    if (confirm(`هل أنت متأكد من حذف (${dj.displayName || dj.name})؟`)) {
      try {
        djStorage.deleteDJ(dj.id);
        reload();
      } catch (err: any) {
        alert(err.message || 'حدث خطأ أثناء الحذف');
      }
    }
  };

  return (
    <div className="space-y-6 text-[#1E293B]">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] flex items-center gap-2">
            <Users className="w-6 h-6 text-[#582F8E]" />
            <span>طواقم وفناني الدي جي (DJs & Crew Directory)</span>
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            إدارة الملفات الفنية، التقييمات، الأنماط الموسيقية، ومعدلات الأجور بالساعة
          </p>
        </div>

        {hasPermission('dj.create') && (
          <Button
            variant="primary"
            onClick={() => {
              setEditingDJ(null);
              setIsModalOpen(true);
            }}
            className="flex items-center gap-1.5 shadow-sm text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة فنان / طاقم دي جي</span>
          </Button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute start-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث بالاسم، اللقب الفني، رقم الهاتف، أو النمط الموسيقي..."
              className="w-full h-10 ps-9 pe-4 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium focus:bg-white focus:border-[#582F8E] focus:outline-hidden"
            />
          </div>

          {/* Type filters */}
          <div className="flex items-center gap-1 bg-[#F8FAFC] p-1 rounded-[10px] border border-[#E2E8F0] shrink-0">
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-[8px] text-xs font-bold transition-all cursor-pointer ${
                filterType === 'all'
                  ? 'bg-[#582F8E] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
            >
              الكل ({djs.length})
            </button>
            <button
              onClick={() => setFilterType('solo')}
              className={`px-3 py-1.5 rounded-[8px] text-xs font-bold transition-all cursor-pointer ${
                filterType === 'solo'
                  ? 'bg-[#582F8E] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
            >
              فردي (Solo)
            </button>
            <button
              onClick={() => setFilterType('team')}
              className={`px-3 py-1.5 rounded-[8px] text-xs font-bold transition-all cursor-pointer ${
                filterType === 'team'
                  ? 'bg-[#582F8E] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#1E293B]'
              }`}
            >
              طواقم وفرق (Crew)
            </button>
          </div>
        </div>

        {/* Genre fast filter chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 border-t border-[#E2E8F0]">
          <span className="text-[11px] font-bold text-[#64748B] shrink-0 flex items-center gap-1">
            <Filter className="w-3 h-3 text-[#582F8E]" />
            النمط:
          </span>
          <button
            onClick={() => setFilterGenre('all')}
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 transition-colors cursor-pointer border ${
              filterGenre === 'all'
                ? 'bg-[#582F8E] text-white border-transparent'
                : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-slate-100'
            }`}
          >
            كافة الأنماط
          </button>
          {(
            [
              'arabic',
              'egyptian',
              'shaabi',
              'mahraganat',
              'pop',
              'house',
              'edm',
              'mixed',
            ] as DJGenre[]
          ).map((g) => (
            <button
              key={g}
              onClick={() => setFilterGenre(g)}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 transition-colors cursor-pointer border ${
                filterGenre === g
                  ? 'bg-[#582F8E] text-white border-transparent'
                  : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-slate-100'
              }`}
            >
              {DJ_GENRE_LABELS[g]}
            </button>
          ))}
        </div>
      </div>

      {/* DJs Grid Cards */}
      {filteredDJs.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs space-y-2">
          <Users className="w-10 h-10 text-[#94A3B8] mx-auto" />
          <h4 className="font-bold text-sm text-[#1E293B]">لم يتم العثور على أي فنانين مطابقة</h4>
          <p className="text-xs text-[#64748B]">جرّب تغيير كلمات البحث أو المرشحات</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredDJs.map((dj) => {
            const branch = branches.find((b) => b.id === dj.branchId);
            return (
              <div
                key={dj.id}
                className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs hover:shadow-md hover:border-purple-300 transition-all flex flex-col justify-between overflow-hidden"
              >
                {/* Card Top */}
                <div className="p-5 space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={
                          dj.avatarUrl ||
                          'https://images.unsplash.com/photo-1571266028243-3716f02d2d2e?auto=format&fit=crop&w=400&q=80'
                        }
                        alt={dj.name}
                        className="w-14 h-14 rounded-full object-cover border-2 border-[#582F8E] shrink-0"
                      />
                      <div className="min-w-0">
                        <h4
                          onClick={() => setSelectedDJ(dj)}
                          className="font-extrabold text-sm text-[#1E293B] hover:text-[#582F8E] cursor-pointer truncate"
                        >
                          {dj.displayName || dj.name}
                        </h4>
                        <p className="text-[11px] text-[#64748B] truncate">
                          {dj.name !== dj.displayName ? dj.name : dj.soundStyle || 'دي جي معتمد'}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="flex items-center gap-1 text-[11px] font-black text-amber-600">
                            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                            {dj.rating.toFixed(1)}
                          </span>
                          <span className="text-[#CBD5E1]">•</span>
                          <span className="text-[10px] text-[#582F8E] font-bold">
                            {dj.experienceYears} سنوات خبرة
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <div>
                      {dj.active ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle className="w-3 h-3" /> نشط
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                          <XCircle className="w-3 h-3" /> غير متاح
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Type badge and Branch */}
                  <div className="flex items-center justify-between text-[11px] bg-[#F8FAFC] p-2 rounded-[10px] border border-[#E2E8F0]">
                    <span className="font-semibold text-[#475569] flex items-center gap-1">
                      {dj.isTeam ? (
                        <>
                          <Users className="w-3.5 h-3.5 text-[#582F8E]" />
                          <span>طاقم كامل ({dj.teamMembersCount} أفراد)</span>
                        </>
                      ) : (
                        <>
                          <User className="w-3.5 h-3.5 text-[#582F8E]" />
                          <span>فنان دي جي فردي</span>
                        </>
                      )}
                    </span>
                    <span className="font-bold text-[#1E293B] flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#64748B]" />
                      <span>{branch?.name || 'كافة الفروع'}</span>
                    </span>
                  </div>

                  {/* Genres tags */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-[#64748B] block">الأنماط الموسيقية:</span>
                    <div className="flex flex-wrap gap-1">
                      {dj.genres.slice(0, 4).map((g) => (
                        <span
                          key={g}
                          className="px-2 py-0.5 bg-purple-50 text-[#582F8E] font-bold rounded text-[10px] border border-purple-200"
                        >
                          {DJ_GENRE_LABELS[g] || g}
                        </span>
                      ))}
                      {dj.genres.length > 4 && (
                        <span className="text-[10px] text-[#64748B] self-center">
                          +{dj.genres.length - 4} أخرى
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Contact & Rate */}
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-[#E2E8F0]">
                    <span className="font-semibold text-[#64748B] flex items-center gap-1 dir-ltr">
                      <Phone className="w-3.5 h-3.5 text-[#582F8E]" />
                      {dj.phone}
                    </span>
                    <span className="font-black text-[#582F8E]">
                      {dj.hourlyRate?.toLocaleString()} {currency} <span className="text-[10px] text-[#64748B]">/ساعة</span>
                    </span>
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="p-3 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedDJ(dj)}
                    className="text-[11px] font-bold"
                  >
                    عرض الملف الكامل
                  </Button>

                  <div className="flex items-center gap-1">
                    {hasPermission('dj.edit') && (
                      <button
                        onClick={() => {
                          setEditingDJ(dj);
                          setIsModalOpen(true);
                        }}
                        className="p-1.5 text-[#64748B] hover:text-[#582F8E] hover:bg-white rounded-lg transition-colors cursor-pointer"
                        title="تعديل"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}

                    {hasPermission('dj.delete') && (
                      <button
                        onClick={() => handleDeleteDJ(dj)}
                        className="p-1.5 text-[#64748B] hover:text-rose-600 hover:bg-white rounded-lg transition-colors cursor-pointer"
                        title="حذف"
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
      )}

      {/* Modals & Drawers */}
      {isModalOpen && (
        <DJModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          djToEdit={editingDJ}
          onSaved={reload}
        />
      )}

      {selectedDJ && (
        <DJDetailsDrawer
          dj={selectedDJ}
          onClose={() => setSelectedDJ(null)}
          onEdit={(dj) => {
            setSelectedDJ(null);
            setEditingDJ(dj);
            setIsModalOpen(true);
          }}
          onDeleted={reload}
        />
      )}
    </div>
  );
};
