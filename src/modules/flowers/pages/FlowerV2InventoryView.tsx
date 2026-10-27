import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { flowerV2Storage } from '../services/flowerV2Storage';
import { FlowerInventoryItemV2, FlowerStockMovementV2, FlowerStockMovementType } from '../types/v2';
import {
  Package,
  Plus,
  AlertTriangle,
  Clock,
  ArrowDownRight,
  ArrowUpRight,
  History,
  TrendingDown,
  Layers,
  ThermometerSnowflake,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Modal } from '../../../components/common/Modal';
import { Input, Select } from '../../../components/common/FormInputs';

export const FlowerV2InventoryView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission, currentUser } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';

  const [activeTab, setActiveTab] = useState<'inventory' | 'movements'>('inventory');
  const [movementModalOpen, setMovementModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<FlowerInventoryItemV2 | null>(null);

  // Movement Form
  const [movementType, setMovementType] = useState<FlowerStockMovementType>('waste');
  const [movementQty, setMovementQty] = useState('5');
  const [movementReason, setMovementReason] = useState('توالف طبيعية وذبول بتلات');
  const [movementRef, setMovementRef] = useState('');

  const inventory = flowerV2Storage.getInventory(businessId, currentBranchId);
  const movements = flowerV2Storage.getStockMovements(businessId, currentBranchId);

  const handleOpenMovementModal = (item: FlowerInventoryItemV2) => {
    setSelectedItem(item);
    setMovementRef(`MOV-${Date.now().toString().slice(-4)}`);
    setMovementModalOpen(true);
  };

  const handleRecordMovement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;

    try {
      const qty = parseFloat(movementQty) || 0;
      // Differentiating deduction vs addition
      const sign = movementType === 'purchase' || movementType === 'adjustment' ? 1 : -1;
      const quantityChanged = sign * Math.abs(qty);

      flowerV2Storage.recordStockMovement({
        businessId,
        branchId: selectedItem.branchId || 'br_flowers_tagamoa',
        inventoryItemId: selectedItem.id,
        movementType,
        quantityChanged,
        reason: movementReason,
        referenceId: movementRef || `MANUAL-${Date.now()}`,
        actingUserId: currentUser?.id,
      });

      setMovementModalOpen(false);
      setSelectedItem(null);
    } catch (err: any) {
      alert(err.message || 'فشل تسجيل حركة المخزون');
    }
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Header */}
      <div className="bg-white rounded-[16px] p-6 border border-[#E2E8F0] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#F3EAFA] text-[#582F8E]">
              إدارة مخزون الزهور وسلسلة التبريد V2
            </span>
            <span className="text-xs text-[#64748B]">·</span>
            <span className="text-xs text-[#64748B]">تتبع الدفعات، النضارة، الهدر وحركات المخزون المعرفة</span>
          </div>
          <h2 className="text-xl font-extrabold text-[#1E293B]">مستودع وخامات الزهور الطبيعية وغرف التبريد</h2>
          <p className="text-xs text-[#64748B]">
            رصد كميات الورد المستورد والبلدي المتاحة والمحجوزة لحفلات الزفاف، مراقبة أيام الصلاحية المتبقية ومنع العجز.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
        <button
          onClick={() => setActiveTab('inventory')}
          className={`px-4 py-2 rounded-[10px] text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'inventory'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'text-[#64748B] hover:bg-[#F8FAFC]'
          }`}
        >
          أصناف المخزون المتاحة ({inventory.length})
        </button>
        <button
          onClick={() => setActiveTab('movements')}
          className={`px-4 py-2 rounded-[10px] text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'movements'
              ? 'bg-[#582F8E] text-white shadow-xs'
              : 'text-[#64748B] hover:bg-[#F8FAFC]'
          }`}
        >
          سجل حركات المخزون والمستهلكات ({movements.length})
        </button>
      </div>

      {/* Tab: Inventory Grid */}
      {activeTab === 'inventory' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {inventory.map((item) => {
            const isLow = item.availableQuantity <= item.reorderThreshold;
            const isFreshExp = item.daysFreshRemaining <= 4;

            return (
              <div
                key={item.id}
                className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-[#582F8E]/40 transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#F3EAFA] text-[#582F8E]">
                      {item.category}
                    </span>
                    <span className="text-[11px] font-semibold text-[#64748B]">{item.sku}</span>
                  </div>

                  <div>
                    <h3 className="text-sm font-extrabold text-[#1E293B]">{item.nameAr}</h3>
                    <p className="text-xs text-[#64748B] mt-0.5">{item.name}</p>
                  </div>

                  {/* Stock balances */}
                  <div className="grid grid-cols-3 gap-2 p-2.5 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] text-center text-xs">
                    <div>
                      <span className="text-[10px] text-[#64748B] block">في اليد:</span>
                      <span className="font-extrabold text-[#1E293B]">
                        {item.quantityOnHand} {item.unit}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#64748B] block">محجوز للأعراس:</span>
                      <span className="font-bold text-amber-600">
                        {item.reservedQuantity} {item.unit}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#64748B] block">المتاح الصافي:</span>
                      <span
                        className={`font-extrabold ${
                          isLow ? 'text-rose-600' : 'text-emerald-600'
                        }`}
                      >
                        {item.availableQuantity} {item.unit}
                      </span>
                    </div>
                  </div>

                  {/* Freshness indicator */}
                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-[#64748B] flex items-center gap-1">
                      <ThermometerSnowflake className="w-3.5 h-3.5 text-blue-500" />
                      {item.storageLocation}
                    </span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded-md text-[10px] ${
                        isFreshExp ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      متبقي {item.daysFreshRemaining} أيام نضارة
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between">
                  <div className="text-xs">
                    <span className="text-[10px] text-[#64748B] block">تكلفة الشراء:</span>
                    <span className="font-bold text-[#1E293B]">
                      {item.purchaseCost} {currency} / {item.unit}
                    </span>
                  </div>

                  {hasPermission('flower.manage_inventory') && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs border-[#E2E8F0] text-[#1E293B]"
                      onClick={() => handleOpenMovementModal(item)}
                    >
                      تسجيل حركة / هدر
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab: Movements */}
      {activeTab === 'movements' && (
        <div className="bg-white rounded-[16px] border border-[#E2E8F0] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <h3 className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
              <History className="w-4 h-4 text-[#582F8E]" />
              سجل حركات المخزون والمستهلكات المدقق (Stock Movements Log)
            </h3>
          </div>

          <div className="divide-y divide-[#E2E8F0]">
            {movements.map((m) => (
              <div key={m.id} className="p-4 flex items-center justify-between hover:bg-[#F8FAFC] transition-all">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        m.quantityChanged > 0
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {m.movementType}
                    </span>
                    <span className="text-xs font-extrabold text-[#1E293B]">{m.reason}</span>
                  </div>
                  <div className="text-xs text-[#64748B] flex items-center gap-3">
                    <span>مرجع العملية: <strong>{m.referenceId}</strong></span>
                    <span>الرصيد: {m.quantityBefore} ← {m.quantityAfter}</span>
                  </div>
                </div>

                <div className="text-left">
                  <span
                    className={`text-sm font-extrabold ${
                      m.quantityChanged > 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {m.quantityChanged > 0 ? `+${m.quantityChanged}` : m.quantityChanged}
                  </span>
                  <span className="text-[10px] text-[#94A3B8] block">
                    {new Date(m.timestamp).toLocaleTimeString('ar-EG')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Movement Modal */}
      {movementModalOpen && selectedItem && (
        <Modal
          isOpen={movementModalOpen}
          onClose={() => setMovementModalOpen(false)}
          title={`تسجيل حركة مخزون: ${selectedItem.nameAr}`}
          maxWidth="lg"
        >
          <form onSubmit={handleRecordMovement} className="space-y-4 text-right" dir="rtl">
            <div className="p-3 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] text-xs flex justify-between">
              <div>
                <span className="text-[#64748B] block">الرصيد الحالي:</span>
                <span className="font-bold text-[#1E293B]">{selectedItem.quantityOnHand} {selectedItem.unit}</span>
              </div>
              <div>
                <span className="text-[#64748B] block">المتاح للاستهلاك:</span>
                <span className="font-extrabold text-emerald-600">{selectedItem.availableQuantity} {selectedItem.unit}</span>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">نوع الحركة</label>
              <select
                value={movementType}
                onChange={(e) => setMovementType(e.target.value as FlowerStockMovementType)}
                className="w-full text-xs p-2.5 rounded-[10px] border border-[#E2E8F0] focus:border-[#582F8E] focus:outline-hidden"
              >
                <option value="waste">تسجيل هدر / ذبول طبيعي (Waste)</option>
                <option value="consumption">استهلاك في ورشة زفاف (Consumption)</option>
                <option value="damage">تلف أثناء النقل أو التخزين (Damage)</option>
                <option value="adjustment">تسوية جرد دوري (Adjustment)</option>
                <option value="purchase">إضافة توريد مباشر (Purchase)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-[#1E293B] block mb-1">الكمية ({selectedItem.unit})</label>
                <Input
                  type="number"
                  value={movementQty}
                  onChange={(e) => setMovementQty(e.target.value)}
                  min="0.1"
                  step="any"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#1E293B] block mb-1">المرجع / كود العملية</label>
                <Input
                  value={movementRef}
                  onChange={(e) => setMovementRef(e.target.value)}
                  placeholder="REF-..."
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">سبب الحركة / الملاحظات</label>
              <textarea
                value={movementReason}
                onChange={(e) => setMovementReason(e.target.value)}
                rows={2}
                className="w-full text-xs p-2.5 rounded-[10px] border border-[#E2E8F0] focus:border-[#582F8E] focus:outline-hidden"
                placeholder="سبب الإتلاف أو تفاصيل الحفل..."
                required
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <Button type="button" variant="outline" onClick={() => setMovementModalOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit" className="bg-[#582F8E] text-white">
                تأكيد وقيد الحركة
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
