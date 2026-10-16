import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { flowerStorage } from '../services/flowerStorage';
import { FlowerSupplier, FlowerDeliveryZone } from '../types';
import { FlowerSupplierModal } from '../components/FlowerSupplierModal';
import { FlowerDeliveryZoneModal } from '../components/FlowerDeliveryZoneModal';
import {
  Truck,
  Plus,
  Phone,
  Mail,
  MapPin,
  Edit,
  Trash2,
  DollarSign,
  Package,
  Clock,
  Building,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';

export const FlowerSuppliersView: React.FC = () => {
  const { currentBusiness, currency, hasPermission, currentUser } = useAuth();
  const businessId = currentBusiness?.id || 'biz_flowers_1';

  const [activeTab, setActiveTab] = useState<'suppliers' | 'zones'>('suppliers');
  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<FlowerSupplier | null>(null);

  const [zoneModalOpen, setZoneModalOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<FlowerDeliveryZone | null>(null);

  const suppliers = flowerStorage.getSuppliers(businessId);
  const deliveryZones = flowerStorage.getDeliveryZones(businessId);

  const handleDeleteSupplier = (id: string, name: string) => {
    if (!window.confirm(`هل أنت متأكد من حذف المورد «${name}»؟`)) return;
    try {
      flowerStorage.deleteSupplier(id, currentUser?.id);
    } catch (err: any) {
      alert(err?.message || 'فشل حذف المورد');
    }
  };

  const handleDeleteZone = (id: string, name: string) => {
    if (!window.confirm(`هل أنت متأكد من حذف نطاق التوصيل «${name}»؟`)) return;
    try {
      flowerStorage.deleteDeliveryZone(id, currentUser?.id);
    } catch (err: any) {
      alert(err?.message || 'فشل حذف نطاق التوصيل');
    }
  };

  return (
    <div className="space-y-5 text-right" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800">
            موردو الزهور وسيارات التوصيل اللوجستي
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            إدارة مزارع ومستوردي الزهور، شروط الدفع، ونطاقات ورسوم النقل المبرد للقاعات.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {activeTab === 'suppliers' && hasPermission('flower.manage_products') && (
            <Button
              variant="primary"
              className="flex items-center gap-1.5"
              onClick={() => {
                setEditingSupplier(null);
                setSupplierModalOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              إضافة مورد جديد
            </Button>
          )}

          {activeTab === 'zones' && hasPermission('flower.manage_services') && (
            <Button
              variant="primary"
              className="flex items-center gap-1.5"
              onClick={() => {
                setEditingZone(null);
                setZoneModalOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              إضافة نطاق توصيل جديد
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-4">
        <button
          onClick={() => setActiveTab('suppliers')}
          className={`pb-2.5 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'suppliers'
              ? 'border-b-2 border-[#582F8E] text-[#582F8E]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building className="w-4 h-4" />
          <span>موردو ومزارع الزهور ({suppliers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('zones')}
          className={`pb-2.5 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'zones'
              ? 'border-b-2 border-[#582F8E] text-[#582F8E]'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>نطاقات ورسوم التوصيل المبرد ({deliveryZones.length})</span>
        </button>
      </div>

      {/* Suppliers Grid */}
      {activeTab === 'suppliers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {suppliers.length === 0 ? (
            <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-[16px] border border-slate-200/80">
              لا يوجد موردون مسجلون حالياً
            </div>
          ) : (
            suppliers.map((s) => (
              <div
                key={s.id}
                className="bg-white rounded-[16px] border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between space-y-4 hover:border-purple-200 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">{s.name}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        s.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {s.active ? 'نشط' : 'متوقف'}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-400">المسؤول:</span>
                      <span className="font-semibold">{s.contactPerson}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-mono" dir="ltr">{s.phone}</span>
                    </div>
                    {s.email && (
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-mono text-[11px]" dir="ltr">{s.email}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>{s.location}</span>
                    </div>
                  </div>

                  {/* Supplied Categories */}
                  <div className="p-2.5 bg-slate-50 rounded-xl space-y-1">
                    <span className="text-[10px] text-slate-400 block">الأصناف الموردة:</span>
                    <div className="flex flex-wrap gap-1">
                      {s.suppliedCategories.map((cat, i) => (
                        <span key={i} className="px-2 py-0.5 rounded bg-white text-slate-700 text-[10px] border border-slate-200">
                          {cat}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500">
                    شروط السداد: <strong className="text-slate-700">{s.paymentTerms}</strong>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] text-slate-400">
                    مسجل منذ {new Date(s.createdAt).toLocaleDateString('ar-EG')}
                  </span>

                  <div className="flex items-center gap-1">
                    {hasPermission('flower.manage_products') && (
                      <>
                        <button
                          onClick={() => {
                            setEditingSupplier(s);
                            setSupplierModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#582F8E] hover:bg-purple-50 transition-colors cursor-pointer"
                          title="تعديل المورد"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteSupplier(s.id, s.name)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="حذف المورد"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Delivery Zones Grid */}
      {activeTab === 'zones' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {deliveryZones.length === 0 ? (
            <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-[16px] border border-slate-200/80">
              لا توجد مناطق توصيل مسجلة حالياً
            </div>
          ) : (
            deliveryZones.map((z) => (
              <div
                key={z.id}
                className="bg-white rounded-[16px] border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-bold text-slate-800 text-sm">{z.zoneName}</h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        z.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {z.active ? 'نشط' : 'معطل'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                    <Clock className="w-3.5 h-3.5" />
                    وقت التوصيل المقدر: {z.estimatedDeliveryMinutes} دقيقة
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 block">رسوم التوصيل المعتمدة</span>
                    <span className="text-base font-black text-[#582F8E]">
                      {z.fee} {currency || 'ج.م'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {hasPermission('flower.manage_services') && (
                      <>
                        <button
                          onClick={() => {
                            setEditingZone(z);
                            setZoneModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#582F8E] hover:bg-purple-50 transition-colors cursor-pointer"
                          title="تعديل النطاق"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteZone(z.id, z.zoneName)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="حذف النطاق"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Modals */}
      {supplierModalOpen && (
        <FlowerSupplierModal
          isOpen={supplierModalOpen}
          onClose={() => setSupplierModalOpen(false)}
          onSuccess={() => setSupplierModalOpen(false)}
          supplier={editingSupplier}
        />
      )}

      {zoneModalOpen && (
        <FlowerDeliveryZoneModal
          isOpen={zoneModalOpen}
          onClose={() => setZoneModalOpen(false)}
          onSuccess={() => setZoneModalOpen(false)}
          zone={editingZone}
        />
      )}
    </div>
  );
};
