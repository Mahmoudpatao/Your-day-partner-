import React, { useState } from 'react';
import {
  Layers,
  Package,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  Search,
  CheckCircle2,
  AlertTriangle,
  History,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { barberV2Storage } from '../services/barberV2Storage';
import { barberStorage } from '../services/barberStorage';
import { BarberServiceRecipeV2, ConsumableMovementV2 } from '../types/v2';
import { Modal } from '../../../components/common/Modal';
import { Button } from '../../../components/common/Button';
import { Input, Select } from '../../../components/common/FormInputs';

export const BarberV2InventoryView: React.FC = () => {
  const { currentBusiness, currentBranch } = useAuth();
  const businessId = currentBusiness?.id || 'biz_barber_1';
  const branchId = currentBranch?.id;

  const [activeTab, setActiveTab] = useState<'recipes' | 'movements' | 'supplies'>('recipes');

  const [recipes, setRecipes] = useState<BarberServiceRecipeV2[]>(() =>
    barberV2Storage.getRecipes(businessId)
  );
  const [movements, setMovements] = useState<ConsumableMovementV2[]>(() =>
    barberV2Storage.getMovements(businessId)
  );
  const supplies = barberStorage.getSupplies(businessId, branchId);
  const services = barberStorage.getServices(businessId, branchId);

  const [isRecipeModalOpen, setIsRecipeModalOpen] = useState(false);
  const [isReceiveModalOpen, setIsReceiveModalOpen] = useState(false);

  // Receive Stock Form
  const [receiveForm, setReceiveForm] = useState({
    supplyItemId: supplies.length > 0 ? supplies[0].id : '',
    quantity: 10,
    unitCost: 15,
    referenceId: `recv_po_${Date.now()}`,
    notes: 'توريد دفعة مستلزمات جديدة',
  });

  const refreshAll = () => {
    setRecipes(barberV2Storage.getRecipes(businessId));
    setMovements(barberV2Storage.getMovements(businessId));
  };

  const handleRecordReceiving = (e: React.FormEvent) => {
    e.preventDefault();
    barberV2Storage.recordStockMovement({
      id: `mov_${Date.now()}`,
      businessId,
      branchId,
      supplyItemId: receiveForm.supplyItemId,
      movementType: 'purchase_received',
      quantity: receiveForm.quantity,
      unitCost: receiveForm.unitCost,
      totalCost: receiveForm.quantity * receiveForm.unitCost,
      referenceId: receiveForm.referenceId,
      performedBy: 'أمين المخزن',
      notes: receiveForm.notes,
      timestamp: new Date().toISOString(),
    });

    refreshAll();
    setIsReceiveModalOpen(false);
    setReceiveForm({
      supplyItemId: supplies.length > 0 ? supplies[0].id : '',
      quantity: 10,
      unitCost: 15,
      referenceId: `recv_po_${Date.now()}`,
      notes: 'توريد دفعة مستلزمات جديدة',
    });
  };

  return (
    <div className="space-y-6 font-['Cairo'] text-[#1E293B]">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#582F8E]/10 text-[#582F8E] flex items-center justify-center font-bold">
            <Layers className="w-5 h-5 text-[#582F8E]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1E293B]">وصفات الخدمات ومستهلكات BOM (Recipes & Ledger V2)</h1>
            <p className="text-sm text-slate-500">
              تحديد المقادير الدقيقة للشفرات، الكريمات، والماسكات لكل خدمة وخصمها التلقائي عند تنفيذ الحجز
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={() => setIsReceiveModalOpen(true)}
            className="bg-[#582F8E] hover:bg-[#482575] text-white flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>تسجيل توريد مستلزمات (PO)</span>
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-3 border-b border-[#E2E8F0] pb-2">
        <button
          onClick={() => setActiveTab('recipes')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
            activeTab === 'recipes'
              ? 'bg-[#582F8E] text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          وصفات الخدمات وبنود BOM ({recipes.length})
        </button>
        <button
          onClick={() => setActiveTab('movements')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
            activeTab === 'movements'
              ? 'bg-[#582F8E] text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          سجل حركات واستهلاك المخزون ({movements.length})
        </button>
        <button
          onClick={() => setActiveTab('supplies')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
            activeTab === 'supplies'
              ? 'bg-[#582F8E] text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          أرصدة المستحضرات المتاحة ({supplies.length})
        </button>
      </div>

      {/* Tab 1: BOM Recipes */}
      {activeTab === 'recipes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {recipes.map((recipe) => (
            <div key={recipe.id} className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-xs space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#582F8E]/10 text-[#582F8E]">
                    وصفة خدمة معتمدة
                  </span>
                  <h3 className="text-lg font-bold text-[#1E293B] mt-1">{recipe.serviceName}</h3>
                </div>
                <div className="text-left">
                  <span className="text-xs text-slate-500 block">إجمالي تكلفة الخامات</span>
                  <span className="font-bold text-[#582F8E] text-base">{recipe.totalMaterialCost} ج.م</span>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-2 pt-2 border-t border-[#E2E8F0]">
                <h4 className="text-xs font-bold text-slate-500">المستهلكات لكل جلسة (BOM Items):</h4>
                {recipe.items.map((it, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs"
                  >
                    <div>
                      <span className="font-bold text-[#1E293B]">{it.supplyItemName}</span>
                      <span className="text-slate-500 ms-2">
                        ({it.quantityRequired} {it.unit})
                      </span>
                    </div>
                    <span className="font-medium text-slate-700">{it.quantityRequired * it.costPerUnit} ج.م</span>
                  </div>
                ))}
              </div>

              {/* Economics summary */}
              <div className="grid grid-cols-2 gap-2 pt-2 text-xs text-slate-500 border-t border-[#E2E8F0]">
                <div>
                  <span>أتعاب العمالة المقدرة: </span>
                  <span className="font-bold text-[#1E293B]">{recipe.laborEstimatedCost} ج.م</span>
                </div>
                <div>
                  <span>المصاريف غير المباشرة: </span>
                  <span className="font-bold text-[#1E293B]">{recipe.overheadEstimatedCost} ج.م</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Consumable Movements Ledger */}
      {activeTab === 'movements' && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-slate-600 font-bold">
                <tr>
                  <th className="p-4">نوع الحركة</th>
                  <th className="p-4">المستحضر</th>
                  <th className="p-4">الكمية</th>
                  <th className="p-4">التكلفة الإجمالية</th>
                  <th className="p-4">مرجع الحركة (Reference)</th>
                  <th className="p-4">التاريخ والوقت</th>
                  <th className="p-4">المسؤول</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {movements.map((mov) => {
                  const supply = supplies.find((s) => s.id === mov.supplyItemId);
                  const isPositive = mov.quantity > 0;

                  return (
                    <tr key={mov.id} className="hover:bg-[#F8FAFC]">
                      <td className="p-4">
                        <span
                          className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-full ${
                            isPositive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {isPositive ? <ArrowDownLeft className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                          <span>
                            {mov.movementType === 'purchase_received'
                              ? 'توريد مخزني'
                              : mov.movementType === 'service_consumption'
                              ? 'استهلاك خدمة'
                              : 'تسوية'}
                          </span>
                        </span>
                      </td>
                      <td className="p-4 font-bold text-[#1E293B]">{supply?.name || mov.supplyItemId}</td>
                      <td className="p-4 font-bold">
                        <span className={isPositive ? 'text-emerald-700' : 'text-rose-700'}>
                          {isPositive ? `+${mov.quantity}` : mov.quantity}
                        </span>
                      </td>
                      <td className="p-4 font-medium text-slate-700">{mov.totalCost} ج.م</td>
                      <td className="p-4 font-mono text-slate-600">{mov.referenceId}</td>
                      <td className="p-4 text-slate-500">{mov.timestamp.replace('T', ' ').slice(0, 16)}</td>
                      <td className="p-4 text-slate-600">{mov.performedBy}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Current Supplies Stock */}
      {activeTab === 'supplies' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {supplies.map((sup) => (
            <div key={sup.id} className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-xs space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-[#1E293B]">{sup.name}</h3>
                  <span className="text-xs text-slate-500">{sup.brand}</span>
                </div>
                <span
                  className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                    sup.status === 'in_stock'
                      ? 'bg-emerald-50 text-emerald-700'
                      : sup.status === 'low_stock'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {sup.status === 'in_stock' ? 'متوفر' : sup.status === 'low_stock' ? 'منخفض' : 'نفد'}
                </span>
              </div>
              <div className="pt-2 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-[#582F8E]">{sup.quantity}</span>
                <span className="text-xs text-slate-500">
                  {sup.unit} (الحد الأدنى: {sup.minThreshold})
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Receive Stock */}
      <Modal isOpen={isReceiveModalOpen} onClose={() => setIsReceiveModalOpen(false)} title="تسجيل توريد مستلزمات حلاقة">
        <form onSubmit={handleRecordReceiving} className="space-y-4">
          <Select
            label="المستحضر / الأداة"
            value={receiveForm.supplyItemId}
            onChange={(e) => setReceiveForm({ ...receiveForm, supplyItemId: e.target.value })}
            options={supplies.map((s) => ({ value: s.id, label: `${s.name} (${s.brand})` }))}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              type="number"
              label="الكمية الموردة"
              required
              value={receiveForm.quantity}
              onChange={(e) => setReceiveForm({ ...receiveForm, quantity: Number(e.target.value) })}
            />

            <Input
              type="number"
              label="سعر الوحدة (ج.م)"
              required
              value={receiveForm.unitCost}
              onChange={(e) => setReceiveForm({ ...receiveForm, unitCost: Number(e.target.value) })}
            />
          </div>

          <Input
            label="رقم إذن / مرجع التوريد (Reference ID)"
            required
            value={receiveForm.referenceId}
            onChange={(e) => setReceiveForm({ ...receiveForm, referenceId: e.target.value })}
          />

          <Input
            label="ملاحظات وسند الشراء"
            value={receiveForm.notes}
            onChange={(e) => setReceiveForm({ ...receiveForm, notes: e.target.value })}
          />

          <div className="pt-4 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setIsReceiveModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" className="bg-[#582F8E] hover:bg-[#482575] text-white">
              إضافة للمخزون
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
