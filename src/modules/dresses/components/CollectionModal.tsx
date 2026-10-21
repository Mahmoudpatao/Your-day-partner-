import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { DressCollection } from '../types';
import { dressStorage } from '../services/dressStorage';
import { useAuth } from '../../../context/AuthContext';

interface CollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  collectionToEdit?: DressCollection | null;
  onSaved: () => void;
}

export const CollectionModal: React.FC<CollectionModalProps> = ({
  isOpen,
  onClose,
  collectionToEdit,
  onSaved,
}) => {
  const { currentBusiness, hasPermission } = useAuth();
  const [errorMsg, setErrorMsg] = useState('');

  const [name, setName] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [seasonYear, setSeasonYear] = useState('');
  const [designer, setDesigner] = useState('');
  const [description, setDescription] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [tags, setTags] = useState('');

  useEffect(() => {
    if (collectionToEdit) {
      setName(collectionToEdit.name);
      setNameEn(collectionToEdit.nameEn || '');
      setSeasonYear(collectionToEdit.seasonYear);
      setDesigner(collectionToEdit.designer || '');
      setDescription(collectionToEdit.description);
      setCoverImage(collectionToEdit.coverImage);
      setIsActive(collectionToEdit.isActive);
      setTags(collectionToEdit.tags?.join(', ') || '');
    } else {
      setName('');
      setNameEn('');
      setSeasonYear('ربيع / صيف 2026');
      setDesigner('أتيليه زفاف');
      setDescription('');
      setCoverImage('https://images.unsplash.com/photo-1594552072238-b8a33785b261?auto=format&fit=crop&w=800&q=80');
      setIsActive(true);
      setTags('ملكي, كوتور, 2026');
    }
  }, [collectionToEdit, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (collectionToEdit ? !hasPermission('dress.edit') : !hasPermission('dress.create')) {
      setErrorMsg(`غير مصرح لك بـ ${collectionToEdit ? 'تعديل' : 'إضافة'} مجموعة فساتين (صلاحية ${collectionToEdit ? 'dress.edit' : 'dress.create'} مطلوبة).`);
      return;
    }
    if (!currentBusiness?.id) {
      setErrorMsg('سياق المنشأة غير متوفر. لا يمكن حفظ المجموعة.');
      return;
    }
    if (!name || !seasonYear) return;

    const colData: DressCollection = {
      id: collectionToEdit ? collectionToEdit.id : 'col_' + Date.now(),
      businessId: currentBusiness.id,
      name,
      nameEn: nameEn || name,
      seasonYear,
      designer,
      description,
      coverImage: coverImage || 'https://images.unsplash.com/photo-1594552072238-b8a33785b261?auto=format&fit=crop&w=800&q=80',
      isActive,
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      createdAt: collectionToEdit ? collectionToEdit.createdAt : new Date().toISOString(),
    };

    dressStorage.saveCollection(colData);
    onSaved();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={collectionToEdit ? 'تعديل بيانات المجموعة' : 'إضافة مجموعة فساتين جديدة'}
      subtitle="إدارة الكولكشنات الموسمية ومصممي الأزياء"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs text-[#1E293B]">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-[10px] text-rose-700 font-semibold">
            {errorMsg}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="اسم المجموعة بالعربية *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: المجموعة الملكية 2026"
            required
          />
          <Input
            label="اسم المجموعة بالإنجليزية"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="e.g. Royal Collection 2026"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="الموسم / السنة *"
            value={seasonYear}
            onChange={(e) => setSeasonYear(e.target.value)}
            placeholder="مثال: ربيع / صيف 2026"
            required
          />
          <Input
            label="المصمم أو الخط الإبداعي"
            value={designer}
            onChange={(e) => setDesigner(e.target.value)}
            placeholder="مثال: هاني البحيري، كوتور الكوربة"
          />
        </div>

        <Input
          label="رابط صورة الغلاف"
          value={coverImage}
          onChange={(e) => setCoverImage(e.target.value)}
          placeholder="https://..."
        />

        <Textarea
          label="وصف المجموعة ومميزاتها"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="قصات الفساتين، نوع التطريز والخامات الرئيسية في هذا الكولكشن..."
          rows={2}
        />

        <Input
          label="الوسوم (مفصولة بفاصلة)"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="ملكي, لؤلؤ, بول جاون"
        />

        <label className="flex items-center gap-2 cursor-pointer font-bold text-xs text-[#1E293B]">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="w-4 h-4 rounded text-[#582F8E]"
          />
          <span>المجموعة نشطة وتظهر في الكتالوج</span>
        </label>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" variant="primary">
            {collectionToEdit ? 'حفظ التعديلات' : 'إنشاء المجموعة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
