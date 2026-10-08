import React, { useState, useMemo } from 'react';
import { Plus, Search, Filter, Edit, Trash2, Phone, Mail, Instagram, Star, Users, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { makeupStorage } from '../services/makeupStorage';
import { MakeupArtist, ArtistStatus } from '../types';
import { ArtistModal } from '../components/ArtistModal';
import { Button } from '../../../components/common/Button';
import { storage } from '../../../services/storage';

export const MakeupArtistsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currentUser, hasPermission } = useAuth();
  const businessId = currentBusiness?.id || 'biz_makeup_1';
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;
  const branches = storage.getBranches(businessId);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedArtist, setSelectedArtist] = useState<MakeupArtist | null>(null);

  const artists = useMemo(() => {
    return makeupStorage.getArtists(businessId, branchId);
  }, [businessId, branchId]);

  const filteredArtists = useMemo(() => {
    return artists.filter((a) => {
      const matchSearch =
        a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.phone.includes(searchQuery) ||
        (a.specialties && a.specialties.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase())));
      const matchStatus = statusFilter === 'all' || a.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [artists, searchQuery, statusFilter]);

  const handleEdit = (artist: MakeupArtist) => {
    setSelectedArtist(artist);
    setModalOpen(true);
  };

  const handleDelete = (artistId: string) => {
    if (window.confirm('هل أنت متأكد من حذف خبيرة التجميل من الطاقم؟')) {
      try {
        makeupStorage.deleteArtist(artistId, currentUser?.id);
      } catch (err: any) {
        alert(err.message || 'حدث خطأ أثناء الحذف');
      }
    }
  };

  const handleStatusChange = (artistId: string, status: ArtistStatus) => {
    try {
      makeupStorage.setArtistStatus(artistId, status, currentUser?.id);
    } catch (err: any) {
      alert(err.message || 'حدث خطأ أثناء تغيير الحالة');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-[#582F8E]" />
            <span>طاقم خبيرات التجميل والمساعدات (Makeup Artists & Team)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            إدارة ملفات فنانات ومساعدات التجميل، التخصصات، الأدوار، ومتابعة حالات التوفر والتقييمات.
          </p>
        </div>

        {hasPermission('makeup.create') && (
          <Button
            variant="primary"
            onClick={() => {
              setSelectedArtist(null);
              setModalOpen(true);
            }}
            icon={<Plus className="w-4 h-4" />}
          >
            إضافة خبيرة جديدة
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
            placeholder="بحث بالاسم أو الهاتف أو التخصص..."
            className="w-full pl-3 pr-9 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#582F8E] focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full md:w-auto px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#582F8E]"
          >
            <option value="all">كافة الحالات</option>
            <option value="available">متاحة (Available)</option>
            <option value="busy">مشغولة بجلسة (Busy)</option>
            <option value="off_duty">خارج أوقات العمل (Off Duty)</option>
            <option value="leave">إجازة رسمية (On Leave)</option>
          </select>
        </div>
      </div>

      {/* Artists Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredArtists.length === 0 ? (
          <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-dashed border-slate-200 text-slate-400 text-xs">
            لا توجد خبيرات تجميل مطابقة لمعايير البحث.
          </div>
        ) : (
          filteredArtists.map((artist) => {
            const branch = branches.find((b) => b.id === artist.branchId);
            return (
              <div
                key={artist.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-purple-200 transition-all flex flex-col justify-between space-y-4"
              >
                <div>
                  {/* Top Avatar & Role */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={artist.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'}
                        alt={artist.name}
                        className="w-12 h-12 rounded-2xl object-cover border border-purple-100 shadow-xs"
                      />
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">{artist.name}</h3>
                        <span className="text-[11px] font-bold text-[#582F8E] bg-purple-50 px-2 py-0.5 rounded-md inline-block mt-0.5">
                          {artist.roleTitle === 'lead_artist'
                            ? 'خبيرة رئيسية (Lead)'
                            : artist.roleTitle === 'senior_artist'
                            ? 'خبيرة أولى (Senior)'
                            : artist.roleTitle === 'artist'
                            ? 'فنانة تجميل وشعر'
                            : 'مساعدة تجميل وبشرة'}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        artist.status === 'available'
                          ? 'bg-emerald-100 text-emerald-800'
                          : artist.status === 'busy'
                          ? 'bg-amber-100 text-amber-800'
                          : artist.status === 'leave'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {artist.status === 'available'
                        ? 'متاحة'
                        : artist.status === 'busy'
                        ? 'مشغولة'
                        : artist.status === 'leave'
                        ? 'إجازة'
                        : 'خارج الدوام'}
                    </span>
                  </div>

                  {/* Bio */}
                  {artist.bio && (
                    <p className="text-xs text-slate-500 mt-3 line-clamp-2 leading-relaxed">
                      {artist.bio}
                    </p>
                  )}

                  {/* Specialties Pills */}
                  {artist.specialties && artist.specialties.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3">
                      {artist.specialties.map((s, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Meta Stats */}
                  <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-100 text-[11px]">
                    <div>
                      <span className="text-slate-400 block">سنوات الخبرة:</span>
                      <span className="font-bold text-slate-800">{artist.experienceYears} سنوات</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">التقييم العام:</span>
                      <span className="font-bold text-[#582F8E] flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {artist.rating} / 5.0
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">الفرع:</span>
                      <span className="font-semibold text-slate-700">{branch?.name || 'كافة الفروع'}</span>
                    </div>
                    {artist.instagramHandle && (
                      <div>
                        <span className="text-slate-400 block">انستجرام:</span>
                        <span className="font-mono text-[#582F8E]">{artist.instagramHandle}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-slate-500 text-xs">
                    <span className="flex items-center gap-1 font-mono">
                      <Phone className="w-3.5 h-3.5 text-purple-600" />
                      {artist.phone}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {hasPermission('makeup.edit') && (
                      <button
                        onClick={() => handleEdit(artist)}
                        className="p-1.5 text-slate-500 hover:text-[#582F8E] hover:bg-purple-50 rounded-lg transition-all"
                        title="تعديل"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                    )}
                    {hasPermission('makeup.delete') && (
                      <button
                        onClick={() => handleDelete(artist.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                        title="حذف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Artist Modal */}
      <ArtistModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        artist={selectedArtist}
        onSuccess={() => setModalOpen(false)}
      />
    </div>
  );
};
