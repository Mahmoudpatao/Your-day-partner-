import React, { useState, useMemo } from 'react';
import { QrCode, Package, CheckCircle, AlertTriangle, RefreshCw, Plus, Search, ShieldCheck, Clock, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { makeupV2Storage } from '../services/makeupV2Storage';
import { ArtistKitV2, MakeupInventoryItemV2 } from '../types/v2';
import { Button } from '../../../components/common/Button';

export const MakeupV2KitsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency, hasPermission, currentUser } = useAuth();
  const businessId = currentBusiness?.id || '';
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [activeTab, setActiveTab] = useState<'kits' | 'inventory'>('kits');
  const [searchQuery, setSearchQuery] = useState('');
  const [qrModalKit, setQrModalKit] = useState<ArtistKitV2 | null>(null);

  const kits = useMemo(() => makeupV2Storage.getKitsV2(businessId, branchId), [businessId, branchId]);
  const inventory = useMemo(() => makeupV2Storage.getInventoryV2(businessId, branchId), [businessId, branchId]);

  const handleInspectKit = (kitId: string, passed: boolean) => {
    if (!hasPermission('makeup.manage_kits')) {
      alert('ليس لديك صلاحية فحص حقائب الخبيرات (makeup.manage_kits).');
      return;
    }

    try {
      makeupV2Storage.inspectKit({
        kitId,
        inspectorEmployeeId: currentUser?.id || 'emp_1',
        passedSterilization: passed,
        notes: passed ? 'تم اجتياز الفحص والتعقيم بالأشعة UV بنجاح' : 'يلزم إعادة تعقيم الفراشي والأدوات',
        actingUserId: currentUser?.id,
      });
      alert(passed ? 'تم اعتماد جاهزية الحقيبة بنجاح' : 'تم تحويل الحقيبة لحالة تعقيم قيد الانتظار');
    } catch (err: any) {
      alert(err.message || 'حدث خطأ أثناء الفحص');
    }
  };

  const handleQuickRestock = (itemId: string) => {
    if (!hasPermission('makeup.manage_inventory')) {
      alert('ليس لديك صلاحية تعديل مخزون المستحضرات (makeup.manage_inventory).');
      return;
    }

    try {
      makeupV2Storage.recordStockMovement({
        businessId,
        inventoryItemId: itemId,
        movementType: 'received',
        quantityChanged: 5,
        notes: 'توريد سريع لتعزيز مخزون الأمان',
        actingUserId: currentUser?.id,
      });
      alert('تمت إضافة 5 وحدات للمخزون بنجاح');
    } catch (err: any) {
      alert(err.message || 'حدث خطأ أثناء التوريد');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-purple-50 text-[#582F8E] rounded-xl">
            <QrCode className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">حقائب الخبيرات والمخزون الذكي (Kits & Consumables V2)</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              هوية الباركود/QR لحقائب الميكب، سجلات التعقيم بالأشعة UV، وتتبع تشغيلات وصلاحية المستحضرات
            </p>
          </div>
        </div>

        {/* Tab switch */}
        <div className="flex bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('kits')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors ${
              activeTab === 'kits' ? 'bg-white text-[#582F8E] shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            حقائب الخبيرات والتعقيم ({kits.length})
          </button>
          <button
            onClick={() => setActiveTab('inventory')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors ${
              activeTab === 'inventory' ? 'bg-white text-[#582F8E] shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            المستودع والمستهلكات ({inventory.length})
          </button>
        </div>
      </div>

      {activeTab === 'kits' ? (
        /* Kits Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {kits.map((kit) => {
            const isReady = kit.status === 'ready';
            return (
              <div key={kit.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#582F8E] bg-purple-50 px-2.5 py-1 rounded-md">
                      {kit.id}
                    </span>
                    <h3 className="font-bold text-slate-900 text-base mt-2">{kit.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">الخبيرة: {kit.assignedArtistName || 'غير مسندة'}</p>
                  </div>

                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                      isReady ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {isReady ? 'جاهزة للتشغيل' : 'يلزم تعقيم / نواقص'}
                  </span>
                </div>

                {/* Contents Preview */}
                <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
                  <span className="font-semibold text-slate-400 block mb-1">المحتويات الأساسية:</span>
                  {kit.contents.slice(0, 3).map((c, i) => (
                    <div key={i} className="flex justify-between text-slate-700">
                      <span>• {c.itemName}</span>
                      <span className="font-mono text-slate-500">{c.quantity} {c.unit}</span>
                    </div>
                  ))}
                  {kit.contents.length > 3 && (
                    <span className="text-[11px] text-purple-700 block mt-1">
                      + {kit.contents.length - 3} مستحضرات وأدوات إضافية
                    </span>
                  )}
                </div>

                {/* Sterilization Badge */}
                <div className="p-3 bg-slate-50 rounded-xl text-xs flex items-center justify-between">
                  <span className="text-slate-600 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    تعقيم الأشعة UV:
                  </span>
                  <span className="font-bold text-emerald-700">
                    {kit.sterilizationVerified ? 'معتمد' : 'غير مكتمل'}
                  </span>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-2">
                  <Button
                    variant="outline"
                    onClick={() => setQrModalKit(kit)}
                    className="flex-1 text-xs flex items-center justify-center gap-1.5 border-slate-300"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    رمز الباركود
                  </Button>

                  <Button
                    onClick={() => handleInspectKit(kit.id, !kit.sterilizationVerified)}
                    className={`flex-1 text-xs flex items-center justify-center gap-1.5 ${
                      isReady ? 'bg-slate-100 text-slate-700 hover:bg-slate-200' : 'bg-[#582F8E] text-white hover:bg-[#4a267a]'
                    }`}
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    {isReady ? 'إعادة الفحص' : 'اعتماد التعقيم'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Inventory Table */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <Package className="w-5 h-5 text-[#582F8E]" />
              مستودع المستحضرات، تاريخ الصلاحية وحد الأمان
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">اسم المستحضر والماركة</th>
                  <th className="py-3.5 px-4">رقم التشغيلة (Batch)</th>
                  <th className="py-3.5 px-4">تاريخ الصلاحية</th>
                  <th className="py-3.5 px-4">تكلفة الوحدة</th>
                  <th className="py-3.5 px-4">الرصيد المتاح</th>
                  <th className="py-3.5 px-4">حد الأمان</th>
                  <th className="py-3.5 px-4">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {inventory.map((item) => {
                  const isLow = item.quantityOnHand <= item.reorderThreshold;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-4 font-medium text-slate-900">
                        <div>{item.name}</div>
                        <span className="text-xs text-slate-400 font-normal">{item.brand} ({item.unit})</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs">{item.batchNumber}</td>
                      <td className="py-3.5 px-4 font-mono text-xs">{item.expirationDate}</td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        {item.unitCost.toLocaleString()} {currency}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`font-bold ${
                            isLow ? 'text-red-600 bg-red-50 px-2 py-0.5 rounded-md' : 'text-slate-800'
                          }`}
                        >
                          {item.quantityOnHand} {item.unit}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">{item.reorderThreshold} {item.unit}</td>
                      <td className="py-3.5 px-4">
                        <Button
                          variant="outline"
                          onClick={() => handleQuickRestock(item.id)}
                          className="text-xs py-1 px-3 border-purple-200 text-[#582F8E] hover:bg-purple-50"
                        >
                          + توريد 5
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* QR Modal */}
      {qrModalKit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200 text-center space-y-4">
            <h3 className="text-base font-bold text-slate-800">هوية الحقيبة الرقمية</h3>
            <span className="font-mono text-sm font-bold text-[#582F8E] bg-purple-50 px-3 py-1 rounded-md inline-block">
              {qrModalKit.id}
            </span>
            <p className="text-xs text-slate-500">{qrModalKit.name}</p>

            {/* Simulated QR Code Canvas */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 inline-block mx-auto">
              <div className="w-48 h-48 bg-white border border-slate-300 rounded-xl flex flex-col items-center justify-center p-3">
                <QrCode className="w-32 h-32 text-slate-800" />
                <span className="text-[10px] font-mono text-slate-400 mt-2 truncate max-w-full">
                  {qrModalKit.qrCodePayload}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-400">
              امسح الكود عبر ماسح الجوال الميداني للتحقق من التعقيم ومطابقة مستحضرات العروس
            </p>

            <Button
              onClick={() => setQrModalKit(null)}
              className="w-full bg-[#582F8E] hover:bg-[#4a267a] text-white"
            >
              إغلاق
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
