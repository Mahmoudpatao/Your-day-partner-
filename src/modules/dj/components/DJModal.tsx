import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { DJProfile, DJGenre, DJ_GENRE_LABELS } from '../types';
import { djStorage } from '../services/djStorage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';
import { AlertCircle, Users, User, Music2 } from 'lucide-react';

interface DJModalProps {
  isOpen: boolean;
  onClose: () => void;
  djToEdit?: DJProfile | null;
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

export const DJModal: React.FC<DJModalProps> = ({
  isOpen,
  onClose,
  djToEdit,
  onSaved,
}) => {
  const { currentBusiness, currentProvider, currentBranchId, hasPermission } = useAuth();

  const [name, setName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [description, setDescription] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [branchId, setBranchId] = useState('');
  const [genres, setGenres] = useState<DJGenre[]>(['egyptian', 'shaabi', 'pop']);
  const [languages, setLanguages] = useState('العربية, الإنجليزية');
  const [experienceYears, setExperienceYears] = useState('8');
  const [rating, setRating] = useState('4.9');
  const [soundStyle, setSoundStyle] = useState('');
  const [isTeam, setIsTeam] = useState(false);
  const [teamMembersCount, setTeamMembersCount] = useState('3');
  const [hourlyRate, setHourlyRate] = useState('2500');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [active, setActive] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const branches = storage.getBranches(currentBusiness?.id);

  useEffect(() => {
    if (djToEdit) {
      setName(djToEdit.name);
      setDisplayName(djToEdit.displayName);
      setDescription(djToEdit.description);
      setPhone(djToEdit.phone);
      setEmail(djToEdit.email || '');
      setBranchId(djToEdit.branchId);
      setGenres(djToEdit.genres || []);
      setLanguages(djToEdit.languages ? djToEdit.languages.join(', ') : 'العربية');
      setExperienceYears(String(djToEdit.experienceYears || 5));
      setRating(String(djToEdit.rating || 4.9));
      setSoundStyle(djToEdit.soundStyle || '');
      setIsTeam(!!djToEdit.isTeam);
      setTeamMembersCount(String(djToEdit.teamMembersCount || 3));
      setHourlyRate(String(djToEdit.hourlyRate || 2500));
      setInstagramHandle(djToEdit.instagramHandle || '');
      setAvatarUrl(djToEdit.avatarUrl || '');
      setActive(djToEdit.active !== false);
    } else {
      setName('');
      setDisplayName('');
      setDescription('');
      setPhone('+20 ');
      setEmail('');
      setBranchId(currentBranchId !== 'all' ? currentBranchId : (branches[0]?.id || 'br_dj_cairo'));
      setGenres(['egyptian', 'shaabi', 'pop', 'mixed']);
      setLanguages('العربية, الإنجليزية');
      setExperienceYears('7');
      setRating('4.9');
      setSoundStyle('ميكس شامل لكافة أذواق المعازيم وفقرات الحفل');
      setIsTeam(false);
      setTeamMembersCount('3');
      setHourlyRate('2500');
      setInstagramHandle('');
      setAvatarUrl('https://images.unsplash.com/photo-1571266028243-3716f02d2d2e?auto=format&fit=crop&w=400&q=80');
      setActive(true);
    }
    setErrorMsg(null);
  }, [djToEdit, isOpen, currentBranchId, currentBusiness?.id]);

  const toggleGenre = (g: DJGenre) => {
    if (genres.includes(g)) {
      if (genres.length > 1) {
        setGenres(genres.filter((item) => item !== g));
      }
    } else {
      setGenres([...genres, g]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Permission validation
    if (djToEdit ? !hasPermission('dj.edit') : !hasPermission('dj.create')) {
      setErrorMsg(`غير مصرح لك بـ ${djToEdit ? 'تعديل' : 'إضافة'} فنان / فريق دي جي.`);
      return;
    }

    if (!name.trim()) {
      setErrorMsg('يرجى إدخال اسم الفنان أو الفريق بالكامل');
      return;
    }
    if (!phone.trim()) {
      setErrorMsg('يرجى إدخال رقم الهاتف للتواصل');
      return;
    }
    if (genres.length === 0) {
      setErrorMsg('يرجى اختيار نمط موسيقي واحد على الأقل');
      return;
    }

    try {
      const djId = djToEdit?.id || `dj_${Date.now()}`;
      const langArray = languages
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const djData: DJProfile = {
        id: djId,
        providerId: currentProvider?.id || 'prov_egypt_1',
        businessId: currentBusiness?.id || 'biz_dj_1',
        branchId: branchId || branches[0]?.id || 'br_dj_cairo',
        name: name.trim(),
        displayName: displayName.trim() || name.trim(),
        description: description.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        genres,
        languages: langArray.length > 0 ? langArray : ['العربية'],
        experienceYears: Number(experienceYears) || 5,
        rating: Number(rating) || 4.9,
        soundStyle: soundStyle.trim() || undefined,
        isTeam,
        teamMembersCount: isTeam ? Number(teamMembersCount) || 3 : undefined,
        hourlyRate: Number(hourlyRate) || 2500,
        instagramHandle: instagramHandle.trim() || undefined,
        avatarUrl: avatarUrl.trim() || undefined,
        active,
        createdAt: djToEdit?.createdAt || new Date().toISOString(),
      };

      djStorage.saveDJ(djData);
      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء حفظ بيانات الدي جي');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={djToEdit ? 'تعديل بيانات الفنان / فريق الدي جي' : 'إضافة فنان أو طاقم دي جي جديد'}
      subtitle="إدارة الملف الفني، التخصصات الموسيقية، ومعدلات الأداء"
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-[12px] text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="font-semibold">{errorMsg}</span>
          </div>
        )}

        {/* Team or Solo toggle */}
        <div className="flex items-center gap-4 p-3 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0]">
          <span className="font-bold text-[#1E293B]">نوع التسجيل:</span>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="radio"
              name="isTeamRadio"
              checked={!isTeam}
              onChange={() => setIsTeam(false)}
              className="text-[#582F8E] focus:ring-[#582F8E]"
            />
            <User className="w-4 h-4 text-[#582F8E]" />
            <span className="font-medium text-[#1E293B]">فنان دي جي فردي (Solo DJ)</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="radio"
              name="isTeamRadio"
              checked={isTeam}
              onChange={() => setIsTeam(true)}
              className="text-[#582F8E] focus:ring-[#582F8E]"
            />
            <Users className="w-4 h-4 text-[#582F8E]" />
            <span className="font-medium text-[#1E293B]">طاقم / فرقة دي جي متكاملة (DJ Crew)</span>
          </label>
        </div>

        {/* Name & Display Name */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label={isTeam ? 'اسم الفريق / الطاقم الفني *' : 'الاسم الفعلي للفنان *'}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={isTeam ? 'فريق رويال ساوند آند لايت' : 'عمر أحمد كابو'}
            required
          />
          <Input
            label="الاسم المسرحي / الفني (Stage Name)"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="DJ Omar Capo"
          />
        </div>

        {/* Phone, Email, Branch */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="رقم الهاتف (واتساب) *"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            placeholder="+20 101 234 5678"
          />
          <Input
            label="البريد الإلكتروني"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="dj@nagham.eg"
          />
          <Select
            label="الفرع التابع له *"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            options={branches.map((b) => ({ value: b.id, label: b.name }))}
          />
        </div>

        {/* Experience, Hourly Rate, Team Members */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="سنوات الخبرة الاحترافية"
            type="number"
            min="1"
            value={experienceYears}
            onChange={(e) => setExperienceYears(e.target.value)}
          />
          <Input
            label="الأجر الأساسي للساعة (ج.م)"
            type="number"
            min="500"
            step="100"
            value={hourlyRate}
            onChange={(e) => setHourlyRate(e.target.value)}
          />
          {isTeam ? (
            <Input
              label="عدد أفراد الطاقم الفني *"
              type="number"
              min="2"
              max="15"
              value={teamMembersCount}
              onChange={(e) => setTeamMembersCount(e.target.value)}
            />
          ) : (
            <Input
              label="التقييم العام (من 5.0)"
              type="number"
              step="0.1"
              min="1"
              max="5"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
            />
          )}
        </div>

        {/* Musical Genres */}
        <div>
          <label className="block text-xs font-semibold text-[#1E293B] mb-1.5 flex items-center gap-1.5">
            <Music2 className="w-3.5 h-3.5 text-[#582F8E]" />
            <span>الأنماط والألوان الموسيقية المتخصصة * (اختر ما يناسب الفنان)</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 p-2.5 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0]">
            {ALL_GENRES.map((g) => {
              const isSelected = genres.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggleGenre(g)}
                  className={`px-2.5 py-1.5 rounded-[8px] text-[11px] font-semibold text-start transition-all cursor-pointer border ${
                    isSelected
                      ? 'bg-[#582F8E] text-white border-transparent shadow-xs'
                      : 'bg-white text-[#475569] border-[#E2E8F0] hover:bg-purple-50'
                  }`}
                >
                  {DJ_GENRE_LABELS[g]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sound style and Languages */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="أسلوب وطابع الموسيقى (Sound Style)"
            value={soundStyle}
            onChange={(e) => setSoundStyle(e.target.value)}
            placeholder="مهرجانات وإلكترونيك ميكس وإيقاعات حماسية"
          />
          <Input
            label="اللغات التي يتحدث بها"
            value={languages}
            onChange={(e) => setLanguages(e.target.value)}
            placeholder="العربية, الإنجليزية, الفرنسية"
          />
        </div>

        {/* Instagram and Avatar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="حساب إنستغرام (@handle)"
            value={instagramHandle}
            onChange={(e) => setInstagramHandle(e.target.value)}
            placeholder="@dj_handle"
          />
          <Input
            label="رابط صورة الملف الشخصي (Avatar URL)"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="https://..."
          />
        </div>

        {/* Bio / Description */}
        <Textarea
          label="نبذة تعريفية وسجل الحفلات"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="نبذة عن خبرة الدي جي في حفلات الزفاف الفاخرة، الفنادق، ومهرجانات الموسيقى..."
        />

        {/* Active Toggle */}
        <div className="flex items-center justify-between p-3 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0]">
          <div>
            <span className="font-bold text-[#1E293B] block">حالة التوفر والنشاط</span>
            <span className="text-[11px] text-[#64748B]">
              تفعيل هذا الخيار يتيح إدراج الفنان ضمن الحجوزات وتقويم المواعيد
            </span>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#582F8E]"></div>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {djToEdit ? 'حفظ التعديلات' : 'إضافة الدي جي'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
