import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { flowerV2Storage } from '../services/flowerV2Storage';
import { FlowerPurchaseOrderV2 } from '../types/v2';
import {
  Truck,
  Plus,
  CheckCircle2,
  Calendar,
  DollarSign,
  AlertCircle,
  ThermometerSnowflake,
  FileText,
  Clock,
  PackageCheck,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Modal } from '../../../components/common/Modal';

export const FlowerV2ProcurementView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission, currentUser } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';

  const [selectedPO, setSelectedPO] = useState<FlowerPurchaseOrderV2 | null>(null);
  const [receiveModalOpen, setReceiveModalOpen] = useState(false);
  const [receivingPO, setReceivingPO] = useState<FlowerPurchaseOrderV2 | null>(null);
  const [coldChainVerified, setColdChainVerified] = useState(true);

  const pos = flowerV2Storage.getPurchaseOrders(businessId, currentBranchId);

  const handleOpenReceiveModal = (po: FlowerPurchaseOrderV2) => {
    setReceivingPO(po);
    setColdChainVerified(true);
    setReceiveModalOpen(true);
  };

  const handleConfirmReceiving = (e: React.FormEvent) => {
    e.preventDefault();
    if (!receivingPO) return;

    try {
      const receivedItems = receivingPO.items.map((item) => ({
        inventoryItemId: item.inventoryItemId,
        receivedQty: item.requestedQuantity,
        damagedQty: 0,
      }));

      flowerV2Storage.receivePurchaseOrder({
        poId: receivingPO.id,
        receivedItems,
        referenceId: `RCV-${receivingPO.poNumber}-${Date.now().toString().slice(-4)}`,
        businessId,
        coldChainVerified,
        actingUserId: currentUser?.id,
      });

      setReceiveModalOpen(false);
      setReceivingPO(null);
    } catch (err: any) {
      alert(err.message || 'فشل استلام أمر الشراء');
    }
  };

  return (
    <div className="space-y-6 text-right" dir="rtl">
      {/* Header */}
      <div className="bg-white rounded-[16px] p-6 border border-[#E2E8F0] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#F3EAFA] text-[#582F8E]">
              المشتريات والتوريد المبرد V2
            </span>
            <span className="text-xs text-[#64748B]">·</span>
            <span className="text-xs text-[#64748B]">أوامر الشراء واستلام الشحنات المستوردة وفحص درجة الحرارة</span>
          </div>
          <h2 className="text-xl font-extrabold text-[#1E293B]">إدارة المشتريات والتوريدات (Procurement & POs)</h2>
          <p className="text-xs text-[#64748B]">
            متابعة أوامر الشراء الصادرة لمزارع هولندا والإكوادور وموردي الدلتا، فحص التوالف، والتغذية المباشرة للمخزون.
          </p>
        </div>
      </div>

      {/* Purchase Orders List */}
      <div className="space-y-4">
        {pos.map((po) => {
          const isReceived = po.status === 'received';

          return (
            <div
              key={po.id}
              className="bg-white rounded-[16px] border border-[#E2E8F0] p-5 shadow-xs space-y-4 hover:border-[#582F8E]/40 transition-all"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-[#1E293B]">{po.poNumber}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        isReceived
                          ? 'bg-emerald-50 text-emerald-700'
                          : po.status === 'partially_received'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-indigo-50 text-indigo-700'
                      }`}
                    >
                      {po.status === 'received'
                        ? 'تم الاستلام وإيداع المخزون'
                        : po.status === 'ordered'
                        ? 'تم التعاقد قيد الشحن'
                        : po.status}
                    </span>
                    {po.coldChainVerified && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 flex items-center gap-1">
                        <ThermometerSnowflake className="w-3 h-3" />
                        سلسلة تبريد معتمدة
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#64748B] flex items-center gap-1">
                    <Truck className="w-3.5 h-3.5 text-[#582F8E]" />
                    المورد: <strong className="text-[#1E293B]">{po.supplierName}</strong> | تاريخ الطلب: {po.orderDate}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-left">
                    <span className="text-[10px] text-[#64748B] block">إجمالي أمر التوريد:</span>
                    <span className="text-sm font-extrabold text-[#582F8E]">
                      {po.totalAmount.toLocaleString()} {currency}
                    </span>
                  </div>

                  {!isReceived && hasPermission('flower.manage_procurement') && (
                    <Button
                      size="sm"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs flex items-center gap-1"
                      onClick={() => handleOpenReceiveModal(po)}
                    >
                      <PackageCheck className="w-3.5 h-3.5" />
                      استلام الشحنة
                    </Button>
                  )}
                </div>
              </div>

              {/* Items table */}
              <div className="overflow-x-auto border border-[#E2E8F0] rounded-[10px]">
                <table className="w-full text-xs text-right">
                  <thead className="bg-[#F8FAFC] text-[#64748B] border-b border-[#E2E8F0]">
                    <tr>
                      <th className="p-2.5">الصنف</th>
                      <th className="p-2.5">الكمية المطلوبة</th>
                      <th className="p-2.5">الكمية المستلمة</th>
                      <th className="p-2.5">التوالف</th>
                      <th className="p-2.5">سعر الوحدة</th>
                      <th className="p-2.5">الإجمالي</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {po.items.map((it, idx) => (
                      <tr key={idx} className="hover:bg-[#F8FAFC]">
                        <td className="p-2.5 font-bold text-[#1E293B]">{it.itemName}</td>
                        <td className="p-2.5 font-medium">{it.requestedQuantity}</td>
                        <td className="p-2.5 text-emerald-700 font-bold">{it.receivedQuantity}</td>
                        <td className="p-2.5 text-rose-600 font-bold">{it.damagedQuantity}</td>
                        <td className="p-2.5">{it.unitCost} {currency}</td>
                        <td className="p-2.5 font-extrabold text-[#1E293B]">{it.totalCost.toLocaleString()} {currency}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>

      {/* Receive Modal */}
      {receiveModalOpen && receivingPO && (
        <Modal
          isOpen={receiveModalOpen}
          onClose={() => setReceiveModalOpen(false)}
          title={`استلام شحنة أمر التوريد: ${receivingPO.poNumber}`}
          maxWidth="lg"
        >
          <form onSubmit={handleConfirmReceiving} className="space-y-4 text-right" dir="rtl">
            <div className="p-3 bg-blue-50 text-blue-900 rounded-[10px] border border-blue-200 text-xs">
              سيتم إيداع كميات الزهور المستلمة تلقائياً في رصيد المخزون المتاح، وتوليد حركات مستودعية مستقرة (Idempotent).
            </div>

            <div className="p-3 bg-[#F8FAFC] rounded-[10px] border border-[#E2E8F0] space-y-2 text-xs">
              <label className="flex items-center gap-2 cursor-pointer font-bold text-[#1E293B]">
                <input
                  type="checkbox"
                  checked={coldChainVerified}
                  onChange={(e) => setColdChainVerified(e.target.checked)}
                  className="w-4 h-4 text-[#582F8E] rounded"
                />
                <span>تم قياس درجة حرارة الشاحنة المبردة (بين 2 و 4 مئوية) ومطابقة لمعايير الزهور</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <Button type="button" variant="outline" onClick={() => setReceiveModalOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit" className="bg-emerald-600 text-white">
                تأكيد الاستلام وإيداع المخزون
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
