import React, { useState } from 'react';
import {
  CalendarCheck,
  Users,
  Package,
  Search,
  Filter,
  Eye,
  Calendar,
  Building,
  CheckCircle,
  Clock,
} from 'lucide-react';
import { storage } from '../../../../services/storage';
import { Booking, Customer, UserRole } from '../../../../types';

interface OperationsViewProps {
  currentAdmin: { id: string; role: UserRole; name?: string };
  onRefresh: () => void;
}

export const OperationsView: React.FC<OperationsViewProps> = ({ currentAdmin, onRefresh }) => {
  const [activeTab, setActiveTab] = useState<'bookings' | 'customers' | 'inventory'>('bookings');
  const [searchTerm, setSearchTerm] = useState('');
  const [businessFilter, setBusinessFilter] = useState('all');

  const businesses = storage.getBusinesses();
  const bookings = storage.getBookings();
  const customers = storage.getCustomers();
  const products = storage.getProducts();

  const filteredBookings = bookings.filter((b) => {
    const matchesSearch =
      b.bookingNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.notes?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesBiz = businessFilter === 'all' || b.businessId === businessFilter;
    return matchesSearch && matchesBiz;
  });

  const filteredCustomers = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone.includes(searchTerm) ||
      c.city.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Sub-nav Tabs */}
      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
        <div className="flex items-center gap-2">
          {[
            { id: 'bookings', label: 'الحجوزات التشغيلية الموحدة' },
            { id: 'customers', label: 'سجل العملاء المركزي' },
            { id: 'inventory', label: 'المخزون والمنتجات' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 rounded-[10px] text-xs font-bold transition ${
                activeTab === tab.id
                  ? 'bg-[#582F8E] text-white shadow-xs'
                  : 'bg-white text-[#64748B] hover:text-[#1E293B] border border-[#E2E8F0]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="text-xs text-[#64748B]">
          إجمالي الحجوزات: <span className="font-bold text-[#1E293B]">{bookings.length}</span>
        </div>
      </div>

      {/* Tab 1: Bookings */}
      {activeTab === 'bookings' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-[#64748B] absolute right-3 top-3" />
              <input
                type="text"
                placeholder="بحث برقم الحجز أو الملاحظات..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pr-9 pl-3 py-2 text-xs border border-[#E2E8F0] rounded-[10px] focus:outline-none focus:border-[#582F8E] bg-[#F8FAFC]"
              />
            </div>
            <div className="flex items-center gap-2 w-full md:w-auto">
              <span className="text-xs text-[#64748B]">المنشأة:</span>
              <select
                value={businessFilter}
                onChange={(e) => setBusinessFilter(e.target.value)}
                className="text-xs border border-[#E2E8F0] rounded-[10px] px-3 py-2 bg-white text-[#1E293B] focus:outline-none focus:border-[#582F8E]"
              >
                <option value="all">كافة المنشآت والأنشطة</option>
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.type})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-[#F8FAFC]">
                  <th className="py-3 px-3">رقم الحجز</th>
                  <th className="py-3 px-3">المنشأة والنشاط</th>
                  <th className="py-3 px-3">العميل</th>
                  <th className="py-3 px-3">تاريخ الفعالية</th>
                  <th className="py-3 px-3">القيمة الإجمالية</th>
                  <th className="py-3 px-3">حالة الحجز</th>
                  <th className="py-3 px-3">حالة السداد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredBookings.map((b) => {
                  const biz = businesses.find((bx) => bx.id === b.businessId);
                  const cust = customers.find((c) => c.id === b.customerId);
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-3 font-mono font-bold text-[#582F8E]">{b.bookingNumber}</td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-[#1E293B]">{biz?.name || b.businessId}</div>
                        <div className="text-[10px] text-[#64748B] font-mono">{biz?.type}</div>
                      </td>
                      <td className="py-3 px-3 text-[#1E293B] font-medium">{cust?.name || b.customerId}</td>
                      <td className="py-3 px-3 text-[#64748B]">{b.eventDate}</td>
                      <td className="py-3 px-3 font-bold text-[#1E293B]">
                        {b.totalAmount.toLocaleString('en-US')} ج.م
                      </td>
                      <td className="py-3 px-3">
                        <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[11px] font-semibold">
                          {b.status}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="text-purple-700 bg-purple-50 px-2 py-0.5 rounded text-[11px] font-semibold">
                          {b.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Customers */}
      {activeTab === 'customers' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="relative w-72">
              <Search className="w-4 h-4 text-[#64748B] absolute right-3 top-3" />
              <input
                type="text"
                placeholder="بحث بالاسم أو الهاتف..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pr-9 pl-3 py-2 text-xs border border-[#E2E8F0] rounded-[10px] focus:outline-none focus:border-[#582F8E] bg-[#F8FAFC]"
              />
            </div>
            <span className="text-xs text-[#64748B]">{filteredCustomers.length} عميل</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-[#F8FAFC]">
                  <th className="py-3 px-3">اسم العميل / العريس</th>
                  <th className="py-3 px-3">الهاتف والمدينة</th>
                  <th className="py-3 px-3">تاريخ الزفاف</th>
                  <th className="py-3 px-3">عدد الحجوزات</th>
                  <th className="py-3 px-3">إجمالي الإنفاق (Canonical)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredCustomers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-3 font-medium text-[#1E293B]">
                      <div>{c.name}</div>
                      {c.groomName && <div className="text-[10px] text-[#64748B]">العريس: {c.groomName}</div>}
                    </td>
                    <td className="py-3 px-3 text-[#64748B]">
                      <div>{c.phone}</div>
                      <div className="text-[10px]">{c.city}</div>
                    </td>
                    <td className="py-3 px-3 text-[#1E293B] font-medium">{c.weddingDate || 'غير محدد'}</td>
                    <td className="py-3 px-3 font-bold text-[#582F8E]">{c.totalBookings} حجز</td>
                    <td className="py-3 px-3 font-bold text-emerald-700">
                      {(c.totalSpent || 0).toLocaleString('en-US')} ج.م
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Inventory */}
      {activeTab === 'inventory' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1E293B]">كتالوج المخزون والقطع عبر الأنشطة</h3>
            <span className="text-xs text-[#64748B]">{products.length} قطعة معتمدة</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.slice(0, 9).map((p) => (
              <div key={p.id} className="border border-[#E2E8F0] rounded-[14px] p-4 bg-[#F8FAFC] space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-xs text-[#1E293B]">{p.name}</h4>
                    <span className="font-mono text-[10px] text-[#64748B]">SKU: {p.sku}</span>
                  </div>
                  <span className="text-[11px] font-semibold text-[#582F8E] bg-purple-50 px-2 py-0.5 rounded">
                    {p.businessType}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#64748B] pt-2 border-t border-slate-200">
                  <span>المتاح: <strong className="text-[#1E293B]">{p.availableQuantity}</strong> من {p.stockQuantity}</span>
                  <span className="font-bold text-[#1E293B]">{p.rentalPrice ? `${p.rentalPrice} ج.م إيجار` : `${p.salePrice} ج.م بيع`}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
