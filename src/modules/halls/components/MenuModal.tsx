import React, { useState, useEffect } from 'react';
import { Utensils, Plus, Trash2 } from 'lucide-react';
import { WeddingMenu, WeddingMenuCategory, WeddingMenuItem } from '../types';
import { useAuth } from '../../../context/AuthContext';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { Input, Textarea, Select } from '../../../components/common/FormInputs';

interface MenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  menuToEdit?: WeddingMenu | null;
  onSave: (menu: WeddingMenu) => void;
}

export const MenuModal: React.FC<MenuModalProps> = ({
  isOpen,
  onClose,
  menuToEdit,
  onSave,
}) => {
  const { currentBusiness, currency } = useAuth();

  const [name, setName] = useState('');
  const [category, setCategory] = useState<WeddingMenuCategory>('buffet');
  const [pricePerPerson, setPricePerPerson] = useState('350');
  const [minGuests, setMinGuests] = useState('150');
  const [maxGuests, setMaxGuests] = useState('600');
  const [description, setDescription] = useState('');
  const [items, setItems] = useState<WeddingMenuItem[]>([
    { id: '1', name: 'مشاوي مشكلة كفتة وكباب وشيش طاووق', category: 'grills' },
    { id: '2', name: 'بيكاتا لحم بتلو بالمشروم', category: 'mains' },
    { id: '3', name: 'سلطات ومقبلات شرقية وغربية (10 أصناف)', category: 'starters' },
    { id: '4', name: 'بوفيه حلويات شرقية وغربية وأم علي', category: 'desserts' },
    { id: '5', name: 'عصائر طازجة ومشروبات غازية ومياه معدنية', category: 'beverages' },
  ]);
  const [newItemName, setNewItemName] = useState('');
  const [newItemCat, setNewItemCat] = useState<'starters' | 'mains' | 'grills' | 'desserts' | 'beverages'>('mains');

  useEffect(() => {
    if (menuToEdit) {
      setName(menuToEdit.name);
      setCategory(menuToEdit.category);
      setPricePerPerson(menuToEdit.pricePerPerson.toString());
      setMinGuests(menuToEdit.minGuests.toString());
      setMaxGuests(menuToEdit.maxGuests.toString());
      setDescription(menuToEdit.description);
      setItems(menuToEdit.items);
    } else {
      setName('');
      setCategory('buffet');
      setPricePerPerson('350');
      setMinGuests('150');
      setMaxGuests('600');
      setDescription('');
      setItems([
        { id: '1', name: 'مشاوي مشكلة كفتة وكباب وشيش طاووق', category: 'grills' },
        { id: '2', name: 'بيكاتا لحم بتلو بالمشروم', category: 'mains' },
        { id: '3', name: 'سلطات ومقبلات شرقية وغربية (10 أصناف)', category: 'starters' },
        { id: '4', name: 'بوفيه حلويات شرقية وغربية وأم علي', category: 'desserts' },
        { id: '5', name: 'عصائر طازجة ومشروبات غازية ومياه معدنية', category: 'beverages' },
      ]);
    }
  }, [menuToEdit, isOpen]);

  const addItem = () => {
    if (!newItemName.trim()) return;
    setItems((prev) => [
      ...prev,
      {
        id: 'item_' + Date.now(),
        name: newItemName.trim(),
        category: newItemCat,
      },
    ]);
    setNewItemName('');
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !pricePerPerson) return;

    const menuData: WeddingMenu = {
      id: menuToEdit?.id || 'menu_' + Date.now(),
      businessId: currentBusiness?.id || 'biz_hall_1',
      name,
      category,
      pricePerPerson: parseFloat(pricePerPerson) || 0,
      minGuests: parseInt(minGuests) || 100,
      maxGuests: parseInt(maxGuests) || 500,
      description,
      items,
      isAvailable: true,
    };

    onSave(menuData);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={menuToEdit ? 'تعديل قائمة البوفيه والطعام' : 'إضافة قائمة طعام وبوفيه جديدة'}
      subtitle="تحديد أصناف المأكولات، المشاوي، المقبلات، والسعر للفرد"
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto px-1 py-1">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            label="اسم القائمة / البوفيه *"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: بوفيه الملوك الملكي VIP"
          />
          <Select
            label="نوع القائمة *"
            value={category}
            onChange={(e) => setCategory(e.target.value as WeddingMenuCategory)}
            options={[
              { value: 'buffet', label: 'بوفيه مفتوح (Open Buffet)' },
              { value: 'vip_international', label: 'بوفيه إنترناشونال VIP' },
              { value: 'oriental', label: 'وليمة شرقية ومشويات' },
              { value: 'set_menu', label: 'قائمة وجبات محددة (Set Menu)' },
              { value: 'cocktail', label: 'بوفيه كوكتيل وكانابيه' },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            label={`سعر الفرد (${currency}) *`}
            type="number"
            required
            value={pricePerPerson}
            onChange={(e) => setPricePerPerson(e.target.value)}
            placeholder="350"
          />
          <Input
            label="الحد الأدنى للأفراد"
            type="number"
            value={minGuests}
            onChange={(e) => setMinGuests(e.target.value)}
            placeholder="150"
          />
          <Input
            label="الحد الأقصى للأفراد"
            type="number"
            value={maxGuests}
            onChange={(e) => setMaxGuests(e.target.value)}
            placeholder="600"
          />
        </div>

        <Textarea
          label="وصف عام للقائمة والضيافة"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="شرح عام لمكونات البوفيه وطريقة التقديم الفندقية..."
        />

        {/* Menu Items List */}
        <div className="space-y-2 p-3 bg-slate-50 rounded-[12px] border border-[#E2E8F0]">
          <span className="text-xs font-bold text-[#1E293B] block">
            أصناف ومكونات القائمة ({items.length})
          </span>

          <div className="space-y-1.5 max-h-44 overflow-y-auto">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-2 rounded-[8px] bg-white border border-[#E2E8F0] text-xs"
              >
                <div className="flex items-center gap-2 truncate">
                  <span className="text-[10px] font-bold text-[#582F8E] bg-[#F3EAFA] px-2 py-0.5 rounded">
                    {item.category === 'grills' && 'مشاوي'}
                    {item.category === 'mains' && 'رئيسي'}
                    {item.category === 'starters' && 'مقبلات وسلطات'}
                    {item.category === 'desserts' && 'حلويات'}
                    {item.category === 'beverages' && 'مشروبات'}
                  </span>
                  <span className="font-semibold text-[#1E293B] truncate">{item.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Add item row */}
          <div className="flex gap-2 pt-2 border-t border-slate-200">
            <select
              value={newItemCat}
              onChange={(e) => setNewItemCat(e.target.value as any)}
              className="text-xs border border-[#E2E8F0] rounded-[8px] px-2 py-1.5 bg-white font-medium text-[#1E293B]"
            >
              <option value="mains">طبق رئيسي</option>
              <option value="grills">مشاوي</option>
              <option value="starters">مقبلات وسلطات</option>
              <option value="desserts">حلويات وفواكه</option>
              <option value="beverages">مشروبات</option>
            </select>
            <input
              type="text"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              placeholder="اسم الصنف (مثال: ريش ضاني مشوية على الفحم)"
              className="flex-1 text-xs border border-[#E2E8F0] rounded-[8px] px-3 py-1.5 bg-white text-[#1E293B]"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addItem();
                }
              }}
            />
            <Button size="sm" variant="secondary" onClick={addItem} type="button">
              <Plus className="w-3.5 h-3.5" />
              إضافة
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button variant="ghost" onClick={onClose} type="button">
            إلغاء
          </Button>
          <Button variant="primary" type="submit">
            {menuToEdit ? 'حفظ التعديلات' : 'إنشاء القائمة'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
