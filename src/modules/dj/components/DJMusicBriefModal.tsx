import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { DJMusicBrief, MusicLanguage, TempoPreference } from '../types/v2';
import { DJGenre, DJ_GENRE_LABELS } from '../types';
import { djV2Storage } from '../services/djV2Storage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { Music, Plus, Trash2, Heart, Volume2, Sparkles, Mic } from 'lucide-react';

interface DJMusicBriefModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookingId: string;
  onSaved: () => void;
}

export const DJMusicBriefModal: React.FC<DJMusicBriefModalProps> = ({
  isOpen,
  onClose,
  bookingId,
  onSaved,
}) => {
  const { currentBusiness, currentBranchId } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const existingBrief = djV2Storage.getMusicBriefByBookingId(bookingId);
  const booking = storage.getBookingById(bookingId);

  const [musicLanguages, setMusicLanguages] = useState<MusicLanguage[]>(['arabic', 'egyptian', 'mixed']);
  const [selectedStyles, setSelectedStyles] = useState<DJGenre[]>(['arabic', 'pop', 'egyptian']);
  const [mustPlayList, setMustPlayList] = useState<string[]>([]);
  const [newMustPlay, setNewMustPlay] = useState('');
  const [doNotPlayList, setDoNotPlayList] = useState<string[]>([]);
  const [newDoNotPlay, setNewDoNotPlay] = useState('');

  // Moments
  const [brideEntranceSong, setBrideEntranceSong] = useState('');
  const [groomEntranceSong, setGroomEntranceSong] = useState('');
  const [firstDanceSong, setFirstDanceSong] = useState('');
  const [cakeCuttingSong, setCakeCuttingSong] = useState('');
  const [bouquetTossSong, setBouquetTossSong] = useState('');
  const [dinnerMusicGenre, setDinnerMusicGenre] = useState('');
  const [atmosphereMood, setAtmosphereMood] = useState('حفل زفاف ملكي راقي مبهج');
  const [preferredTempo, setPreferredTempo] = useState<TempoPreference>('high_energy');
  const [culturalPreferences, setCulturalPreferences] = useState('');

  // MC & Sound
  const [mcNeeded, setMcNeeded] = useState(true);
  const [mcLanguage, setMcLanguage] = useState<'arabic' | 'english' | 'bilingual'>('bilingual');
  const [wirelessMicsCount, setWirelessMicsCount] = useState('4');
  const [soundCutoffTime, setSoundCutoffTime] = useState('02:00');
  const [noiseRestrictionsNotes, setNoiseRestrictionsNotes] = useState('');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      if (existingBrief) {
        setMusicLanguages(existingBrief.musicLanguages || ['arabic', 'egyptian', 'mixed']);
        setSelectedStyles(existingBrief.musicStyles || ['arabic', 'pop']);
        setMustPlayList(existingBrief.mustPlayList || []);
        setDoNotPlayList(existingBrief.doNotPlayList || []);
        setBrideEntranceSong(existingBrief.moments?.brideEntranceSong || '');
        setGroomEntranceSong(existingBrief.moments?.groomEntranceSong || '');
        setFirstDanceSong(existingBrief.moments?.firstDanceSong || '');
        setCakeCuttingSong(existingBrief.moments?.cakeCuttingSong || '');
        setBouquetTossSong(existingBrief.moments?.bouquetTossSong || '');
        setDinnerMusicGenre(existingBrief.moments?.dinnerMusicGenre || '');
        setAtmosphereMood(existingBrief.atmosphereMood || '');
        setPreferredTempo(existingBrief.preferredTempo || 'high_energy');
        setCulturalPreferences(existingBrief.culturalPreferences || '');
        setMcNeeded(!!existingBrief.mcRequirements?.needed);
        setMcLanguage(existingBrief.mcRequirements?.preferredLanguage || 'bilingual');
        setWirelessMicsCount(String(existingBrief.microphoneRequirements?.wirelessMicsCount || 4));
        setSoundCutoffTime(existingBrief.venueNoiseRestrictions?.soundCutoffTime || '02:00');
        setNoiseRestrictionsNotes(existingBrief.venueNoiseRestrictions?.restrictionsNotes || '');
      } else if (booking?.djDetails?.songRequests) {
        const sr = booking.djDetails.songRequests;
        setFirstDanceSong(sr.firstDanceSong || '');
        setBrideEntranceSong(sr.entranceSong || '');
        setCakeCuttingSong(sr.cakeSong || '');
        setMustPlayList(sr.requestedSongs || []);
        setDoNotPlayList(sr.doNotPlaySongs || []);
        if (sr.preferredGenres) setSelectedStyles(sr.preferredGenres);
      }
    }
  }, [isOpen, bookingId, existingBrief]);

  const handleAddMustPlay = () => {
    if (newMustPlay.trim() && !mustPlayList.includes(newMustPlay.trim())) {
      setMustPlayList([...mustPlayList, newMustPlay.trim()]);
      setNewMustPlay('');
    }
  };

  const handleRemoveMustPlay = (idx: number) => {
    setMustPlayList(mustPlayList.filter((_, i) => i !== idx));
  };

  const handleAddDoNotPlay = () => {
    if (newDoNotPlay.trim() && !doNotPlayList.includes(newDoNotPlay.trim())) {
      setDoNotPlayList([...doNotPlayList, newDoNotPlay.trim()]);
      setNewDoNotPlay('');
    }
  };

  const handleRemoveDoNotPlay = (idx: number) => {
    setDoNotPlayList(doNotPlayList.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentBusiness?.id) {
      setErrorMsg('سياق المنشأة غير متوفر.');
      return;
    }

    try {
      const cleanBrief: DJMusicBrief = {
        id: existingBrief?.id || `brief_dj_${Date.now()}`,
        bookingId,
        businessId: currentBusiness.id,
        branchId: branchId || currentBranchId,
        musicLanguages,
        musicStyles: selectedStyles,
        mustPlayList,
        doNotPlayList,
        specialRequests: [],
        moments: {
          brideEntranceSong: brideEntranceSong.trim() || undefined,
          groomEntranceSong: groomEntranceSong.trim() || undefined,
          firstDanceSong: firstDanceSong.trim() || undefined,
          cakeCuttingSong: cakeCuttingSong.trim() || undefined,
          bouquetTossSong: bouquetTossSong.trim() || undefined,
          dinnerMusicGenre: dinnerMusicGenre.trim() || undefined,
        },
        atmosphereMood: atmosphereMood.trim(),
        preferredTempo,
        culturalPreferences: culturalPreferences.trim() || undefined,
        mcRequirements: {
          needed: mcNeeded,
          preferredLanguage: mcLanguage,
        },
        microphoneRequirements: {
          wirelessMicsCount: Number(wirelessMicsCount) || 2,
          standNeeded: true,
        },
        venueNoiseRestrictions: {
          soundCutoffTime,
          restrictionsNotes: noiseRestrictionsNotes.trim() || undefined,
        },
        createdAt: existingBrief?.createdAt || new Date().toISOString(),
      };

      djV2Storage.saveMusicBrief(cleanBrief);
      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء حفظ بريف الموسيقى.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`بريف الأغاني والموسيقى والهايب الرسمي - [${booking?.bookingNumber || bookingId}]`}
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs text-[#1E293B]">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 font-semibold">
            {errorMsg}
          </div>
        )}

        {/* Section 1: Event Moments */}
        <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl space-y-3">
          <h4 className="font-bold text-[#582F8E] flex items-center gap-1.5 text-xs">
            <Heart className="w-4 h-4 text-[#582F8E]" />
            <span>لحظات الفرح الرئيسية (Special Wedding Moments)</span>
          </h4>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="أغنية زفة العروسة (Bride Entrance)"
              value={brideEntranceSong}
              onChange={(e) => setBrideEntranceSong(e.target.value)}
              placeholder="مثال: زفة أسطورية - حسين الجسمي"
            />
            <Input
              label="أغنية دخلة العريس (Groom Entrance)"
              value={groomEntranceSong}
              onChange={(e) => setGroomEntranceSong(e.target.value)}
              placeholder="مثال: دخلة ملوكي حماسية"
            />
            <Input
              label="الرقصة الأولى - سلو (First Dance) *"
              value={firstDanceSong}
              onChange={(e) => setFirstDanceSong(e.target.value)}
              placeholder="مثال: من أول دقيقة - إليسا وسعد لمجرد"
              required
            />
            <Input
              label="أغنية تقطيع التورتة (Cake Cutting)"
              value={cakeCuttingSong}
              onChange={(e) => setCakeCuttingSong(e.target.value)}
              placeholder="مثال: شو حلو - زياد برجي"
            />
            <Input
              label="أغنية رمي البوكيه (Bouquet Toss)"
              value={bouquetTossSong}
              onChange={(e) => setBouquetTossSong(e.target.value)}
              placeholder="مثال: Single Ladies - Beyoncé"
            />
            <Input
              label="موسيقى فقرة العشاء والبوفيه"
              value={dinnerMusicGenre}
              onChange={(e) => setDinnerMusicGenre(e.target.value)}
              placeholder="مثال: Smooth Jazz / French Lounge"
            />
          </div>
        </div>

        {/* Section 2: Must Play & Do Not Play */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-xl space-y-2">
            <h5 className="font-bold text-emerald-800 flex items-center justify-between">
              <span>أغاني أساسية لا بد من تشغيلها (Must Play)</span>
              <span className="text-[10px] bg-emerald-100 px-2 py-0.5 rounded-full">{mustPlayList.length}</span>
            </h5>
            <div className="flex gap-1.5">
              <Input
                value={newMustPlay}
                onChange={(e) => setNewMustPlay(e.target.value)}
                placeholder="اسم الأغنية والمطرب"
                className="bg-white"
              />
              <Button type="button" variant="outline" size="sm" onClick={handleAddMustPlay}>
                <Plus className="w-3.5 h-3.5" />
              </Button>
            </div>
            <div className="max-h-28 overflow-y-auto space-y-1">
              {mustPlayList.map((song, i) => (
                <div key={i} className="flex items-center justify-between p-1.5 bg-white rounded border border-emerald-100 text-[11px]">
                  <span>{song}</span>
                  <button type="button" onClick={() => handleRemoveMustPlay(i)} className="text-rose-500 hover:text-rose-700">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 bg-rose-50/60 border border-rose-200 rounded-xl space-y-2">
            <h5 className="font-bold text-rose-800 flex items-center justify-between">
              <span>القائمة الممنوعة قطيعاً (Do Not Play)</span>
              <span className="text-[10px] bg-rose-100 px-2 py-0.5 rounded-full">{doNotPlayList.length}</span>
            </h5>
            <div className="flex gap-1.5">
              <Input
                value={newDoNotPlay}
                onChange={(e) => setNewDoNotPlay(e.target.value)}
                placeholder="مهرجانات معينة، مطربين محددين..."
                className="bg-white"
              />
              <Button type="button" variant="outline" size="sm" onClick={handleAddDoNotPlay}>
                <Plus className="w-3.5 h-3.5" />
              </Button>
            </div>
            <div className="max-h-28 overflow-y-auto space-y-1">
              {doNotPlayList.map((song, i) => (
                <div key={i} className="flex items-center justify-between p-1.5 bg-white rounded border border-rose-100 text-[11px]">
                  <span>{song}</span>
                  <button type="button" onClick={() => handleRemoveDoNotPlay(i)} className="text-rose-500 hover:text-rose-700">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Section 3: Atmosphere, MC & Noise Restrictions */}
        <div className="grid grid-cols-3 gap-3">
          <Input
            label="الأجواء العامة للحفل"
            value={atmosphereMood}
            onChange={(e) => setAtmosphereMood(e.target.value)}
            placeholder="مثال: كلاسيكي راقي في البداية ثم شعبي شبابي صاخب"
          />
          <Select
            label="إيقاع وتيمبو الحفلة *"
            value={preferredTempo}
            onChange={(e) => setPreferredTempo(e.target.value as TempoPreference)}
            options={[
              { value: 'slow', label: 'هادئ ورومانسي (Slow Tempo)' },
              { value: 'medium', label: 'معتدل ومتوازن (Medium Tempo)' },
              { value: 'upbeat', label: 'حماسي وراقص (Upbeat)' },
              { value: 'high_energy', label: 'أعلى طاقة وإيقاع سريع (High Energy)' },
              { value: 'progressive', label: 'تصاعدي يبدأ هادئاً ويشتعل تدريجياً' },
            ]}
          />
          <Input
            label="موعد إيقاف الصوت بالقاعة"
            type="time"
            value={soundCutoffTime}
            onChange={(e) => setSoundCutoffTime(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            حفظ البريف الموسيقي وتحديث العقد
          </Button>
        </div>
      </form>
    </Modal>
  );
};
