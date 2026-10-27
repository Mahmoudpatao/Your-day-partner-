import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { accessoriesV2Storage } from '../services/accessoriesV2Storage';
import { accessoryStorage } from '../services/accessoryStorage';
import { AccessorySupplier, AccessoryPurchaseOrder } from '../types/v2';
import {
  Truck,
  Plus,
  CheckCircle2,
  Clock,
  Package,
  Calendar,
  AlertTriangle,
  Receipt,
  RotateCcw,
  Star,
  Phone,
  MapPin,
  Building2,
  X,
  FileCheck,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Modal } from '../../../components/common/Modal';
import { Input } from '../../../components/common/FormInputs';

export const AccessoriesPurchasingView: React.FC = () => {
  const { currentBusiness, currentBranch } = useAuth();
  const businessId = currentBusiness?.id || 'biz_accessories_1';
  const branchId = currentBranch?.id;

  const [activeTab, setActiveTab] = useState<'orders' | 'suppliers'>('orders');
  const [refreshKey, setRefreshKey] = useState<number>(0);

  // Modals state
  const [isPOModalOpen, setIsPOModalOpen] = useState<boolean>(false);
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState<boolean>(false);
  const [receivingPO, setReceivingPO] = useState<AccessoryPurchaseOrder | null>(null);

  // New PO form state
  const [newPOSupplierId, setNewPOSupplierId] = useState<string>('');
  const [newPOExpectedDate, setNewPOExpectedDate] = useState<string>('');
  const [newPOItems, setNewPOItems] = useState<
    Array<{ productId: string; requestedQuantity: number; unitCost: number }>
  >([]);

  // Goods receipt inputs
  const [receivingInputs, setReceivingInputs] = useState<
    Record<string, { receivedQty: number; damagedQty: number }>
  >({});

  // New Supplier form state
  const [supplierForm, setSupplierForm] = useState<{
    name: string;
    contactPerson: string;
    phone: string;
    email: string;
    address: string;
    paymentTerms: string;
    rating: number;
  }>({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    paymentTerms: 'سداد خلال 30 يوم من الاستلام',
    rating: 5,
  });

  const suppliers = accessoriesV2Storage.getSuppliers(businessId, branchId);
  const purchaseOrders = accessoriesV2Storage.getPurchaseOrders(businessId, branchId);
  const products = accessoryStorage.getProducts(businessId, branchId);

  // PO Creation handlers
  const handleAddItemToPO = () => {
    if (products.length === 0) return;
    const firstProd = products[0];
    setNewPOItems([
      ...newPOItems,
      {
        productId: firstProd.id,
        requestedQuantity: 5,
        unitCost: firstProd.purchaseCost || firstProd.costPrice || 1000,
      },
    ]);
  };

  const handleCreatePO = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPOSupplierId) {
      alert('يرجى اختيار المورد.');
      return;
    }
    if (newPOItems.length === 0) {
      alert('يرجى إضافة صنف واحد على الأقل لأمر الشراء.');
      return;
    }

    const items = newPOItems.map((item) => {
      const prod = products.find((p) => p.id === item.productId);
      return {
        productId: item.productId,
        productName: prod?.nameAr || prod?.name || 'صنف إكسسوارات',
        sku: prod?.sku || 'SKU-NEW',
        requestedQuantity: Number(item.requestedQuantity),
        unitCost: Number(item.unitCost),
      };
    });

    accessoriesV2Storage.createPurchaseOrder({
      businessId,
      branchId,
      supplierId: newPOSupplierId,
      orderDate: new Date().toISOString().split('T')[0],
      expectedDeliveryDate:
        newPOExpectedDate ||
        new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().split('T')[0],
      items,
      status: 'ordered',
    });

    setIsPOModalOpen(false);
    setNewPOItems([]);
    setNewPOSupplierId('');
    setRefreshKey((k) => k + 1);
  };

  // Open Goods Receipt Modal
  const handleOpenReceiveModal = (po: AccessoryPurchaseOrder) => {
    setReceivingPO(po);
    const initialInputs: Record<string, { receivedQty: number; damagedQty: number }> = {};
    po.items.forEach((it) => {
      const remaining = Math.max(0, it.requestedQuantity - (it.receivedQuantity || 0));
      initialInputs[it.productId] = {
        receivedQty: remaining,
        damagedQty: 0,
      };
    });
    setReceivingInputs(initialInputs);
  };

  // Execute Goods Receipt
  const handleConfirmReceipt = () => {
    if (!receivingPO) return;

    const receivedItems = Object.entries(receivingInputs).map(([productId, val]) => ({
      productId,
      receivedQty: Number(val.receivedQty) || 0,
      damagedQty: Number(val.damagedQty) || 0,
    }));

    accessoriesV2Storage.receivePurchaseOrder({
      purchaseOrderId: receivingPO.id,
      businessId,
      branchId,
      receivedItems,
      operationKey: `rcv_ui_${receivingPO.id}_${Date.now()}`,
    });

    setReceivingPO(null);
    setRefreshKey((k) => k + 1);
  };

  // Save Supplier
  const handleSaveSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierForm.name.trim() || !supplierForm.phone.trim()) {
      alert('يرجى ملء اسم المورد ورقم الهاتف.');
      return;
    }

    accessoriesV2Storage.saveSupplier({
      id: `supp_${Date.now()}`,
      businessId,
      branchId,
      code: `SUP-${Date.now().toString().slice(-4)}`,
      name: supplierForm.name,
      contactPerson: supplierForm.contactPerson,
      phone: supplierForm.phone,
      email: supplierForm.email,
      address: supplierForm.address,
      paymentTerms: supplierForm.paymentTerms,
      rating: supplierForm.rating,
      active: true,
      createdAt: new Date().toISOString(),
    });

    setIsSupplierModalOpen(false);
    setSupplierForm({
      name: '',
      contactPerson: '',
      phone: '',
      email: '',
      address: '',
      paymentTerms: 'سداد خلال 30 يوم من الاستلام',
      rating: 5,
    });
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="space-y-6 text-right font-['Cairo'] text-[#1E293B]" dir="rtl">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#F3EAFA] text-[#582F8E]">
              المشتريات والتوريدات V2
            </span>
            <span className="text-xs text-[#64748B]">·</span>
            <span className="text-xs text-[#64748B]">Purchasing & Supplier Management</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#1E293B]">إدارة المشتريات والموردين</h1>
          <p className="text-xs md:text-sm text-[#64748B]">
            أوامر الشراء المجدولة، استلام التوريدات، تحديث أرصدة المخزون، ودليل موردي المجوهرات والزركون.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {activeTab === 'orders' ? (
            <Button
              onClick={() => {
                handleAddItemToPO();
                setIsPOModalOpen(true);
              }}
              className="bg-[#582F8E] hover:bg-[#482475] text-white text-xs font-bold gap-1.5 px-4 py-2"
            >
              <Plus className="w-4 h-4 ml-1" />
              <span>أمر شراء جديد</span>
            </Button>
          ) : (
            <Button
              onClick={() => setIsSupplierModalOpen(true)}
              className="bg-[#582F8E] hover:bg-[#482475] text-white text-xs font-bold gap-1.5 px-4 py-2"
            >
              <Plus className="w-4 h-4 ml-1" />
              <span>إضافة مورد جديد</span>
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#E2E8F0] text-sm font-bold gap-6">
        <button
          onClick={() => setActiveTab('orders')}
          className={`pb-3 transition-colors relative flex items-center gap-2 ${
            activeTab === 'orders' ? 'text-[#582F8E]' : 'text-[#64748B] hover:text-[#1E293B]'
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>أوامر الشراء والتوريد ({purchaseOrders.length})</span>
          {activeTab === 'orders' && (
            <span className="absolute bottom-0 right-0 left-0 h-0.5 bg-[#582F8E] rounded-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('suppliers')}
          className={`pb-3 transition-colors relative flex items-center gap-2 ${
            activeTab === 'suppliers' ? 'text-[#582F8E]' : 'text-[#64748B] hover:text-[#1E293B]'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>دليل الموردين المعتمدين ({suppliers.length})</span>
          {activeTab === 'suppliers' && (
            <span className="absolute bottom-0 right-0 left-0 h-0.5 bg-[#582F8E] rounded-full" />
          )}
        </button>
      </div>

      {/* Tab 1: Purchase Orders List */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
          {purchaseOrders.length === 0 ? (
            <div className="p-12 text-center text-[#64748B] text-xs">
              لا توجد أوامر شراء مسجلة حالياً. انقر على &quot;أمر شراء جديد&quot; للبدء.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
                    <th className="py-3 px-4 font-bold">رقم الأمر</th>
                    <th className="py-3 px-4 font-bold">المورد</th>
                    <th className="py-3 px-4 font-bold">تاريخ الطلب</th>
                    <th className="py-3 px-4 font-bold">التسليم المتوقع</th>
                    <th className="py-3 px-4 font-bold text-center">عدد البنود</th>
                    <th className="py-3 px-4 font-bold">إجمالي الأمر</th>
                    <th className="py-3 px-4 font-bold text-center">حالة التوريد</th>
                    <th className="py-3 px-4 font-bold text-center">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {purchaseOrders.map((po) => {
                    const statusClass =
                      po.status === 'received'
                        ? 'bg-emerald-100 text-emerald-800'
                        : po.status === 'partially_received'
                        ? 'bg-amber-100 text-amber-800'
                        : po.status === 'ordered'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-slate-100 text-slate-700';

                    const statusText =
                      po.status === 'received'
                        ? 'تم الاستلام بالكامل'
                        : po.status === 'partially_received'
                        ? 'استلام جزئي'
                        : po.status === 'ordered'
                        ? 'بانتظار الشحن والتوريد'
                        : 'مسودة';

                    return (
                      <tr key={po.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-[#1E293B]">{po.poNumber}</td>
                        <td className="py-3 px-4 font-bold text-[#1E293B]">{po.supplierName}</td>
                        <td className="py-3 px-4 text-[#64748B]">{po.orderDate}</td>
                        <td className="py-3 px-4 text-[#64748B]">{po.expectedDeliveryDate}</td>
                        <td className="py-3 px-4 text-center font-bold">{po.items.length}</td>
                        <td className="py-3 px-4 font-bold text-[#1E293B]">
                          {po.totalAmount.toLocaleString()} ج.م
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`inline-block px-2.5 py-1 rounded-md font-bold text-[11px] ${statusClass}`}>
                            {statusText}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          {po.status !== 'received' && po.status !== 'cancelled' && (
                            <button
                              onClick={() => handleOpenReceiveModal(po)}
                              className="px-3 py-1.5 rounded-lg bg-[#582F8E] text-white hover:bg-[#482475] font-bold text-xs"
                            >
                              استلام البضاعة
                            </button>
                          )}
                          {po.status === 'received' && (
                            <span className="text-emerald-700 font-bold inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>مكتمل ومضاف للمخزون</span>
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
        </div>
      )}

      {/* Tab 2: Suppliers Directory */}
      {activeTab === 'suppliers' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {suppliers.map((supp) => (
            <div
              key={supp.id}
              className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-sm space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {supp.code}
                  </span>
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: supp.rating || 5 }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                    ))}
                  </div>
                </div>

                <h3 className="text-sm font-bold text-[#1E293B]">{supp.name}</h3>

                <div className="space-y-1.5 text-xs text-[#64748B]">
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-[#582F8E]" />
                    <span>{supp.phone}</span>
                  </div>
                  {supp.address && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#582F8E]" />
                      <span>{supp.address}</span>
                    </div>
                  )}
                  {supp.paymentTerms && (
                    <div className="text-[11px] bg-slate-50 p-2 rounded-lg border border-slate-100 mt-2">
                      شروط السداد: <strong>{supp.paymentTerms}</strong>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-emerald-700 font-bold">✓ مورد نشط ومعتمد</span>
                <span className="text-[11px] text-[#64748B]">
                  {purchaseOrders.filter((po) => po.supplierId === supp.id).length} أوامر توريد
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Purchase Order Modal */}
      {isPOModalOpen && (
        <Modal
          isOpen={isPOModalOpen}
          onClose={() => setIsPOModalOpen(false)}
          title="إنشاء أمر شراء وتوريد جديد V2"
        >
          <form onSubmit={handleCreatePO} className="space-y-4 text-right">
            <div>
              <label className="block text-xs font-bold text-[#1E293B] mb-1">المورد المعتمد</label>
              <select
                className="w-full bg-[#F5F5F5] hover:bg-[#F0F0F0] focus:bg-white text-[#1E293B] text-xs rounded-xl border border-[#E2E8F0] py-2.5 px-3 focus:outline-none focus:ring-2 focus:ring-[#582F8E]/30 focus:border-[#582F8E] cursor-pointer"
                value={newPOSupplierId}
                onChange={(e) => setNewPOSupplierId(e.target.value)}
              >
                <option value="">-- اختر المورد --</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1E293B] mb-1">تاريخ التسليم المتوقع</label>
              <Input
                type="date"
                value={newPOExpectedDate}
                onChange={(e) => setNewPOExpectedDate(e.target.value)}
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-[#E2E8F0]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1E293B]">أصناف أمر الشراء</span>
                <button
                  type="button"
                  onClick={handleAddItemToPO}
                  className="text-xs text-[#582F8E] font-bold hover:underline"
                >
                  + إضافة صنف آخر
                </button>
              </div>

              {newPOItems.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 bg-[#F8FAFC] p-2.5 rounded-xl border border-[#E2E8F0]">
                  <div className="col-span-6">
                    <label className="block text-[10px] text-[#64748B] mb-1">الصنف</label>
                    <select
                      className="w-full bg-[#F5F5F5] hover:bg-[#F0F0F0] focus:bg-white text-[#1E293B] text-xs rounded-xl border border-[#E2E8F0] py-2 px-2.5 focus:outline-none focus:ring-2 focus:ring-[#582F8E]/30 focus:border-[#582F8E] cursor-pointer"
                      value={item.productId}
                      onChange={(e) => {
                        const updated = [...newPOItems];
                        updated[idx].productId = e.target.value;
                        const p = products.find((pr) => pr.id === e.target.value);
                        if (p) updated[idx].unitCost = p.purchaseCost || p.costPrice || 1000;
                        setNewPOItems(updated);
                      }}
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nameAr || p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-3">
                    <label className="block text-[10px] text-[#64748B] mb-1">الكمية</label>
                    <Input
                      type="number"
                      min={1}
                      value={item.requestedQuantity}
                      onChange={(e) => {
                        const updated = [...newPOItems];
                        updated[idx].requestedQuantity = Number(e.target.value);
                        setNewPOItems(updated);
                      }}
                    />
                  </div>
                  <div className="col-span-3">
                    <label className="block text-[10px] text-[#64748B] mb-1">تكلفة الوحدة</label>
                    <Input
                      type="number"
                      min={0}
                      value={item.unitCost}
                      onChange={(e) => {
                        const updated = [...newPOItems];
                        updated[idx].unitCost = Number(e.target.value);
                        setNewPOItems(updated);
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3 bg-purple-50/60 rounded-xl text-[11px] text-[#582F8E]">
              💡 <strong>ملاحظة هامة:</strong> إنشاء أمر الشراء لا يؤثر على المخزون الفعلي. يتم تحديث المخزون فقط بعد
              تأكيد الاستلام الفعلي وفحص الجودة.
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <Button type="button" variant="outline" onClick={() => setIsPOModalOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit" className="bg-[#582F8E] hover:bg-[#482475] text-white">
                تأكيد إصدار الأمر
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Goods Receipt Modal */}
      {receivingPO && (
        <Modal
          isOpen={!!receivingPO}
          onClose={() => setReceivingPO(null)}
          title={`استلام بضاعة أمر الشراء: ${receivingPO.poNumber}`}
        >
          <div className="space-y-4 text-right">
            <p className="text-xs text-[#64748B]">
              حدد الكميات السليمة المستلمة والكميات التالفة إن وجدت لتحديث رصيد المخزون بدقة تامة.
            </p>

            <div className="space-y-3">
              {receivingPO.items.map((it) => {
                const currentInputs = receivingInputs[it.productId] || {
                  receivedQty: it.requestedQuantity,
                  damagedQty: 0,
                };
                return (
                  <div key={it.id} className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] space-y-2">
                    <div className="flex justify-between items-center text-xs font-bold text-[#1E293B]">
                      <span>{it.productName}</span>
                      <span className="text-[#64748B]">المطلوب: {it.requestedQuantity} قطعة</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-[#64748B] mb-1">الكمية المستلمة السليمة</label>
                        <Input
                          type="number"
                          min={0}
                          value={currentInputs.receivedQty}
                          onChange={(e) => {
                            setReceivingInputs({
                              ...receivingInputs,
                              [it.productId]: {
                                ...currentInputs,
                                receivedQty: Number(e.target.value),
                              },
                            });
                          }}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-rose-600 mb-1">الكمية التالفة (إن وجدت)</label>
                        <Input
                          type="number"
                          min={0}
                          value={currentInputs.damagedQty}
                          onChange={(e) => {
                            setReceivingInputs({
                              ...receivingInputs,
                              [it.productId]: {
                                ...currentInputs,
                                damagedQty: Number(e.target.value),
                              },
                            });
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <Button variant="outline" onClick={() => setReceivingPO(null)}>
                إلغاء
              </Button>
              <Button onClick={handleConfirmReceipt} className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold">
                تأكيد الاستلام وإضافة للمخزون
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* New Supplier Modal */}
      {isSupplierModalOpen && (
        <Modal
          isOpen={isSupplierModalOpen}
          onClose={() => setIsSupplierModalOpen(false)}
          title="إضافة مورد إكسسوارات جديد V2"
        >
          <form onSubmit={handleSaveSupplier} className="space-y-4 text-right">
            <div>
              <label className="block text-xs font-bold text-[#1E293B] mb-1">اسم المورد / الشركة</label>
              <Input
                value={supplierForm.name}
                onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
                placeholder="مثال: دار بريق للمجوهرات الراقية"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#1E293B] mb-1">الشخص المسؤول</label>
                <Input
                  value={supplierForm.contactPerson}
                  onChange={(e) => setSupplierForm({ ...supplierForm, contactPerson: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1E293B] mb-1">رقم الهاتف</label>
                <Input
                  value={supplierForm.phone}
                  onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                  placeholder="010..."
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1E293B] mb-1">العنوان / المقر</label>
              <Input
                value={supplierForm.address}
                onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1E293B] mb-1">شروط السداد المعتمدة</label>
              <Input
                value={supplierForm.paymentTerms}
                onChange={(e) => setSupplierForm({ ...supplierForm, paymentTerms: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <Button type="button" variant="outline" onClick={() => setIsSupplierModalOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit" className="bg-[#582F8E] hover:bg-[#482475] text-white font-bold">
                حفظ المورد
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
