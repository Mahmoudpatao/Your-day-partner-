import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { barberStorage } from '../services/barberStorage';
import { storage } from '../../../services/storage';
import { Barber, BarberStatus } from '../types';
import { BarberModal } from '../components/BarberModal';
import { Button } from '../../../components/common/Button';
import {
  Scissors,
  Plus,
  Edit2,
  Trash2,
  Star,
  Phone,
  Mail,
  MapPin,
  Clock,
  Shield,
  Search,
} from 'lucide-react';

export const BarbersListView: React.FC = () => {
  const { currentBusiness, currentBranchId, hasPermission, currentUser } = useAuth();
  const businessId = currentBusiness?.id || 'biz_barber_1';
  const branches = storage.getBranches(businessId);

  const [selectedBranch, setSelectedBranch] = useState(currentBranchId);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [barberToEdit, setBarberToEdit] = useState<Barber | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const barbers = barberStorage.getBarbers(businessId, selectedBranch === 'all' ? undefined : selectedBranch);

  const filteredBarbers = barbers.filter((b) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      b.name.toLowerCase().includes(q) ||
      b.specialties.some((s) => s.toLowerCase().includes(q)) ||
      b.phone.includes(q)
    );
  });

  const handleDelete = (barber: Barber) => {
    if (!window.confirm(`هل أنت متأكد من حذف الحلاق (${barber.name}) من النظام؟`)) {
      return;
    }
    try {
      barberStorage.deleteBarber(barber.id, currentUser?.id);
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      alert(err.message || 'فشل حذف الحلاق.');
    }
  };

  const handleStatusChange = (barberId: string, newStatus: BarberStatus) => {
    try {
      barberStorage.setBarberStatus(barberId, newStatus, currentUser?.id);
      setRefreshKey((k) => k + 1);
    } catch (err: any) {
      alert(err.message || 'فشل تغيير حالة الحلاق.');
    }
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
            <Scissors className="w-6 h-6 text-[#582F8E]" />
            طاقم الحلاقين ومصففي إطلالات العرسان
          </h2>
          <p className="text-xs text-slate-500">
            إدارة مصففي الشعر، كراسي الحلاقة، الصلاحيات، ساعات العمل، ونسب العمولات.
          </p>
        </div>

        {hasPermission('barber.create') && (
          <Button
            variant="primary"
            className="flex items-center gap-2 text-xs font-bold"
            onClick={() => {
              setBarberToEdit(null);
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            إضافة حلاق جديد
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
            placeholder="بحث بالاسم أو التخصص أو الهاتف..."
            className="w-full pl-3 pr-9 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <span className="text-xs text-slate-500 font-semibold whitespace-nowrap">الفرع:</span>
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-[#582F8E]"
          >
            <option value="all">كافة الفروع ({branches.length})</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Barbers Grid */}
      {filteredBarbers.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-[16px] border border-slate-200 text-slate-400 space-y-2">
          <Scissors className="w-10 h-10 mx-auto text-slate-300" />
          <p className="text-sm font-semibold">لا يوجد حلاقين مطابقين لمعايير البحث.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredBarbers.map((barber) => {
            const branch = branches.find((b) => b.id === barber.branchId);

            return (
              <div
                key={barber.id}
                className="bg-white rounded-[16px] border border-slate-200 shadow-sm p-5 space-y-4 hover:border-purple-200 transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  {/* Top: Avatar, Name & Role */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex-shrink-0">
                        <img
                          src={barber.avatarUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80'}
                          alt={barber.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm">{barber.name}</h4>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-purple-50 text-[#582F8E] inline-block mt-0.5">
                          {barber.roleTitle === 'master_barber'
                            ? 'كبير المصممين Master'
                            : barber.roleTitle === 'senior_barber'
                            ? 'حلاق أول Senior'
                            : barber.roleTitle === 'barber'
                            ? 'حلاق محترف Barber'
                            : 'مساعد تجهيز وغسيل'}
                        </span>
                      </div>
                    </div>

                    <span className="text-xs font-bold px-2 py-1 rounded bg-slate-100 text-slate-700">
                      كرسي #{barber.chairNumber || 1}
                    </span>
                  </div>

                  {/* Rating & Branch */}
                  <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                    <div className="flex items-center gap-1 text-amber-600 font-bold">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      <span>{barber.rating}</span>
                      <span className="text-slate-400 font-normal">({barber.reviewCount} تقييم)</span>
                    </div>

                    <div className="flex items-center gap-1 text-slate-600">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      <span>{branch?.name || 'فرع معتمد'}</span>
                    </div>
                  </div>

                  {/* Contact Info */}
                  <div className="space-y-1 text-xs text-slate-600 pt-1 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span dir="ltr">{barber.phone}</span>
                    </div>
                    {barber.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span>{barber.email}</span>
                      </div>
                    )}
                  </div>

                  {/* Working Hours */}
                  {barber.workingHours && (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 bg-slate-50 p-2 rounded-lg">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        ساعات العمل: {barber.workingHours.startTime} - {barber.workingHours.endTime}
                      </span>
                    </div>
                  )}

                  {/* Specialties Tags */}
                  {barber.specialties && barber.specialties.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {barber.specialties.map((s, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] bg-slate-50 text-slate-600 border border-slate-200 px-2 py-0.5 rounded-md"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bottom Actions & Status Controls */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-400">الحالة:</span>
                    <select
                      value={barber.status}
                      onChange={(e) => handleStatusChange(barber.id, e.target.value as BarberStatus)}
                      disabled={!hasPermission('barber.edit')}
                      className={`text-[11px] font-bold rounded px-2 py-1 border focus:outline-none ${
                        barber.status === 'available'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : barber.status === 'busy'
                          ? 'bg-purple-50 text-[#582F8E] border-purple-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      <option value="available">متاح</option>
                      <option value="busy">مشغول</option>
                      <option value="break">استراحة</option>
                      <option value="off_duty">خارج العمل</option>
                      <option value="leave">إجازة</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1">
                    {hasPermission('barber.edit') && (
                      <button
                        onClick={() => {
                          setBarberToEdit(barber);
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#582F8E] hover:bg-purple-50"
                        title="تعديل"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}

                    {hasPermission('barber.delete') && (
                      <button
                        onClick={() => handleDelete(barber)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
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

      {/* Modal */}
      <BarberModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        barber={barberToEdit}
        onSuccess={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
};
