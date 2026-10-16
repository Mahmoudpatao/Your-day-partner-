import React, { useState } from 'react';
import {
  UtensilsCrossed,
  Package,
  Layers,
  ArrowDownUp,
  AlertTriangle,
  Plus,
  Search,
  DollarSign,
  TrendingUp,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { hallV2Storage } from '../services/hallV2Storage';
import {
  HallInventoryItem,
  HallRecipeBOM,
  HallInventoryMovement,
  IngredientCategory,
} from '../types/v2';
import { Button } from '../../../components/common/Button';
import { Input, Textarea, Select } from '../../../components/common/FormInputs';

export const HallInventoryView: React.FC = () => {
  const { currentBusiness, currency } = useAuth();
  const [activeTab, setActiveTab] = useState<'inventory' | 'recipes' | 'movements' | 'variance'>('inventory');

  const [inventoryItems, setInventoryItems] = useState<HallInventoryItem[]>(() =>
    hallV2Storage.getInventoryItems(currentBusiness?.id)
  );
  const [recipes, setRecipes] = useState<HallRecipeBOM[]>(() =>
    hallV2Storage.getRecipes(currentBusiness?.id)
  );
  const [movements, setMovements] = useState<HallInventoryMovement[]>(() =>
    hallV2Storage.getInventoryMovements(currentBusiness?.id)
  );

  const [searchQuery, setSearchQuery] = useState('');

  // Item Modal
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [itemName, setItemName] = useState('');
  const [itemSku, setItemSku] = useState('');
  const [itemCat, setItemCat] = useState<IngredientCategory>('produce');
  const [itemUnit, setItemUnit] = useState<'kg' | 'gram' | 'liter' | 'piece' | 'box' | 'can'>('kg');
  const [itemStock, setItemStock] = useState('100');
  const [itemMinAlert, setItemMinAlert] = useState('30');
  const [itemCost, setItemCost] = useState('150');
  const [itemLocation, setItemLocation] = useState('ثلاجة التبريد الرئيسية');
  const [itemSupplier, setItemSupplier] = useState('مزارع الدلتا');

  // Movement Modal
  const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
  const [moveItemId, setMoveItemId] = useState(inventoryItems[0]?.id || '');
  const [moveType, setMoveType] = useState<'purchase' | 'event_usage' | 'waste' | 'adjustment'>('purchase');
  const [moveQty, setMoveQty] = useState('50');
  const [moveReason, setMoveReason] = useState('شراء دوري للمخزن');

  const refreshData = () => {
    setInventoryItems(hallV2Storage.getInventoryItems(currentBusiness?.id));
    setRecipes(hallV2Storage.getRecipes(currentBusiness?.id));
    setMovements(hallV2Storage.getInventoryMovements(currentBusiness?.id));
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName) return;

    const newItem: HallInventoryItem = {
      id: 'inv_item_' + Date.now(),
      businessId: currentBusiness?.id || 'biz_halls_baron',
      name: itemName,
      sku: itemSku || 'FNB-GEN-' + Math.floor(100 + Math.random() * 900),
      category: itemCat,
      unit: itemUnit,
      currentStock: parseFloat(itemStock) || 0,
      minStockAlert: parseFloat(itemMinAlert) || 20,
      unitCost: parseFloat(itemCost) || 0,
      storageLocation: itemLocation,
      supplierName: itemSupplier,
      updatedAt: new Date().toISOString(),
    };

    hallV2Storage.saveInventoryItem(newItem);
    setIsItemModalOpen(false);
    refreshData();
  };

  const handleRecordMovement = (e: React.FormEvent) => {
    e.preventDefault();
    const item = inventoryItems.find((i) => i.id === moveItemId);
    if (!item) return;

    const qty = parseFloat(moveQty) || 0;
    const movement: HallInventoryMovement = {
      id: 'mov_' + Date.now(),
      businessId: currentBusiness?.id || 'biz_halls_baron',
      inventoryItemId: item.id,
      itemName: item.name,
      type: moveType,
      quantity: qty,
      unitCost: item.unitCost,
      totalCost: qty * item.unitCost,
      reason: moveReason,
      performedByEmployeeId: 'emp_halls_1',
      createdAt: new Date().toISOString(),
    };

    hallV2Storage.recordStockMovement(movement);
    setIsMovementModalOpen(false);
    refreshData();
  };

  const totalInventoryValue = inventoryItems.reduce((sum, item) => sum + item.currentStock * item.unitCost, 0);
  const lowStockItems = inventoryItems.filter((item) => item.currentStock <= item.minStockAlert);

  const filteredItems = inventoryItems.filter((i) =>
    i.name.toLowerCase().includes(searchQuery.toLowerCase()) || i.sku.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
            <UtensilsCrossed className="w-5 h-5 text-[#582F8E]" />
            <span>المأكولات والمخزون والتكاليف (F&B BOM & Inventory)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            إدارة وصفات البوفيه (BOM)، تكلفة الوجبات للضيف، متابعة مخزون المطبخ، حركات التوريد، وحساب الهالك والفروقات.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setIsMovementModalOpen(true)}
            icon={<ArrowDownUp className="w-4 h-4" />}
          >
            تسجيل حركة مخزنية
          </Button>
          <Button
            variant="primary"
            onClick={() => setIsItemModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            إضافة صنف مخزني
          </Button>
        </div>
      </div>

      {/* KPI Metric Strip */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-[16px] border border-slate-200 shadow-xs space-y-1">
          <span className="text-[11px] text-slate-500 font-medium">إجمالي قيمة المخزون الحالي</span>
          <p className="text-xl font-black text-[#582F8E] font-mono">
            {totalInventoryValue.toLocaleString()} {currency}
          </p>
          <span className="text-[10px] text-slate-400 font-mono">{inventoryItems.length} صنف مسجل</span>
        </div>

        <div className="bg-white p-4 rounded-[16px] border border-slate-200 shadow-xs space-y-1">
          <span className="text-[11px] text-slate-500 font-medium">أصناف تحت حد الطلب (تنبيه نقص)</span>
          <p className={`text-xl font-black font-mono ${lowStockItems.length > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
            {lowStockItems.length} أصناف
          </p>
          <span className="text-[10px] text-slate-400">تتطلب أمر شراء وتوريد فوري</span>
        </div>

        <div className="bg-white p-4 rounded-[16px] border border-slate-200 shadow-xs space-y-1">
          <span className="text-[11px] text-slate-500 font-medium">الوصفات المفصلة (BOM)</span>
          <p className="text-xl font-black text-slate-900 font-mono">{recipes.length} وصفات</p>
          <span className="text-[10px] text-slate-400">محسوبة بالتكلفة الدقيقة لكل ضيف</span>
        </div>

        <div className="bg-white p-4 rounded-[16px] border border-slate-200 shadow-xs space-y-1">
          <span className="text-[11px] text-slate-500 font-medium">متوسط تكلفة الطعام (Food Cost %)</span>
          <p className="text-xl font-black text-purple-900 font-mono">36.5%</p>
          <span className="text-[10px] text-emerald-600 font-medium">ضمن المعدل المالي المثالي</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('inventory')}
          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
            activeTab === 'inventory' ? 'bg-[#582F8E] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          أصناف المخزون والمستودع ({inventoryItems.length})
        </button>
        <button
          onClick={() => setActiveTab('recipes')}
          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
            activeTab === 'recipes' ? 'bg-[#582F8E] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          وصفات المطبخ والمكونات (BOM) ({recipes.length})
        </button>
        <button
          onClick={() => setActiveTab('movements')}
          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
            activeTab === 'movements' ? 'bg-[#582F8E] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          سجل الحركات والتوريد ({movements.length})
        </button>
      </div>

      {/* TAB 1: Inventory Table */}
      {activeTab === 'inventory' && (
        <div className="bg-white rounded-[16px] border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-3.5 border-b border-slate-100 flex items-center justify-between">
            <div className="relative w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
              <input
                type="text"
                placeholder="بحث بالاسم أو الكود..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pr-8 pl-3 py-1 text-xs rounded border border-slate-200"
              />
            </div>
            <span className="text-xs text-slate-500 font-mono">عرض {filteredItems.length} صنف</span>
          </div>

          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="p-3 font-bold">كود SKU والاسم</th>
                <th className="p-3 font-bold">التصنيف</th>
                <th className="p-3 font-bold">الرصيد الحالي</th>
                <th className="p-3 font-bold">حد الطلب</th>
                <th className="p-3 font-bold">سعر الوحدة</th>
                <th className="p-3 font-bold">القيمة الإجمالية</th>
                <th className="p-3 font-bold">المورد والموقع</th>
                <th className="p-3 font-bold">حالة المخزون</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item) => {
                const isLow = item.currentStock <= item.minStockAlert;
                return (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="p-3">
                      <div className="font-bold text-slate-900">{item.name}</div>
                      <span className="font-mono text-[10px] text-slate-400">{item.sku}</span>
                    </td>
                    <td className="p-3 text-slate-600">{item.category}</td>
                    <td className="p-3 font-mono font-bold text-slate-800">
                      {item.currentStock} {item.unit}
                    </td>
                    <td className="p-3 font-mono text-slate-500">
                      {item.minStockAlert} {item.unit}
                    </td>
                    <td className="p-3 font-mono">
                      {item.unitCost.toLocaleString()} {currency}
                    </td>
                    <td className="p-3 font-mono font-bold text-[#582F8E]">
                      {(item.currentStock * item.unitCost).toLocaleString()} {currency}
                    </td>
                    <td className="p-3 text-slate-500 text-[11px]">
                      <div>{item.supplierName}</div>
                      <span className="text-slate-400">{item.storageLocation}</span>
                    </td>
                    <td className="p-3">
                      {isLow ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 flex items-center gap-1 w-max">
                          <AlertTriangle className="w-3 h-3" /> تنبيه نقص
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700">
                          متوفر كافي
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: Recipes / BOM */}
      {activeTab === 'recipes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recipes.map((recipe) => {
            const totalIngredientCost = recipe.ingredients.reduce(
              (sum, ing) => sum + ing.quantityPerGuest * ing.unitCost,
              0
            );
            return (
              <div
                key={recipe.id}
                className="bg-white rounded-[16px] border border-slate-200 p-4 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between border-b pb-2">
                  <div>
                    <span className="text-[10px] text-purple-700 font-bold block">مخطط وجبة (BOM Recipe)</span>
                    <h3 className="text-sm font-bold text-slate-900">{recipe.menuItemName}</h3>
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] text-slate-400 block">تكلفة الوجبة للضيف</span>
                    <span className="text-sm font-black text-[#582F8E] font-mono">
                      {Math.round(totalIngredientCost + (recipe.estimatedLaborCost || 0))} {currency}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <span className="text-slate-500 font-medium block">المكونات المحسوبة لكل ضيف:</span>
                  {recipe.ingredients.map((ing, idx) => (
                    <div key={idx} className="flex justify-between items-center bg-slate-50 p-2 rounded text-[11px]">
                      <span className="text-slate-800 font-medium">{ing.ingredientName}</span>
                      <div className="font-mono text-slate-600">
                        {ing.quantityPerGuest} {ing.unit} × {ing.unitCost} ={' '}
                        <strong className="text-purple-950 font-bold">
                          {Math.round(ing.quantityPerGuest * ing.unitCost)} {currency}
                        </strong>
                      </div>
                    </div>
                  ))}
                </div>

                {recipe.preparationInstructions && (
                  <p className="text-[11px] text-slate-500 bg-purple-50/40 p-2 rounded border border-purple-100">
                    تعليمات الطهي: {recipe.preparationInstructions}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: Inventory Movements */}
      {activeTab === 'movements' && (
        <div className="bg-white rounded-[16px] border border-slate-200 shadow-xs overflow-hidden">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="p-3 font-bold">تاريخ الحركة</th>
                <th className="p-3 font-bold">الصنف</th>
                <th className="p-3 font-bold">نوع الحركة</th>
                <th className="p-3 font-bold">الكمية</th>
                <th className="p-3 font-bold">التكلفة الإجمالية</th>
                <th className="p-3 font-bold">البيان / السبب</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {movements.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/60">
                  <td className="p-3 font-mono text-slate-500">{m.createdAt.slice(0, 16).replace('T', ' ')}</td>
                  <td className="p-3 font-bold text-slate-900">{m.itemName}</td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        m.type === 'purchase'
                          ? 'bg-emerald-50 text-emerald-700'
                          : m.type === 'waste'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-purple-50 text-[#582F8E]'
                      }`}
                    >
                      {m.type === 'purchase'
                        ? 'توريد وشراء'
                        : m.type === 'event_usage'
                        ? 'استهلاك مناسبة'
                        : m.type === 'waste'
                        ? 'هالك وتالف'
                        : 'تسوية'}
                    </span>
                  </td>
                  <td className="p-3 font-mono font-bold">{m.quantity}</td>
                  <td className="p-3 font-mono font-bold text-slate-800">
                    {m.totalCost.toLocaleString()} {currency}
                  </td>
                  <td className="p-3 text-slate-500 text-[11px]">{m.reason || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Item Modal */}
      {isItemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-[20px] max-w-lg w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Package className="w-5 h-5 text-[#582F8E]" />
              <span>إضافة صنف جديد لمخزن المطبخ</span>
            </h3>

            <form onSubmit={handleSaveItem} className="space-y-3 text-xs">
              <Input
                label="اسم الصنف / المادة الخام *"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                required
                placeholder="مثال: لحم بتلو بلدي طازج"
              />

              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="كود الصنف SKU"
                  value={itemSku}
                  onChange={(e) => setItemSku(e.target.value)}
                  placeholder="FNB-MEAT-02"
                />
                <Select
                  label="التصنيف"
                  value={itemCat}
                  onChange={(e) => setItemCat(e.target.value as IngredientCategory)}
                  options={[
                    { value: 'meat_poultry', label: 'لحوم ودواجن' },
                    { value: 'dry_goods', label: 'بقوليات وأرز وحبوب' },
                    { value: 'produce', label: 'خضار وفواكه' },
                    { value: 'dairy', label: 'ألبان وأجبان' },
                    { value: 'spices_oils', label: 'زيوت وتوابل' },
                    { value: 'beverage', label: 'مشروبات وعصائر' },
                    { value: 'disposable', label: 'مستهلكات وسيرفيس' },
                  ]}
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <Input
                  label="الرصيد الأولي"
                  type="number"
                  value={itemStock}
                  onChange={(e) => setItemStock(e.target.value)}
                />
                <Input
                  label="حد الطلب"
                  type="number"
                  value={itemMinAlert}
                  onChange={(e) => setItemMinAlert(e.target.value)}
                />
                <Input
                  label="سعر الشراء (ج.م)"
                  type="number"
                  value={itemCost}
                  onChange={(e) => setItemCost(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Input
                  label="اسم المورد"
                  value={itemSupplier}
                  onChange={(e) => setItemSupplier(e.target.value)}
                />
                <Input
                  label="موقع التخزين بالمستودع"
                  value={itemLocation}
                  onChange={(e) => setItemLocation(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button variant="outline" type="button" onClick={() => setIsItemModalOpen(false)}>
                  إلغاء
                </Button>
                <Button variant="primary" type="submit">
                  حفظ الصنف
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Movement Modal */}
      {isMovementModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-[20px] max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ArrowDownUp className="w-5 h-5 text-[#582F8E]" />
              <span>تسجيل حركة توريد أو استهلاك أو هالك</span>
            </h3>

            <form onSubmit={handleRecordMovement} className="space-y-3 text-xs">
              <Select
                label="الصنف المخزني *"
                value={moveItemId}
                onChange={(e) => setMoveItemId(e.target.value)}
                options={inventoryItems.map((i) => ({
                  value: i.id,
                  label: `${i.name} (المتاح: ${i.currentStock} ${i.unit})`,
                }))}
              />

              <div className="grid grid-cols-2 gap-2">
                <Select
                  label="نوع الحركة *"
                  value={moveType}
                  onChange={(e) => setMoveType(e.target.value as any)}
                  options={[
                    { value: 'purchase', label: 'فاتورة شراء وتوريد' },
                    { value: 'event_usage', label: 'صرف واستهلاك حفل' },
                    { value: 'waste', label: 'هالك وتالف مطبخ' },
                    { value: 'adjustment', label: 'تسوية جردية' },
                  ]}
                />
                <Input
                  label="الكمية *"
                  type="number"
                  value={moveQty}
                  onChange={(e) => setMoveQty(e.target.value)}
                  required
                />
              </div>

              <Input
                label="البيان / ملاحظات الحركة"
                value={moveReason}
                onChange={(e) => setMoveReason(e.target.value)}
                placeholder="رقم إذن الاستلام أو اسم المناسبة..."
              />

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button variant="outline" type="button" onClick={() => setIsMovementModalOpen(false)}>
                  إلغاء
                </Button>
                <Button variant="primary" type="submit">
                  تأكيد الحركة المخزنية
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
