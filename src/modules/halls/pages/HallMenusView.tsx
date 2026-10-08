import React, { useState } from 'react';
import { Utensils, Plus, Users, Edit2, Trash2 } from 'lucide-react';
import { WeddingMenu } from '../types';
import { hallStorage } from '../services/hallStorage';
import { useAuth } from '../../../context/AuthContext';
import { Button } from '../../../components/common/Button';
import { MenuModal } from '../components/MenuModal';

export const HallMenusView: React.FC = () => {
  const { currentBusiness, currency, hasPermission } = useAuth();

  const [menus, setMenus] = useState<WeddingMenu[]>(() =>
    hallStorage.getMenus(currentBusiness?.id)
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [menuToEdit, setMenuToEdit] = useState<WeddingMenu | null>(null);

  const reloadData = () => {
    setMenus(hallStorage.getMenus(currentBusiness?.id));
  };

  const canManage = hasPermission('hall.manage_services') || hasPermission('manage_catalog');

  const handleSave = (menu: WeddingMenu) => {
    if (!canManage) return;
    hallStorage.saveMenu(menu);
    reloadData();
  };

  const handleDelete = (id: string) => {
    if (!canManage) return;
    hallStorage.deleteMenu(id);
    reloadData();
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B] flex items-center gap-2">
            <Utensils className="w-5 h-5 text-[#582F8E]" />
            قوائم الطعام والبوفيه المفتوح (Catering Menus)
          </h2>
          <p className="text-xs text-[#64748B]">
            إدارة بوفيهات الأعراس، المشويات، المقبلات، أسعار الفرد، وخيارات الضيافة
          </p>
        </div>

        {canManage && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              setMenuToEdit(null);
              setIsModalOpen(true);
            }}
          >
            إضافة قائمة بوفيه جديدة
          </Button>
        )}
      </div>

      {/* Menus Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {menus.map((menu) => (
          <div
            key={menu.id}
            className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-sm hover:shadow-md transition-all p-5 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold bg-[#F3EAFA] text-[#582F8E] px-2.5 py-0.5 rounded-full border border-purple-200">
                  {menu.category === 'buffet' && 'بوفيه مفتوح'}
                  {menu.category === 'vip_international' && 'بوفيه إنترناشونال VIP'}
                  {menu.category === 'oriental' && 'وليمة شرقية'}
                  {menu.category === 'set_menu' && 'قائمة وجبات'}
                  {menu.category === 'cocktail' && 'كوكتيل وكانابيه'}
                </span>

                <div className="flex items-center gap-1 text-xs text-[#64748B]">
                  <Users className="w-3.5 h-3.5" />
                  <span>{menu.minGuests} - {menu.maxGuests} فرد</span>
                </div>
              </div>

              <h3 className="text-base font-extrabold text-[#1E293B]">{menu.name}</h3>

              <p className="text-xs text-[#64748B] line-clamp-2 leading-relaxed">
                {menu.description}
              </p>
            </div>

            {/* Menu items sample */}
            <div className="space-y-1.5 p-3 rounded-[10px] bg-slate-50 border border-[#E2E8F0] text-xs">
              <span className="text-[10px] font-bold text-[#94A3B8] uppercase block">
                أبرز أصناف البوفيه ({menu.items.length})
              </span>
              <ul className="space-y-1 text-[11px] text-[#334155]">
                {menu.items.slice(0, 4).map((item) => (
                  <li key={item.id} className="truncate flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#582F8E]" />
                    <span className="truncate">{item.name}</span>
                  </li>
                ))}
                {menu.items.length > 4 && (
                  <li className="text-[10px] text-[#582F8E] font-bold pt-0.5">
                    +{menu.items.length - 4} أصناف إضافية
                  </li>
                )}
              </ul>
            </div>

            {/* Footer Price & Actions */}
            <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between mt-auto">
              <div>
                <span className="text-[10px] text-[#64748B] block">السعر للفرد الواحد</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-lg font-black text-[#582F8E]">
                    {menu.pricePerPerson}
                  </span>
                  <span className="text-xs font-bold text-[#64748B]">{currency} / فرد</span>
                </div>
              </div>

              {canManage && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setMenuToEdit(menu);
                      setIsModalOpen(true);
                    }}
                    title="تعديل القائمة"
                    className="p-2 rounded-[8px] hover:bg-[#F3EAFA] text-[#64748B] hover:text-[#582F8E] cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(menu.id)}
                    title="حذف القائمة"
                    className="p-2 rounded-[8px] hover:bg-rose-50 text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <MenuModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        menuToEdit={menuToEdit}
        onSave={handleSave}
      />
    </div>
  );
};
