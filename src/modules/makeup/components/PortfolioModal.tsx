import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { MakeupPortfolioItem } from '../types';
import { makeupStorage } from '../services/makeupStorage';
import { useAuth } from '../../../context/AuthContext';

interface PortfolioModalProps {
  isOpen: boolean;
  onClose: () => void;
  item?: MakeupPortfolioItem | null;
  onSuccess: () => void;
}

export const PortfolioModal: React.FC<PortfolioModalProps> = ({
  isOpen,
  onClose,
  item,
  onSuccess,
}) => {
  const { currentBusiness, currentUser } = useAuth();
  const artists = makeupStorage.getArtists(currentBusiness?.id);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<'bridal' | 'engagement' | 'veiled' | 'natural_glam' | 'bold_glam' | 'hair'>('bridal');
  const [artistId, setArtistId] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [beforeAfterUrl, setBeforeAfterUrl] = useState('');
  const [description, setDescription] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (item) {
      setTitle(item.title);
      setCategory(item.category);
      setArtistId(item.artistId || '');
      setImageUrl(item.imageUrl);
      setBeforeAfterUrl(item.beforeAfterUrl || '');
      setDescription(item.description || '');
      setTagsText((item.tags || []).join('، '));
      setIsFeatured(item.isFeatured);
    } else {
      setTitle('');
      setCategory('bridal');
      setArtistId(artists[0]?.id || '');
      setImageUrl('https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=800&q=80');
      setBeforeAfterUrl('');
      setDescription('');
      setTagsText('عرايس، ملكي، نيود');
      setIsFeatured(true);
    }
    setError(null);
  }, [item, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      if (!title.trim() || !imageUrl.trim()) {
        setError('يرجى إدخال عنوان الإطلالة ورابط الصورة.');
        return;
      }

      const tags = tagsText
        .split(/[،,]/)
        .map((t) => t.trim())
        .filter(Boolean);

      const resolvedBusinessId = currentBusiness?.id || item?.businessId || '';
      const resolvedProviderId = item?.providerId || currentBusiness?.providerId || '';

      if (!resolvedBusinessId || !resolvedProviderId) {
        setError('تعذر تحديد سياق النشاط أو المزود.');
        return;
      }

      const portfolioData: MakeupPortfolioItem = {
        id: item ? item.id : `port_${Date.now()}`,
        providerId: resolvedProviderId,
        businessId: resolvedBusinessId,
        artistId: artistId || undefined,
        title: title.trim(),
        category,
        imageUrl: imageUrl.trim(),
        beforeAfterUrl: beforeAfterUrl.trim() || undefined,
        description: description.trim() || undefined,
        tags: tags.length > 0 ? tags : ['ميكب عرايس'],
        isFeatured,
        createdAt: item?.createdAt || new Date().toISOString(),
      };

      makeupStorage.savePortfolioItem(portfolioData, currentUser?.id);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء حفظ الإطلالة في المعرض');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={item ? 'تعديل إطلالة المعرض' : 'إضافة إطلالة جديدة لمعرض الأعمال (Lookbook)'}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
            {error}
          </div>
        )}

        <Input
          label="عنوان الإطلالة أو جلسة التصوير *"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="مثال: ميكب زفاف ملكي - عروس قصر البارون"
          required
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Select
            label="تصنيف اللوك *"
            value={category}
            onChange={(e) => setCategory(e.target.value as any)}
            options={[
              { value: 'bridal', label: 'ميكب عرايس ملكي (Royal Bridal)' },
              { value: 'veiled', label: 'عرايس محجبات (Veiled Bridal)' },
              { value: 'natural_glam', label: 'سوفت جلام وناعم (Soft / Natural Glam)' },
              { value: 'bold_glam', label: 'هوليوود وجريء (Hollywood / Bold Glam)' },
              { value: 'engagement', label: 'خطوبة وكتب كتاب (Engagement)' },
              { value: 'hair', label: 'تسريحات شعر وتيجان (Bridal Hair)' },
            ]}
          />

          <Select
            label="خبيرة التجميل المنفذة"
            value={artistId}
            onChange={(e) => setArtistId(e.target.value)}
            options={[
              { value: '', label: 'بدون تحديد (طاقم الصالون العام)' },
              ...artists.map((a) => ({ value: a.id, label: `${a.name} (${a.roleTitle})` })),
            ]}
          />
        </div>

        <Input
          label="رابط صورة الإطلالة الرئيسية *"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="https://images.unsplash.com/..."
          required
        />

        <Input
          label="رابط صورة قبل / بعد (Before & After - اختياري)"
          value={beforeAfterUrl}
          onChange={(e) => setBeforeAfterUrl(e.target.value)}
          placeholder="https://images.unsplash.com/..."
        />

        <Input
          label="الوسوم والكلمات المفتاحية (مفصولة بفاصلة)"
          value={tagsText}
          onChange={(e) => setTagsText(e.target.value)}
          placeholder="عرايس، ملكي، نيود، روج مات، طرحة تل"
        />

        <Textarea
          label="وصف اللوك والمنتجات المستخدمة"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          placeholder="تفاصيل الميكب، الإضاءة، والماركات البارزة..."
        />

        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-700 cursor-pointer flex items-center gap-2">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="w-4 h-4 rounded text-[#582F8E] focus:ring-[#582F8E]"
            />
            تمييز هذه الإطلالة في الواجهة الرئيسية للكتالوج (Featured in Lookbook)
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button type="button" variant="ghost" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {item ? 'حفظ التعديلات' : 'نشر الإطلالة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
