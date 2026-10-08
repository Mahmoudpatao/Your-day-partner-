import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { Booking } from '../../../types';
import { DJSongRequests, DJGenre, DJ_GENRE_LABELS } from '../types';
import { djStorage } from '../services/djStorage';
import { useAuth } from '../../../context/AuthContext';
import { Music, Plus, Trash2, Ban, Disc, AlertCircle, Heart } from 'lucide-react';

interface SongRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  booking: Booking | null;
  onSaved: () => void;
}

const ALL_GENRES: DJGenre[] = [
  'arabic',
  'egyptian',
  'shaabi',
  'mahraganat',
  'pop',
  'international',
  'house',
  'edm',
  'rnb',
  'oldies',
  'mixed',
];

export const SongRequestModal: React.FC<SongRequestModalProps> = ({
  isOpen,
  onClose,
  booking,
  onSaved,
}) => {
  const { hasPermission } = useAuth();

  const [entranceSong, setEntranceSong] = useState('');
  const [brideEntranceSong, setBrideEntranceSong] = useState('');
  const [groomEntranceSong, setGroomEntranceSong] = useState('');
  const [firstDanceSong, setFirstDanceSong] = useState('');
  const [cakeSong, setCakeSong] = useState('');
  const [requestedSongs, setRequestedSongs] = useState<string[]>([]);
  const [doNotPlaySongs, setDoNotPlaySongs] = useState<string[]>([]);
  const [preferredGenres, setPreferredGenres] = useState<DJGenre[]>([]);
  const [notes, setNotes] = useState('');
  const [newRequestInput, setNewRequestInput] = useState('');
  const [newDoNotPlayInput, setNewDoNotPlayInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (booking?.djDetails?.songRequests) {
      const sr = booking.djDetails.songRequests;
      setEntranceSong(sr.entranceSong || '');
      setBrideEntranceSong(sr.brideEntranceSong || '');
      setGroomEntranceSong(sr.groomEntranceSong || '');
      setFirstDanceSong(sr.firstDanceSong || '');
      setCakeSong(sr.cakeSong || '');
      setRequestedSongs(sr.requestedSongs || []);
      setDoNotPlaySongs(sr.doNotPlaySongs || []);
      setPreferredGenres(sr.preferredGenres || []);
      setNotes(sr.notes || '');
    } else {
      setEntranceSong('');
      setBrideEntranceSong('');
      setGroomEntranceSong('');
      setFirstDanceSong('');
      setCakeSong('');
      setRequestedSongs([]);
      setDoNotPlaySongs([]);
      setPreferredGenres(['arabic', 'egyptian', 'pop']);
      setNotes('');
    }
    setErrorMsg(null);
  }, [booking, isOpen]);

  const toggleGenre = (g: DJGenre) => {
    if (preferredGenres.includes(g)) {
      setPreferredGenres(preferredGenres.filter((item) => item !== g));
    } else {
      setPreferredGenres([...preferredGenres, g]);
    }
  };

  const handleAddRequested = () => {
    if (newRequestInput.trim()) {
      setRequestedSongs([...requestedSongs, newRequestInput.trim()]);
      setNewRequestInput('');
    }
  };

  const handleRemoveRequested = (idx: number) => {
    setRequestedSongs(requestedSongs.filter((_, i) => i !== idx));
  };

  const handleAddDoNotPlay = () => {
    if (newDoNotPlayInput.trim()) {
      setDoNotPlaySongs([...doNotPlaySongs, newDoNotPlayInput.trim()]);
      setNewDoNotPlayInput('');
    }
  };

  const handleRemoveDoNotPlay = (idx: number) => {
    setDoNotPlaySongs(doNotPlaySongs.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;

    if (!hasPermission('dj.manage_song_requests')) {
      setErrorMsg('غير مصرح لك بتعديل قوائم الأغاني (صلاحية dj.manage_song_requests مطلوبة).');
      return;
    }

    try {
      const updatedReqs: DJSongRequests = {
        entranceSong: entranceSong.trim() || undefined,
        brideEntranceSong: brideEntranceSong.trim() || undefined,
        groomEntranceSong: groomEntranceSong.trim() || undefined,
        firstDanceSong: firstDanceSong.trim() || undefined,
        cakeSong: cakeSong.trim() || undefined,
        requestedSongs,
        doNotPlaySongs,
        preferredGenres,
        notes: notes.trim() || undefined,
      };

      djStorage.updateBookingSongRequests(booking.id, updatedReqs);
      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء حفظ قوائم الأغاني');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="قوائم الأغاني ورغبات العرسان والزفات"
      subtitle={`تخصيص البرنامج الموسيقي للعقد رقم [${booking?.bookingNumber || ''}]`}
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-[12px] text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="font-semibold">{errorMsg}</span>
          </div>
        )}

        {/* Special Moments Songs */}
        <div className="p-3.5 bg-gradient-to-r from-purple-50/50 to-white rounded-[14px] border border-purple-200/70 space-y-3">
          <div className="flex items-center gap-2 text-[#582F8E] font-bold">
            <Heart className="w-4 h-4" />
            <span>أغاني اللحظات المفصلية والزفات الملكية</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="أغنية رقصة السلو الأولى (First Dance) *"
              value={firstDanceSong}
              onChange={(e) => setFirstDanceSong(e.target.value)}
              placeholder="من أول دقيقة - إليسا وسعد لمجرد"
            />
            <Input
              label="أغنية زفة الدخول الرئيسية *"
              value={entranceSong}
              onChange={(e) => setEntranceSong(e.target.value)}
              placeholder="طلة عروس - حسين الجسمي"
            />
            <Input
              label="زفة دخول العروس الخاصة"
              value={brideEntranceSong}
              onChange={(e) => setBrideEntranceSong(e.target.value)}
              placeholder="زفة أقبلي يا نور عيني"
            />
            <Input
              label="زفة دخول العريس وأصدقائه"
              value={groomEntranceSong}
              onChange={(e) => setGroomEntranceSong(e.target.value)}
              placeholder="دقوا المزاهر / زفة صعيدي"
            />
            <div className="sm:col-span-2">
              <Input
                label="أغنية تقطيع تورتة الزفاف (Cake Cutting Song)"
                value={cakeSong}
                onChange={(e) => setCakeSong(e.target.value)}
                placeholder="مبروك يا عرايسنا - رامي عياش"
              />
            </div>
          </div>
        </div>

        {/* Requested Songs Playlist */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
              <Disc className="w-4 h-4 text-[#582F8E]" />
              <span>أغاني مطلوبة بالاسم من العرسان ({requestedSongs.length})</span>
            </label>
            <span className="text-[11px] text-[#64748B]">سيتم تشغيلها خلال الحفل</span>
          </div>

          <div className="space-y-1.5 max-h-32 overflow-y-auto p-2 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0]">
            {requestedSongs.length === 0 ? (
              <p className="text-[11px] text-[#94A3B8] text-center py-2">لا توجد طلبات أغاني مسبقة مسجلة</p>
            ) : (
              requestedSongs.map((song, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#E2E8F0]"
                >
                  <span className="font-semibold text-[#1E293B]">{song}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveRequested(idx)}
                    className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="flex items-center gap-2">
            <Input
              value={newRequestInput}
              onChange={(e) => setNewRequestInput(e.target.value)}
              placeholder="اكتب اسم الأغنية والفنان (مثال: سطلانة - عبد الباسط حمودة)..."
            />
            <Button type="button" variant="outline" onClick={handleAddRequested} className="shrink-0">
              <Plus className="w-4 h-4" />
              <span>إضافة</span>
            </Button>
          </div>
        </div>

        {/* Do Not Play List */}
        <div className="space-y-2 pt-2 border-t border-[#E2E8F0]">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-rose-700 flex items-center gap-1.5">
              <Ban className="w-4 h-4 text-rose-600" />
              <span>قائمة الممنوعات نهائياً (Do Not Play List) - ({doNotPlaySongs.length})</span>
            </label>
            <span className="text-[11px] text-rose-600/80">ممنوع تشغيلها بطلب العروسين</span>
          </div>

          <div className="space-y-1.5 max-h-28 overflow-y-auto p-2 bg-rose-50/40 rounded-[10px] border border-rose-200">
            {doNotPlaySongs.length === 0 ? (
              <p className="text-[11px] text-rose-400 text-center py-2">لا توجد أغانٍ ممنوعة مسجلة</p>
            ) : (
              doNotPlaySongs.map((song, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2 rounded-lg bg-white border border-rose-200"
                >
                  <span className="font-semibold text-rose-900">{song}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveDoNotPlay(idx)}
                    className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="flex items-center gap-2">
            <Input
              value={newDoNotPlayInput}
              onChange={(e) => setNewDoNotPlayInput(e.target.value)}
              placeholder="اكتب اسم الأغنية أو النمط الممنوع..."
            />
            <Button
              type="button"
              variant="outline"
              onClick={handleAddDoNotPlay}
              className="shrink-0 text-rose-700 hover:bg-rose-50"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة للممنوعات</span>
            </Button>
          </div>
        </div>

        {/* Preferred Genres */}
        <div>
          <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
            الأنماط المفضلة للحفل
          </label>
          <div className="flex flex-wrap gap-1.5 p-2 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0]">
            {ALL_GENRES.map((g) => {
              const isSelected = preferredGenres.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggleGenre(g)}
                  className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer transition-colors border ${
                    isSelected
                      ? 'bg-[#582F8E] text-white border-transparent'
                      : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-purple-50'
                  }`}
                >
                  {DJ_GENRE_LABELS[g]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Special Instructions */}
        <Textarea
          label="تعليمات خاصة وتوجيهات لطاقم الدي جي"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="مثال: ضبط مستوى الصوت أثناء العشاء، عدم تشغيل مهرجانات في أول ساعتين..."
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            حفظ قوائم الأغاني
          </Button>
        </div>
      </form>
    </Modal>
  );
};
