import React, { useState, useEffect, useMemo } from 'react';
import { Modal } from '../../../components/common/Modal';
import { Input, Select, Textarea } from '../../../components/common/FormInputs';
import { Button } from '../../../components/common/Button';
import { DJEvent, DJEventStatus, DJCrewAssignment, DJEquipmentAssignment, DJEventTimelineMilestone } from '../types/v2';
import { djV2Storage } from '../services/djV2Storage';
import { djStorage } from '../services/djStorage';
import { storage } from '../../../services/storage';
import { useAuth } from '../../../context/AuthContext';
import { Radio, Calendar, Clock, MapPin, Users, Speaker, AlertTriangle, CheckCircle, ShieldCheck, Plus, Trash2 } from 'lucide-react';

interface DJEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventToEdit?: DJEvent | null;
  onSaved: () => void;
}

export const DJEventModal: React.FC<DJEventModalProps> = ({
  isOpen,
  onClose,
  eventToEdit,
  onSaved,
}) => {
  const { currentBusiness, currentBranchId, currentProvider, currency, hasPermission } = useAuth();
  const businessId = currentBusiness?.id;
  const branchId = currentBranchId !== 'all' ? currentBranchId : undefined;

  const [bookingId, setBookingId] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [setupStartTime, setSetupStartTime] = useState('16:00');
  const [soundcheckStartTime, setSoundcheckStartTime] = useState('18:00');
  const [eventStartTime, setEventStartTime] = useState('20:00');
  const [eventEndTime, setEventEndTime] = useState('01:00');
  const [breakdownEndTime, setBreakdownEndTime] = useState('02:30');
  const [venueName, setVenueName] = useState('');
  const [venueAddress, setVenueAddress] = useState('');
  const [venueContactName, setVenueContactName] = useState('');
  const [venueContactPhone, setVenueContactPhone] = useState('');
  const [eventType, setEventType] = useState<DJEvent['eventType']>('wedding');
  const [operationalStatus, setOperationalStatus] = useState<DJEventStatus>('scheduled');
  const [preparationBufferMinutes, setPreparationBufferMinutes] = useState('90');
  const [teardownBufferMinutes, setTeardownBufferMinutes] = useState('60');
  const [technicalRequirements, setTechnicalRequirements] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [crewAssignments, setCrewAssignments] = useState<DJCrewAssignment[]>([]);
  const [equipmentAssignments, setEquipmentAssignments] = useState<DJEquipmentAssignment[]>([]);
  const [timelineMilestones, setTimelineMilestones] = useState<DJEventTimelineMilestone[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Available Bookings
  const bookings = useMemo(() => {
    if (!businessId) return [];
    return storage.getBookings(businessId, branchId).filter((b) => b.status !== 'cancelled');
  }, [businessId, branchId, isOpen]);

  // Available Crew Members
  const crewList = useMemo(() => {
    if (!businessId) return [];
    return djV2Storage.getCrew(businessId, branchId);
  }, [businessId, branchId, isOpen]);

  // Available Equipment
  const equipmentCatalog = useMemo(() => {
    if (!businessId) return [];
    return djV2Storage.getEquipment(businessId, branchId);
  }, [businessId, branchId, isOpen]);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      if (eventToEdit) {
        setBookingId(eventToEdit.bookingId);
        setEventDate(eventToEdit.eventDate);
        setSetupStartTime(eventToEdit.setupStartTime);
        setSoundcheckStartTime(eventToEdit.soundcheckStartTime);
        setEventStartTime(eventToEdit.eventStartTime);
        setEventEndTime(eventToEdit.eventEndTime);
        setBreakdownEndTime(eventToEdit.breakdownEndTime);
        setVenueName(eventToEdit.venueName);
        setVenueAddress(eventToEdit.venueAddress || '');
        setVenueContactName(eventToEdit.venueContactName || '');
        setVenueContactPhone(eventToEdit.venueContactPhone || '');
        setEventType(eventToEdit.eventType);
        setOperationalStatus(eventToEdit.operationalStatus);
        setPreparationBufferMinutes(String(eventToEdit.preparationBufferMinutes || 90));
        setTeardownBufferMinutes(String(eventToEdit.teardownBufferMinutes || 60));
        setTechnicalRequirements(eventToEdit.technicalRequirements || '');
        setSpecialInstructions(eventToEdit.specialInstructions || '');
        setCrewAssignments(eventToEdit.crewAssignments || []);
        setEquipmentAssignments(eventToEdit.equipmentAssignments || []);
        setTimelineMilestones(eventToEdit.timelineMilestones || []);
      } else {
        const defaultBooking = bookings[0];
        setBookingId(defaultBooking?.id || '');
        setEventDate(defaultBooking?.eventDate || new Date().toISOString().split('T')[0]);
        setSetupStartTime('16:00');
        setSoundcheckStartTime('18:00');
        setEventStartTime(defaultBooking?.startTime || '20:00');
        setEventEndTime(defaultBooking?.endTime || '01:00');
        setBreakdownEndTime('02:30');
        setVenueName(defaultBooking?.djDetails?.venueName || 'فندق ماريوت الزمالك');
        setVenueAddress('');
        setVenueContactName('');
        setVenueContactPhone('');
        setEventType('wedding');
        setOperationalStatus('scheduled');
        setPreparationBufferMinutes('90');
        setTeardownBufferMinutes('60');
        setTechnicalRequirements('');
        setSpecialInstructions('');
        setCrewAssignments([]);
        setEquipmentAssignments([]);
        setTimelineMilestones([
          { id: 'm1', label: 'وصول مهندسي الصوت وتفريغ السيارات', plannedTime: '16:00', completed: false },
          { id: 'm2', label: 'تركيب الترسات والإضاءة والمسرح', plannedTime: '17:00', completed: false },
          { id: 'm3', label: 'فحص الترددات والمايكات (Soundcheck)', plannedTime: '18:30', completed: false },
          { id: 'm4', label: 'جاهزية طاقم الدي جي واستقبال القاعة', plannedTime: '19:45', completed: false },
          { id: 'm5', label: 'زفة العروسين ودخلة القاعة الرئيسية', plannedTime: '21:00', completed: false },
          { id: 'm6', label: 'رقصة السلو (First Dance)', plannedTime: '21:45', completed: false },
          { id: 'm7', label: 'فقرة تقطيع التورتة والميكس الشبابي', plannedTime: '23:00', completed: false },
          { id: 'm8', label: 'ختام الحفل وفك المعدات للتحميل', plannedTime: '01:00', completed: false },
        ]);
      }
    }
  }, [isOpen, eventToEdit, bookings]);

  // Add crew assignment
  const handleAddCrew = (memberId: string) => {
    const member = crewList.find((c) => c.id === memberId);
    if (!member) return;

    // Check Core Employee status
    const eligibility = djV2Storage.validateCrewEligibility(member.id);
    if (!eligibility.isEligible) {
      setErrorMsg(`تعذر إسناد العضو (${member.name}): ${eligibility.reason}`);
      return;
    }

    if (crewAssignments.some((c) => c.crewMemberId === member.id)) {
      setErrorMsg('هذا العضو مضاف بالفعل لطاقم هذا الحفل.');
      return;
    }

    setCrewAssignments([
      ...crewAssignments,
      {
        crewMemberId: member.id,
        crewName: member.name,
        role: member.role,
        compensationAmount: member.defaultCompensationRate || 1500,
        callTime: setupStartTime,
        releaseTime: breakdownEndTime,
      },
    ]);
  };

  const handleRemoveCrew = (idx: number) => {
    setCrewAssignments(crewAssignments.filter((_, i) => i !== idx));
  };

  // Add equipment assignment
  const handleAddEquipment = (eqId: string) => {
    const eq = equipmentCatalog.find((e) => e.id === eqId);
    if (!eq) return;

    if (equipmentAssignments.some((e) => e.equipmentId === eq.id)) {
      setErrorMsg('هذه المعدة مضافة بالفعل للحدث.');
      return;
    }

    // Availability validation check
    const avail = djV2Storage.checkEquipmentAvailability(
      eq.id,
      eventDate,
      setupStartTime,
      breakdownEndTime,
      1,
      eventToEdit?.id
    );

    if (!avail.isAvailable) {
      setErrorMsg(avail.conflictReason || 'المعدة غير متاحة في هذا التوقيت.');
      return;
    }

    setEquipmentAssignments([
      ...equipmentAssignments,
      {
        equipmentId: eq.id,
        equipmentName: eq.name,
        category: eq.category,
        isSerialized: eq.isSerialized,
        serialNumber: eq.serialNumber,
        quantity: 1,
        rentalPricePerUnit: eq.rentalPrice || 0,
        status: 'reserved',
      },
    ]);
  };

  const handleRemoveEquipment = (idx: number) => {
    setEquipmentAssignments(equipmentAssignments.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!currentBusiness?.id || !currentProvider?.id) {
      setErrorMsg('سياق المنشأة والمزود غير متوفر.');
      return;
    }
    if (!bookingId) {
      setErrorMsg('يرجى اختيار العقد التجاري المرتبط بهذا الحدث.');
      return;
    }
    if (!eventDate || !eventStartTime || !eventEndTime) {
      setErrorMsg('يرجى تحديد تاريخ وأوقات الحفل.');
      return;
    }

    const selectedBooking = bookings.find((b) => b.id === bookingId);
    const bookingNumber = selectedBooking?.bookingNumber || `BK-${bookingId.slice(-6)}`;

    try {
      const event: DJEvent = {
        id: eventToEdit?.id || `evt_dj_${Date.now()}`,
        bookingId,
        bookingNumber,
        businessId: currentBusiness.id,
        branchId: branchId || currentBranchId || 'all',
        providerId: currentProvider.id,
        eventDate,
        setupStartTime,
        soundcheckStartTime,
        eventStartTime,
        eventEndTime,
        breakdownEndTime,
        crossesMidnight: eventStartTime > eventEndTime,
        preparationBufferMinutes: Number(preparationBufferMinutes) || 90,
        teardownBufferMinutes: Number(teardownBufferMinutes) || 60,
        venueName: venueName.trim() || 'قاعة الحفل',
        venueAddress: venueAddress.trim() || undefined,
        venueContactName: venueContactName.trim() || undefined,
        venueContactPhone: venueContactPhone.trim() || undefined,
        eventType,
        operationalStatus,
        crewAssignments,
        equipmentAssignments,
        technicalRequirements: technicalRequirements.trim() || undefined,
        specialInstructions: specialInstructions.trim() || undefined,
        timelineMilestones,
        createdAt: eventToEdit?.createdAt || new Date().toISOString(),
      };

      djV2Storage.saveEvent(event);
      onSaved();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ أثناء حفظ حدث التشغيل.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={eventToEdit ? 'تعديل بيانات تشغيل الحفل الميداني V2' : 'إنشاء وتسكين حفل دي جي ميداني جديد V2'}
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6 text-slate-800 font-sans" dir="rtl">
        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Section 1: Linked Core Booking & Timings */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-4">
          <div className="flex items-center gap-2 text-purple-900 font-bold border-b border-slate-200 pb-2">
            <Radio className="w-5 h-5 text-purple-700" />
            <span>العقد التجاري وجدول التشغيل الزمني</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                العقد التجاري المرتبط (Core Booking) *
              </label>
              <select
                value={bookingId}
                onChange={(e) => {
                  setBookingId(e.target.value);
                  const b = bookings.find((x) => x.id === e.target.value);
                  if (b) {
                    setEventDate(b.eventDate);
                    setEventStartTime(b.startTime || '20:00');
                    setEventEndTime(b.endTime || '01:00');
                    if (b.djDetails?.venueName) setVenueName(b.djDetails.venueName);
                  }
                }}
                className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-purple-700"
                required
              >
                <option value="">-- اختر العقد التجاري --</option>
                {bookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bookingNumber} - {b.djDetails?.djName || 'حفل دي جي'} ({b.eventDate})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">حالة التشغيل الميدانية *</label>
              <select
                value={operationalStatus}
                onChange={(e) => setOperationalStatus(e.target.value as DJEventStatus)}
                className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-purple-700 font-semibold"
              >
                <option value="scheduled">مجدول رسمياً (Scheduled)</option>
                <option value="setup">مرحلة التركيب والتجهيز (Setup)</option>
                <option value="soundcheck">فحص الصوت والترددات (Soundcheck)</option>
                <option value="live">الحفل لايف ومباشر (Live)</option>
                <option value="breakdown">تفكيك المعدات والتحميل (Breakdown)</option>
                <option value="completed">مكتمل ومستلم بالمخزن (Completed)</option>
                <option value="cancelled">ملغي (Cancelled)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 pt-2">
            <div>
              <label className="block text-xs text-slate-600 mb-1">تاريخ الحفل</label>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2 text-center font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">بدء التركيب (Setup)</label>
              <input
                type="time"
                value={setupStartTime}
                onChange={(e) => setSetupStartTime(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2 text-center font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">فحص الصوت (Check)</label>
              <input
                type="time"
                value={soundcheckStartTime}
                onChange={(e) => setSoundcheckStartTime(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2 text-center font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">بدء الحفل (Live)</label>
              <input
                type="time"
                value={eventStartTime}
                onChange={(e) => setEventStartTime(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2 text-center font-mono font-bold text-purple-900"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">نهاية الحفل</label>
              <input
                type="time"
                value={eventEndTime}
                onChange={(e) => setEventEndTime(e.target.value)}
                className="w-full text-xs bg-white border border-slate-300 rounded-lg p-2 text-center font-mono font-bold text-purple-900"
                required
              />
            </div>
          </div>
        </div>

        {/* Section 2: Venue Details */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
          <div className="flex items-center gap-2 text-purple-900 font-bold border-b border-slate-200 pb-2">
            <MapPin className="w-5 h-5 text-purple-700" />
            <span>بيانات القاعة وموقع الحفل</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-700 mb-1">اسم القاعة أو الفندق *</label>
              <input
                type="text"
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                placeholder="مثال: فندق فورسيزونز نايل بلازا"
                className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-slate-700 mb-1">عنوان القاعة</label>
              <input
                type="text"
                value={venueAddress}
                onChange={(e) => setVenueAddress(e.target.value)}
                placeholder="مثال: كورنيش النيل، جاردن سيتي"
                className="w-full text-sm bg-white border border-slate-300 rounded-xl px-3 py-2"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Crew Assignments */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <div className="flex items-center gap-2 text-purple-900 font-bold">
              <Users className="w-5 h-5 text-purple-700" />
              <span>تسكين طاقم التشغيل والفنيين (Crew)</span>
            </div>
            <select
              onChange={(e) => {
                if (e.target.value) {
                  handleAddCrew(e.target.value);
                  e.target.value = '';
                }
              }}
              className="text-xs bg-white border border-purple-300 text-purple-800 rounded-lg px-2.5 py-1.5 font-medium"
            >
              <option value="">+ إضافة عضو للطاقم</option>
              {crewList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.role}) - {c.isExternalFreelance ? 'حر خارجي' : 'موظف رسمي'}
                </option>
              ))}
            </select>
          </div>

          {crewAssignments.length === 0 ? (
            <p className="text-xs text-slate-500 py-2 text-center">لم يتم تعيين أي أفراد من الطاقم بعد.</p>
          ) : (
            <div className="space-y-2">
              {crewAssignments.map((assignment, idx) => (
                <div key={idx} className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-200 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-800">{assignment.crewName}</span>
                    <span className="text-slate-500">[{assignment.role}]</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1 text-slate-600">
                      <span>الأجر الفعلي:</span>
                      <input
                        type="number"
                        value={assignment.compensationAmount}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 0;
                          const next = [...crewAssignments];
                          next[idx].compensationAmount = val;
                          setCrewAssignments(next);
                        }}
                        className="w-20 text-xs text-center border border-slate-200 rounded p-1 font-bold text-purple-900"
                      />
                      <span>{currency || 'ج.م'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveCrew(idx)}
                      className="text-red-500 hover:text-red-700 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 4: Equipment Assignments */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <div className="flex items-center gap-2 text-purple-900 font-bold">
              <Speaker className="w-5 h-5 text-purple-700" />
              <span>تخصيص معدات الصوت والإضاءة (Equipment)</span>
            </div>
            <select
              onChange={(e) => {
                if (e.target.value) {
                  handleAddEquipment(e.target.value);
                  e.target.value = '';
                }
              }}
              className="text-xs bg-white border border-purple-300 text-purple-800 rounded-lg px-2.5 py-1.5 font-medium"
            >
              <option value="">+ إضافة معدة صوت/إضاءة</option>
              {equipmentCatalog.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  {eq.name} ({eq.category}) {eq.isSerialized ? `[سيريال: ${eq.serialNumber}]` : `[متاح: ${eq.availableQuantity}]`}
                </option>
              ))}
            </select>
          </div>

          {equipmentAssignments.length === 0 ? (
            <p className="text-xs text-slate-500 py-2 text-center">لم يتم تخصيص أي معدات صوتية أو ضوئية بعد.</p>
          ) : (
            <div className="space-y-2">
              {equipmentAssignments.map((assignment, idx) => (
                <div key={idx} className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-200 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-800">{assignment.equipmentName}</span>
                    <span className="text-slate-500">[{assignment.category}]</span>
                    {assignment.isSerialized && (
                      <span className="text-purple-700 font-mono text-[11px]">S/N: {assignment.serialNumber}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1 text-slate-600">
                      <span>الكمية:</span>
                      <input
                        type="number"
                        min="1"
                        value={assignment.quantity}
                        onChange={(e) => {
                          const val = Math.max(1, Number(e.target.value) || 1);
                          const next = [...equipmentAssignments];
                          next[idx].quantity = val;
                          setEquipmentAssignments(next);
                        }}
                        disabled={assignment.isSerialized}
                        className="w-14 text-xs text-center border border-slate-200 rounded p-1 font-bold"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveEquipment(idx)}
                      className="text-red-500 hover:text-red-700 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 5: Technical Requirements & Instructions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">المتطلبات الفنية والكهربائية للقاعة</label>
            <textarea
              rows={3}
              value={technicalRequirements}
              onChange={(e) => setTechnicalRequirements(e.target.value)}
              placeholder="مثال: مخرج كهرباء 3 فاز 380V بجانب المسرح، مسار تحميل عبر مصعد الخدمات..."
              className="w-full text-xs bg-white border border-slate-300 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-purple-700"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">تعليمات وتوجيهات خاصة لطاقم الحفل</label>
            <textarea
              rows={3}
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              placeholder="مثال: يمنع رفع الصوت فوق 95 ديسيبل بعد الساعة 12 ليلاً، الالتزام بالزي الرسمي الأسود..."
              className="w-full text-xs bg-white border border-slate-300 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-purple-700"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
          <Button type="button" variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="submit" className="bg-purple-800 hover:bg-purple-900 text-white font-bold px-6">
            {eventToEdit ? 'حفظ تعديلات الحفل' : 'اعتماد وجدولة الحفل V2'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
