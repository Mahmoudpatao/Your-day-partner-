import React, { useState, useEffect } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { SuitCollection } from '../types';
import { suitStorage } from '../services/suitStorage';
import { useAuth } from '../../../context/AuthContext';

interface CollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  collectionToEdit?: SuitCollection | null;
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
      setDesigner('أوسكار ميلانو');
      setDescription('');
      setCoverImage('https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=800&q=80');
      setIsActive(true);
      setTags('تاكسيدو, بدلات, كوتور, 2026');
    }
  }, [collectionToEdit, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const canManage = hasPermission('suit.manage_collections') || (collectionToEdit ? hasPermission('suit.edit') : hasPermission('suit.create'));
    if (!canManage) {
      setErrorMsg(`غير مصرح لك بـ ${collectionToEdit ? 'تعديل' : 'إضافة'} مجموعة بدلات (صلاحية suit.manage_collections مطلوبة).`);
      return;
    }
    if (!currentBusiness?.id) {
      setErrorMsg('سياق المنشأة غير محدد، يرجى اختيار المنشأة أولاً.');
      return;
    }
    if (!name || !seasonYear) return;

    const colData: SuitCollection = {
      id: collectionToEdit ? collectionToEdit.id : 'col_' + Date.now(),
      businessId: currentBusiness.id,
      name,
      nameEn: nameEn || name,
      seasonYear,
      designer,
      description,
      coverImage: coverImage || 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=800&q=80',
      isActive,
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      createdAt: collectionToEdit ? collectionToEdit.createdAt : new Date().toISOString(),
    };

    suitStorage.saveCollection(colData);
    onSaved();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={collectionToEdit ? 'تعديل بيانات تشكيلة البدلات' : 'إضافة تشكيلة بدلات عريس جديدة'}
      subtitle="إدارة الكولكشنات الموسمية وخطوط أزياء العريس"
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
            label="اسم التشكيلة بالعربية *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: المجموعة الملكية للبلاك تاي 2026"
            required
          />
          <Input
            label="الاسم بالإنجليزية"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="Royal Black Tie 2026"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="الموسم / السنة *"
            value={seasonYear}
            onChange={(e) => setSeasonYear(e.target.value)}
            placeholder="شتاء / ربيع 2026"
            required
          />
          <Input
            label="المصمم أو دار الأزياء"
            value={designer}
            onChange={(e) => setDesigner(e.target.value)}
            placeholder="أوسكار ميلانو"
          />
        </div>

        <Input
          label="رابط صورة الغلاف"
          value={coverImage}
          onChange={(e) => setCoverImage(e.target.value)}
          placeholder="https://..."
        />

        <Textarea
          label="الوصف"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="وصف التشكيلة والقصات والألوان المميزة..."
          rows={2}
        />

        <Input
          label="الكلمات المفتاحية (مفصولة بفواصل)"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="تاكسيدو, كلاسيك, إيطالي"
        />

        <div className="flex items-center gap-2 pt-1">
          <input
            type="checkbox"
            id="colActive"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="w-4 h-4 text-[#582F8E] rounded focus:ring-purple-400"
          />
          <label htmlFor="colActive" className="text-xs font-semibold cursor-pointer">
            المجموعة نشطة ومتاحة للعرض للعملاء
          </label>
        </div>

        <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-2">
          <Button variant="outline" type="button" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="primary" type="submit">
            {collectionToEdit ? 'حفظ التعديل' : 'إضافة التشكيلة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
