import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { accessoryStorage } from '../services/accessoryStorage';
import { AccessorySet } from '../types';
import { AccessorySetModal } from '../components/AccessorySetModal';
import { Button } from '../../../components/common/Button';
import {
  ShoppingBag,
  Plus,
  Gem,
  Edit2,
  Trash2,
  Layers,
  CheckCircle2,
  Tag,
} from 'lucide-react';

export const AccessoriesSetsView: React.FC = () => {
  const { currentBusiness, currentBranch, hasPermission } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSet, setEditingSet] = useState<AccessorySet | null>(null);

  const businessId = currentBusiness?.id || 'biz_accessories_1';
  const branchId = currentBranch?.id;

  const sets = accessoryStorage.getSets(businessId, branchId);
  const products = accessoryStorage.getProducts(businessId, branchId);

  const handleDelete = (id: string) => {
    if (window.confirm('هل أنت متأكد من رغبتك في حذف هذا الطقم؟')) {
      accessoryStorage.deleteSet(id, 'usr_owner_1');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-[16px] border border-[#E2E8F0] shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#582F8E]" />
            أطقم وباكجات الإكسسوارات الملكية
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            تنسيق مجموعات متكاملة (التاج + عقد الزفاف + الطرحة الإسبانية) بأسعار باقات مميزة
          </p>
        </div>
        {hasPermission('accessory.create') && (
          <Button
            variant="primary"
            onClick={() => {
              setEditingSet(null);
              setIsModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4 ml-1.5" />
            إنشاء طقم جديد
          </Button>
        )}
      </div>

      {/* Sets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {sets.map((set) => (
          <div
            key={set.id}
            className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-sm hover:shadow-md transition space-y-4"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#582F8E] bg-[#F3EAFA] px-2.5 py-0.5 rounded-full">
                    {set.sku}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      set.mode === 'rental'
                        ? 'bg-purple-100 text-[#582F8E]'
                        : set.mode === 'sale'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {set.mode === 'rental' ? 'تأجير فقط' : set.mode === 'sale' ? 'بيع فقط' : 'متاح للبيع والتأجير'}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#1E293B]">{set.nameAr || set.name}</h3>
                <p className="text-xs text-[#64748B] line-clamp-2">{set.description}</p>
              </div>

              <div className="flex items-center gap-1.5">
                {hasPermission('accessory.edit') && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="p-1.5 text-xs text-[#582F8E]"
                    onClick={() => {
                      setEditingSet(set);
                      setIsModalOpen(true);
                    }}
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </Button>
                )}
                {hasPermission('accessory.delete') && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="p-1.5 text-xs text-rose-500 hover:text-rose-700"
                    onClick={() => handleDelete(set.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            </div>

            {/* Included Components Breakdown */}
            <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] space-y-1.5">
              <span className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#582F8E]" />
                مكونات الطقم ({set.items.length} قطع):
              </span>
              <ul className="text-xs text-[#64748B] space-y-1">
                {set.items.map((it, idx) => {
                  const compProd = products.find((p) => p.id === it.productId);
                  return (
                    <li key={idx} className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#582F8E]" />
                        {compProd?.nameAr || compProd?.name || 'قطعة إكسسوارات'}
                      </span>
                      <span className="font-semibold text-[#1E293B]">عدد: {it.quantity}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Pricing Details */}
            <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between">
              <div>
                {set.rentalPrice > 0 && (
                  <div className="text-xs text-[#64748B]">
                    سعر الإيجار: <strong className="text-[#582F8E] text-sm">{set.rentalPrice} ج.م</strong>
                  </div>
                )}
                {set.salePrice > 0 && (
                  <div className="text-xs text-[#64748B]">
                    سعر البيع: <strong className="text-[#1E293B] text-sm">{set.salePrice} ج.م</strong>
                  </div>
                )}
              </div>
              {set.depositAmount > 0 && (
                <div className="text-xs text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg font-bold">
                  الوديعة: {set.depositAmount} ج.م
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {sets.length === 0 && (
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] p-12 text-center text-[#64748B]">
          <ShoppingBag className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-semibold">لا توجد أطقم أو باكجات مسجلة حتى الآن.</p>
        </div>
      )}

      <AccessorySetModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={() => setIsModalOpen(false)}
        setItem={editingSet}
        products={products}
        businessId={businessId}
        providerId="prov_egypt_1"
        branchId={branchId}
      />
    </div>
  );
};
