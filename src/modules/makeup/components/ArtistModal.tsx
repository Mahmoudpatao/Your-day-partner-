import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { MakeupArtist, ArtistRole, ArtistStatus } from '../types';
import { makeupStorage } from '../services/makeupStorage';
import { useAuth } from '../../../context/AuthContext';
import { storage } from '../../../services/storage';

interface ArtistModalProps {
  isOpen: boolean;
  onClose: () => void;
  artist?: MakeupArtist | null;
  onSuccess: () => void;
}

export const ArtistModal: React.FC<ArtistModalProps> = ({
  isOpen,
  onClose,
  artist,
  onSuccess,
}) => {
  const { currentBusiness, currentBranchId, currentUser } = useAuth();
  const branches = storage.getBranches(currentBusiness?.id);

  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState<ArtistRole>('senior_artist');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [branchId, setBranchId] = useState('');
  const [experienceYears, setExperienceYears] = useState('6');
  const [rating, setRating] = useState('4.9');
  const [status, setStatus] = useState<ArtistStatus>('available');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [specialtiesText, setSpecialtiesText] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (artist) {
      setName(artist.name);
      setRoleTitle(artist.roleTitle);
      setPhone(artist.phone);
      setEmail(artist.email);
      setBranchId(artist.branchId || (branches[0]?.id || ''));
      setExperienceYears(String(artist.experienceYears));
      setRating(String(artist.rating));
      setStatus(artist.status);
      setInstagramHandle(artist.instagramHandle || '');
      setSpecialtiesText((artist.specialties || []).join('، '));
      setBio(artist.bio || '');
      setAvatarUrl(artist.avatarUrl || '');
    } else {
      setName('');
      setRoleTitle('senior_artist');
      setPhone('+20 1');
      setEmail('');
      setBranchId(currentBranchId !== 'all' ? currentBranchId : (branches[0]?.id || ''));
      setExperienceYears('5');
      setRating('4.8');
      setStatus('available');
      setInstagramHandle('@');
      setSpecialtiesText('عرايس ملكي، سوفت جلام، رموش 3D');
      setBio('');
      setAvatarUrl('https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80');
    }
    setError(null);
  }, [artist, isOpen, branches, currentBranchId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      if (!name.trim() || !phone.trim()) {
        setError('يرجى إدخال اسم خبيرة التجميل ورقم الهاتف.');
        return;
      }

      const specialties = specialtiesText
        .split(/[،,]/)
        .map((s) => s.trim())
        .filter(Boolean);

      const resolvedBusinessId = currentBusiness?.id || artist?.businessId || '';
      const resolvedProviderId = artist?.providerId || currentBusiness?.providerId || '';
      const resolvedBranchId = branchId || branches[0]?.id || '';

      if (!resolvedBusinessId || !resolvedProviderId) {
        setError('تعذر تحديد سياق النشاط أو المزود.');
        return;
      }

      const artistData: MakeupArtist = {
        id: artist ? artist.id : `art_${Date.now()}`,
        providerId: resolvedProviderId,
        businessId: resolvedBusinessId,
        branchId: resolvedBranchId,
        name: name.trim(),
        roleTitle,
        phone: phone.trim(),
        email: email.trim() || `${name.trim().toLowerCase().replace(/\s+/g, '.')}@laylatelomr.eg`,
        bio: bio.trim() || undefined,
        specialties: specialties.length > 0 ? specialties : ['ميكب عرايس'],
        instagramHandle: instagramHandle.trim() || undefined,
        experienceYears: Math.max(0, parseInt(experienceYears) || 0),
        rating: Math.min(5, Math.max(1, parseFloat(rating) || 5)),
        avatarUrl: avatarUrl.trim() || undefined,
        active: status !== 'off_duty',
        status,
        createdAt: artist?.createdAt || new Date().toISOString(),
      };

      makeupStorage.saveArtist(artistData, currentUser?.id);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء حفظ بيانات خبيرة التجميل');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={artist ? 'تعديل ملف خبيرة التجميل' : 'إضافة خبيرة تجميل / مساعدة جديدة للطاقم'}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="اسم خبيرة التجميل / المساعدة *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: نور الهدى الشريف"
            required
          />

          <Select
            label="الدور الوظيفي في الفريق *"
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value as ArtistRole)}
            options={[
              { value: 'lead_artist', label: 'خبيرة تجميل رئيسية (Lead Makeup Artist)' },
              { value: 'senior_artist', label: 'خبيرة تجميل أولى (Senior Artist)' },
              { value: 'artist', label: 'خبيرة تجميل ومصففة شعر (Makeup & Hair Artist)' },
              { value: 'assistant', label: 'مساعدة تجهيز وبشرة (Bridal Assistant)' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="رقم الهاتف والتواصل *"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+20 100 000 0000"
            required
          />

          <Input
            label="البريد الإلكتروني"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="artist@laylatelomr.eg"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Select
            label="الفرع المخصص *"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            options={branches.map((b) => ({ value: b.id, label: b.name }))}
          />

          <Select
            label="الحالة الحالية *"
            value={status}
            onChange={(e) => setStatus(e.target.value as ArtistStatus)}
            options={[
              { value: 'available', label: 'متاحة للجدولة (Available)' },
              { value: 'busy', label: 'مشغولة بجلسة (Busy)' },
              { value: 'off_duty', label: 'خارج أوقات العمل (Off Duty)' },
              { value: 'leave', label: 'إجازة رسمية (On Leave)' },
            ]}
          />

          <Input
            label="سنوات الخبرة"
            type="number"
            min="0"
            value={experienceYears}
            onChange={(e) => setExperienceYears(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="حساب انستجرام (Portfolio Handle)"
            value={instagramHandle}
            onChange={(e) => setInstagramHandle(e.target.value)}
            placeholder="@artist_bridal_glam"
          />

          <Input
            label="رابط الصورة الشخصية"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="https://..."
          />
        </div>

        <Input
          label="التخصصات والستايلات (مفصولة بفاصلة)"
          value={specialtiesText}
          onChange={(e) => setSpecialtiesText(e.target.value)}
          placeholder="عرايس ملكي، سوفت جلام، لفات حجاب، تركيب رموش 3D"
        />

        <Textarea
          label="نبذة تعريفية (Bio)"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          rows={3}
          placeholder="نبذة عن خبرات خبيرة التجميل والشهادات والدورات..."
        />

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button type="button" variant="ghost" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {artist ? 'تحديث البيانات' : 'إضافة للفريق'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
