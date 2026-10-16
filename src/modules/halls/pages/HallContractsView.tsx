import React, { useState } from 'react';
import {
  FileCheck,
  Search,
  Plus,
  Calendar,
  PenTool,
  Printer,
  ShieldCheck,
  CheckCircle2,
  Clock,
  User,
  Phone,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { hallV2Storage } from '../services/hallV2Storage';
import { HallContract } from '../types/v2';
import { Button } from '../../../components/common/Button';
import { ContractModal } from '../components/ContractModal';

export const HallContractsView: React.FC = () => {
  const { currentBusiness, currentBranchId, currency } = useAuth();
  const [contracts, setContracts] = useState<HallContract[]>(() =>
    hallV2Storage.getContracts(currentBusiness?.id, currentBranchId)
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingContract, setEditingContract] = useState<HallContract | null>(null);
  const [viewingContract, setViewingContract] = useState<HallContract | null>(null);

  const refreshContracts = () => {
    setContracts(hallV2Storage.getContracts(currentBusiness?.id, currentBranchId));
  };

  const handleSaveContract = (contract: HallContract) => {
    hallV2Storage.saveContract(contract);
    refreshContracts();
  };

  const filteredContracts = contracts.filter((c) => {
    return (
      c.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.contractNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.customerPhone.includes(searchQuery)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1E293B] flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-[#582F8E]" />
            <span>عقود القاعات والتوقيع الإلكتروني (Venue Contracts & E-Sign)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            إبرام وتوثيق عقود القاعات بنماذج وسياسات قابلة للتخصيص، مع توقيع العميل الرقمي المباشر وتحديد شروط التأمين.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => {
            setEditingContract(null);
            setIsModalOpen(true);
          }}
          icon={<Plus className="w-4 h-4" />}
        >
          صياغة عقد جديد
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-[16px] border border-slate-200/80 shadow-xs flex items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
          <input
            type="text"
            placeholder="بحث برقم العقد أو اسم المستأجر..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pr-9 pl-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-hidden focus:border-[#582F8E]"
          />
        </div>

        <span className="text-xs text-slate-500 font-mono">
          إجمالي العقود: <strong>{contracts.length}</strong>
        </span>
      </div>

      {/* Contracts List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredContracts.map((contract) => (
          <div
            key={contract.id}
            className="bg-white rounded-[16px] border border-slate-200 p-4 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-mono text-slate-400 block">{contract.contractNumber}</span>
                  <h3 className="text-sm font-bold text-slate-900">{contract.customerName}</h3>
                </div>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded font-semibold ${
                    contract.status === 'signed'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {contract.status === 'signed' ? 'موقّع إلكترونياً' : 'مسودة'}
                </span>
              </div>

              <div className="text-xs text-slate-600 space-y-1.5 pt-1">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>تاريخ المناسبة: <strong className="text-slate-800">{contract.eventDate}</strong></span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>موعد الإخلاء: <span>{contract.curfewTime}</span></span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-mono">{contract.customerPhone}</span>
                </div>
              </div>

              {/* Financial Box */}
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">قيمة العقد الإجمالية:</span>
                  <span className="font-mono font-bold text-[#582F8E]">
                    {contract.totalAmount.toLocaleString()} {currency}
                  </span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-500">تأمين التلفيات والنظافة:</span>
                  <span className="font-mono font-medium text-slate-700">
                    {contract.securityDepositAmount.toLocaleString()} {currency}
                  </span>
                </div>
              </div>

              {/* Signature status preview */}
              {contract.signatureDataUrl && (
                <div className="p-2 rounded bg-purple-50/50 border border-purple-100/60 flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-1.5 text-[#582F8E] font-medium">
                    <PenTool className="w-3.5 h-3.5" />
                    <span>توقيع معتمد: {contract.signedByName || contract.customerName}</span>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 text-xs"
                onClick={() => setViewingContract(contract)}
                icon={<Printer className="w-3.5 h-3.5" />}
              >
                معاينة العقد
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => {
                  setEditingContract(contract);
                  setIsModalOpen(true);
                }}
              >
                تعديل
              </Button>
            </div>
          </div>
        ))}

        {filteredContracts.length === 0 && (
          <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-[16px] border border-dashed border-slate-200">
            لا توجد عقود مسجلة حالياً. اضغط "صياغة عقد جديد" لإنشاء وتوثيق أول عقد.
          </div>
        )}
      </div>

      {/* Contract Print View Modal */}
      {viewingContract && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-[20px] max-w-2xl w-full p-6 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <span className="text-xs text-purple-700 font-bold">وثيقة عقد استضافة حفل زفاف</span>
                <h3 className="text-lg font-black text-slate-900">{currentBusiness?.name || 'قصر البارون'}</h3>
                <span className="text-xs font-mono text-slate-500">{viewingContract.contractNumber}</span>
              </div>
              <Button variant="outline" size="sm" onClick={() => window.print()} icon={<Printer className="w-4 h-4" />}>
                طباعة العقد
              </Button>
            </div>

            <div className="text-xs leading-relaxed space-y-3 text-slate-700">
              <p>
                تم الاتفاق في يوم <strong className="font-mono">{viewingContract.createdAt.slice(0, 10)}</strong> بين كل من:
              </p>
              <div className="p-3 bg-slate-50 rounded-lg space-y-1">
                <p><strong>الطرف الأول (إدارة القاعة):</strong> {currentBusiness?.name || 'قصر البارون للأفراح والمناسبات'}</p>
                <p>
                  <strong>الطرف الثاني (المستأجر):</strong> السيد/ {viewingContract.customerName} • هاتف:{' '}
                  <span className="font-mono">{viewingContract.customerPhone}</span>
                  {viewingContract.optionalNationalId && (
                    <span> • رقم قومي: <span className="font-mono">{viewingContract.optionalNationalId}</span></span>
                  )}
                </p>
              </div>

              <h4 className="font-bold text-slate-900 pt-2">شروط وبنود التعاقد المتفق عليها:</h4>
              <div className="space-y-2">
                {viewingContract.clauses.map((c, i) => (
                  <div key={c.id} className="p-2 border border-slate-100 rounded text-[11px]">
                    <strong className="text-slate-800">{i + 1}. {c.title}:</strong> {c.body}
                  </div>
                ))}
              </div>

              {/* Signature section */}
              {viewingContract.signatureDataUrl && (
                <div className="pt-4 border-t flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-slate-500 block">توقيع المستأجر الإلكتروني:</span>
                    <strong className="text-xs text-slate-800">{viewingContract.signedByName || viewingContract.customerName}</strong>
                    <span className="text-[10px] text-slate-400 block font-mono">{viewingContract.signedAt}</span>
                  </div>
                  <div className="border border-purple-200 p-2 rounded-lg bg-purple-50/30">
                    <img
                      src={viewingContract.signatureDataUrl}
                      alt="Customer Signature"
                      className="h-14 object-contain"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t pt-4">
              <Button variant="outline" onClick={() => setViewingContract(null)}>
                إغلاق
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Contract Modal */}
      {isModalOpen && (
        <ContractModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          contract={editingContract}
          onSave={handleSaveContract}
        />
      )}
    </div>
  );
};
