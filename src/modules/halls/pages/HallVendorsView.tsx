import React, { useState } from 'react';
import {
  Truck,
  Search,
  Plus,
  Star,
  Phone,
  Shield,
  FileCheck,
  CheckCircle2,
  Clock,
  Zap,
  DollarSign,
  AlertTriangle,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { hallV2Storage } from '../services/hallV2Storage';
import { HallVendor, HallVendorPermit, HallEventVendorAssignment } from '../types/v2';
import { Button } from '../../../components/common/Button';
import { VendorModal } from '../components/VendorModal';
import { storage } from '../../../services/storage';

export const HallVendorsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const [vendors, setVendors] = useState<HallVendor[]>(() =>
    hallV2Storage.getVendors(currentBusiness?.id, currentBranchId)
  );
  const [permits, setPermits] = useState<HallVendorPermit[]>(() =>
    hallV2Storage.getVendorPermits(undefined, currentBusiness?.id)
  );
  const [assignments, setAssignments] = useState<HallEventVendorAssignment[]>(() =>
    hallV2Storage.getVendorAssignments(undefined, currentBusiness?.id)
  );

  const [activeTab, setActiveTab] = useState<'catalog' | 'permits' | 'assignments'>('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Modal state
  const [isVendorModalOpen, setIsVendorModalOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<HallVendor | null>(null);

  // New Permit Modal state
  const [isPermitModalOpen, setIsPermitModalOpen] = useState(false);
  const [selectedVendorForPermit, setSelectedVendorForPermit] = useState<HallVendor | null>(null);
  const [permitEntryTime, setPermitEntryTime] = useState('16:00');
  const [permitWattage, setPermitWattage] = useState('6000');
  const [permitDeposit, setPermitDeposit] = useState('2000');
  const [permitNotes, setPermitNotes] = useState('التزام بنقاط التأريض الكهربائي وقواعد السلامة');

  const refreshData = () => {
    setVendors(hallV2Storage.getVendors(currentBusiness?.id, currentBranchId));
    setPermits(hallV2Storage.getVendorPermits(undefined, currentBusiness?.id));
    setAssignments(hallV2Storage.getVendorAssignments(undefined, currentBusiness?.id));
  };

  const handleSaveVendor = (v: HallVendor) => {
    hallV2Storage.saveVendor(v);
    refreshData();
  };

  const handleCreatePermit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVendorForPermit) return;

    const newPermit: HallVendorPermit = {
      id: 'vperm_' + Date.now(),
      bookingId: 'book_baron_demo_1',
      businessId: currentBusiness?.id || 'biz_halls_baron',
      vendorId: selectedVendorForPermit.id,
      vendorName: selectedVendorForPermit.name,
      vendorType: selectedVendorForPermit.category,
      contactPerson: selectedVendorForPermit.contactPerson,
      phone: selectedVendorForPermit.phone,
      entryTime: permitEntryTime,
      permitStatus: 'approved',
      electricalLoadWatts: parseInt(permitWattage) || 5000,
      securityDepositHeld: parseFloat(permitDeposit) || 0,
      rulesAcknowledged: true,
      notes: permitNotes,
      createdAt: new Date().toISOString(),
    };

    hallV2Storage.saveVendorPermit(newPermit);
    setIsPermitModalOpen(false);
    refreshData();
  };

  const filteredVendors = vendors.filter((v) => {
    const matchesSearch =
      v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.contactPerson.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.phone.includes(searchQuery);
    const matchesCategory = categoryFilter === 'all' || v.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const categoryLabels: Record<string, string> = {
    sound_lighting: 'صوت وإضاءة',
    photography: 'تصوير وسينما',
    zaffa: 'فرق زفة',
    dj: 'دي جي وفنانين',
    decoration: 'كوشة وديكور',
    florist: 'زهور طبيعية',
    catering: 'تموين وبوفيه',
    cake: 'تورتات زفاف',
    security: 'أمن وحراسة',
    valet: 'فاليه وسيارات',
    furniture_rental: 'تأجير أثاث',
    cleaning: 'نظافة',
    maintenance: 'صيانة',
    other: 'أخرى',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
            <Truck className="w-5 h-5 text-[#582F8E]" />
            <span>إدارة الموردين الخارجيين والتصاريح (Vendor Master & Logistics)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            دليل الموردين المعتمدين (صوت، تصوير، زفة، ديكور)، جداول التكليف، وتصاريح الدخول مع أحمال الكهرباء والتأمين.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
            <button
              onClick={() => setActiveTab('catalog')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                activeTab === 'catalog' ? 'bg-white text-[#582F8E] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              دليل الموردين ({vendors.length})
            </button>
            <button
              onClick={() => setActiveTab('permits')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                activeTab === 'permits' ? 'bg-white text-[#582F8E] shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              تصاريح الدخول ({permits.length})
            </button>
          </div>

          <Button
            variant="primary"
            onClick={() => {
              setEditingVendor(null);
              setIsVendorModalOpen(true);
            }}
            icon={<Plus className="w-4 h-4" />}
          >
            إضافة مورد جديد
          </Button>
        </div>
      </div>

      {activeTab === 'catalog' ? (
        <>
          {/* Search & Category Filter */}
          <div className="bg-white p-4 rounded-[16px] border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center gap-3 justify-between">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
              <input
                type="text"
                placeholder="بحث باسم المورد أو المسؤول..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pr-9 pl-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-[#582F8E]"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto">
              <button
                onClick={() => setCategoryFilter('all')}
                className={`px-2.5 py-1 text-xs rounded-md font-medium whitespace-nowrap transition-colors ${
                  categoryFilter === 'all' ? 'bg-[#582F8E] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                الكل
              </button>
              {Object.keys(categoryLabels).slice(0, 7).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1 text-xs rounded-md font-medium whitespace-nowrap transition-colors ${
                    categoryFilter === cat ? 'bg-[#582F8E] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {categoryLabels[cat]}
                </button>
              ))}
            </div>
          </div>

          {/* Vendors Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredVendors.map((vendor) => (
              <div
                key={vendor.id}
                className="bg-white rounded-[16px] border border-slate-200 p-4 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-3.5"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] text-purple-700 font-bold block">
                        {categoryLabels[vendor.category] || vendor.category}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900">{vendor.name}</h3>
                    </div>
                    <div className="flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded text-amber-700 text-xs font-bold">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{vendor.rating}</span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-600 space-y-1 pt-1">
                    <p className="flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                      <span>المسؤول: <strong>{vendor.contactPerson}</strong></span>
                    </p>
                    <p className="flex items-center gap-1.5 font-mono">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{vendor.phone}</span>
                    </p>
                    {vendor.paymentTerms && (
                      <p className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded border border-slate-100">
                        شروط الدفع: {vendor.paymentTerms}
                      </p>
                    )}
                  </div>

                  {/* Registered Services */}
                  {vendor.services.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <span className="text-[10px] text-slate-400 block font-medium">الخدمات المسجلة:</span>
                      <div className="space-y-1">
                        {vendor.services.slice(0, 2).map((s) => (
                          <div key={s.id} className="flex justify-between text-[11px] bg-purple-50/50 p-1.5 rounded">
                            <span className="truncate max-w-[170px] text-slate-800">{s.serviceName}</span>
                            <span className="font-mono font-bold text-[#582F8E]">
                              {s.basePrice.toLocaleString()} {currency}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 text-xs"
                    onClick={() => {
                      setSelectedVendorForPermit(vendor);
                      setIsPermitModalOpen(true);
                    }}
                    icon={<Shield className="w-3.5 h-3.5" />}
                  >
                    إصدار تصريح دخول
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={() => {
                      setEditingVendor(vendor);
                      setIsVendorModalOpen(true);
                    }}
                  >
                    تعديل
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        /* Permits View */
        <div className="bg-white rounded-[16px] border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#582F8E]" />
              <span>تصاريح دخول الموردين والمعدات للقاعة (Site Access Permits)</span>
            </h3>
            <span className="text-xs text-slate-500 font-mono">عدد التصاريح: {permits.length}</span>
          </div>

          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="p-3 font-bold">اسم المورد</th>
                <th className="p-3 font-bold">التصنيف</th>
                <th className="p-3 font-bold">المسؤول والهاتف</th>
                <th className="p-3 font-bold">وقت الدخول</th>
                <th className="p-3 font-bold">الحمل الكهربائي</th>
                <th className="p-3 font-bold">تأمين السلامة</th>
                <th className="p-3 font-bold">الحالة</th>
                <th className="p-3 font-bold">ملاحظات الفحص</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {permits.map((permit) => (
                <tr key={permit.id} className="hover:bg-slate-50/60">
                  <td className="p-3 font-bold text-slate-900">{permit.vendorName}</td>
                  <td className="p-3 text-slate-600">{categoryLabels[permit.vendorType] || permit.vendorType}</td>
                  <td className="p-3">
                    <div>{permit.contactPerson}</div>
                    <span className="font-mono text-slate-400">{permit.phone}</span>
                  </td>
                  <td className="p-3 font-mono">{permit.entryTime}</td>
                  <td className="p-3 font-mono text-amber-700">
                    {permit.electricalLoadWatts ? `${permit.electricalLoadWatts.toLocaleString()} واط` : 'غير محدد'}
                  </td>
                  <td className="p-3 font-mono font-bold text-[#582F8E]">
                    {permit.securityDepositHeld ? `${permit.securityDepositHeld.toLocaleString()} ${currency}` : 'لا يوجد'}
                  </td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded font-bold text-[11px] bg-emerald-50 text-emerald-700">
                      معتمد ومصرح
                    </span>
                  </td>
                  <td className="p-3 text-slate-500 text-[11px] max-w-xs truncate">{permit.notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Vendor Master Modal */}
      {isVendorModalOpen && (
        <VendorModal
          isOpen={isVendorModalOpen}
          onClose={() => setIsVendorModalOpen(false)}
          vendor={editingVendor}
          onSave={handleSaveVendor}
        />
      )}

      {/* Issue Permit Modal */}
      {isPermitModalOpen && selectedVendorForPermit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-[20px] max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Shield className="w-5 h-5 text-[#582F8E]" />
              <span>إصدار تصريح دخول معدات • {selectedVendorForPermit.name}</span>
            </h3>

            <form onSubmit={handleCreatePermit} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">وقت الدخول المصرح به للقاعة</label>
                <input
                  type="time"
                  value={permitEntryTime}
                  onChange={(e) => setPermitEntryTime(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg font-mono"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">الحمل الكهربائي المطلوب (واط)</label>
                <input
                  type="number"
                  value={permitWattage}
                  onChange={(e) => setPermitWattage(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg font-mono"
                  placeholder="مثال: 6000"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">تأمين السلامة والأجهزة (ج.م)</label>
                <input
                  type="number"
                  value={permitDeposit}
                  onChange={(e) => setPermitDeposit(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg font-mono"
                  placeholder="2000"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">اشتراطات السلامة وملاحظات الفحص</label>
                <textarea
                  value={permitNotes}
                  onChange={(e) => setPermitNotes(e.target.value)}
                  rows={2}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <Button variant="outline" type="button" onClick={() => setIsPermitModalOpen(false)}>
                  إلغاء
                </Button>
                <Button variant="primary" type="submit">
                  اعتماد التصريح
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
