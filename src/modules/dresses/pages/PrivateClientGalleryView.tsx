import React, { useState, useMemo } from 'react';
import {
  Lock,
  Plus,
  Search,
  Eye,
  Trash2,
  Calendar,
  User,
  Sparkles,
  Camera,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../../../components/common/Button';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Modal } from '../../../components/common/Modal';
import { dressV2Storage } from '../services/dressV2Storage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { PrivateClientMediaItem } from '../types/v2';

export const PrivateClientGalleryView: React.FC = () => {
  const { currentBusiness, currentProvider, currentUser, hasPermission } = useAuth();
  const customers = storage.getCustomers(currentProvider?.id);
  const bookings = storage.getBookings(currentBusiness?.id);

  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(customers[0]?.id || '');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const clientMedia = useMemo(() => {
    return dressV2Storage.getClientMedia(selectedCustomerId, undefined, currentBusiness?.id);
  }, [selectedCustomerId, currentBusiness?.id, refreshKey]);

  // Form state
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaType, setMediaType] = useState<PrivateClientMediaItem['mediaType']>('fitting_photo');
  const [stage, setStage] = useState('البروفة الأولى');
  const [caption, setCaption] = useState('');

  const handleSaveMedia = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaUrl || !selectedCustomerId) return;
    if (!currentBusiness?.id) return;

    const item: PrivateClientMediaItem = {
      id: 'media_' + Date.now(),
      businessId: currentBusiness.id,
      customerId: selectedCustomerId,
      bookingId: 'bk_active',
      mediaType,
      url: mediaUrl,
      caption,
      stage,
      uploadedByEmployeeId: currentUser?.id || 'usr_employee_1',
      uploadedAt: new Date().toISOString(),
      isPrivateToClient: true,
    };

    dressV2Storage.saveClientMedia(item);
    setMediaUrl('');
    setCaption('');
    setIsUploadModalOpen(false);
    setRefreshKey((k) => k + 1);
  };

  const handleDeleteMedia = (id: string) => {
    if (window.confirm('هل أنت متأكد من حذف هذه الصورة الخاصة؟')) {
      dressV2Storage.deleteClientMedia(id);
      setRefreshKey((k) => k + 1);
    }
  };

  const activeCustomer = customers.find((c) => c.id === selectedCustomerId);

  return (
    <div className="space-y-6 text-[#1E293B] font-['Cairo']">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B] tracking-tight flex items-center gap-2">
            معرض العروس الخاص والمحمي (Private Client Gallery)
            <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full flex items-center gap-1">
              <Lock className="w-3 h-3" />
              خاص ومحمي افتراضياً
            </span>
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            توثيق مراحل بروفات القياس، صور تطور التعديلات الخياطية، وتنسيقات الإكسسوارات لكل عروس على حدة
          </p>
        </div>

        {hasPermission('dress.create') && (
          <Button
            variant="primary"
            icon={<Camera className="w-4 h-4" />}
            onClick={() => setIsUploadModalOpen(true)}
          >
            إضافة لقطة توثيقية جديدة
          </Button>
        )}
      </div>

      {/* Customer Selector Bar */}
      <div className="p-4 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="w-full sm:w-80">
          <Select
            label="اختيار العروس لاستعراض ألبومها الخاص"
            value={selectedCustomerId}
            onChange={(e) => setSelectedCustomerId(e.target.value)}
            options={customers.map((c) => ({
              value: c.id,
              label: `${c.name} (${c.phone})`,
            }))}
          />
        </div>

        {activeCustomer && (
          <div className="text-xs text-[#64748B] flex items-center gap-2 bg-[#F8FAFC] px-3 py-2 rounded-xl border border-[#E2E8F0]">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>
              ألبوم موثق للعميلة: <strong className="text-[#1E293B]">{activeCustomer.name}</strong> ({clientMedia.length} لقطات)
            </span>
          </div>
        )}
      </div>

      {/* Media Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {clientMedia.length === 0 ? (
          <div className="sm:col-span-3 p-12 text-center bg-white rounded-2xl border border-[#E2E8F0] text-xs text-[#94A3B8] space-y-2">
            <div className="w-12 h-12 rounded-full bg-purple-50 text-[#582F8E] flex items-center justify-center mx-auto">
              <Camera className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-[#1E293B]">لا توجد صور موثقة لهذه العروس حتى الآن</h4>
            <p>أضيفي صور تجربة البروفة، أطوال الحافة، وتنسيقات التاج والطرحة لتوثيق تفاصيل العقد.</p>
            <Button
              variant="outline"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => setIsUploadModalOpen(true)}
            >
              إضافة أول لقطة بروفة
            </Button>
          </div>
        ) : (
          clientMedia.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs overflow-hidden flex flex-col justify-between"
            >
              <div className="relative h-64 bg-slate-100 overflow-hidden">
                <img
                  src={item.url}
                  alt={item.caption}
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                />
                <span className="absolute top-3 right-3 text-[10px] font-bold px-2 py-0.5 bg-black/60 text-white backdrop-blur-xs rounded-full">
                  {item.stage}
                </span>
                <span className="absolute bottom-3 left-3 text-[10px] font-bold px-2 py-0.5 bg-purple-900/80 text-purple-100 backdrop-blur-xs rounded-full">
                  {item.mediaType === 'fitting_photo'
                    ? 'صورة بروفة قياس'
                    : item.mediaType === 'accessory_matching'
                    ? 'تنسيق إكسسوار'
                    : item.mediaType === 'alteration_progression'
                    ? 'مرحلة خياطة'
                    : 'الإطلالة النهائية'}
                </span>
              </div>

              <div className="p-4 space-y-2">
                <p className="text-xs font-bold text-[#1E293B]">{item.caption}</p>
                <div className="text-[10px] text-[#94A3B8] flex items-center justify-between">
                  <span>تم التوثيق: {new Date(item.uploadedAt).toLocaleDateString('ar-EG')}</span>
                  <button
                    onClick={() => handleDeleteMedia(item.id)}
                    className="text-rose-500 hover:underline cursor-pointer"
                  >
                    حذف
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Upload Media Modal */}
      <Modal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        title="إضافة لقطة توثيقية لمعرض العروس الخاص"
        maxWidth="md"
      >
        <form onSubmit={handleSaveMedia} className="space-y-4 text-right font-['Cairo']">
          <Input
            label="رابط الصورة (URL) *"
            value={mediaUrl}
            onChange={(e) => setMediaUrl(e.target.value)}
            placeholder="https://..."
            required
          />
          <Select
            label="نوع اللقطة والتصنيف *"
            value={mediaType}
            onChange={(e) => setMediaType(e.target.value as PrivateClientMediaItem['mediaType'])}
            options={[
              { value: 'fitting_photo', label: 'صورة بروفة قياس (Fitting Photo)' },
              { value: 'alteration_progression', label: 'متابعة مراحل الخياطة والتعديل (Alteration)' },
              { value: 'accessory_matching', label: 'تنسيق الطرحة والإكسسوار (Accessory Matching)' },
              { value: 'final_look', label: 'الإطلالة النهائية الكاملة (Final Look)' },
            ]}
          />
          <Input
            label="مرحلة التوثيق"
            value={stage}
            onChange={(e) => setStage(e.target.value)}
            placeholder="e.g. البروفة الأولى، فحص الحافة، تجربة التاج..."
            required
          />
          <Textarea
            label="شرح وتعليق توثيقي"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            rows={2}
            placeholder="ملاحظات العروس، ضبط المشط، راحة الحركة..."
            required
          />

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setIsUploadModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              حفظ في ألبوم العروس
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
