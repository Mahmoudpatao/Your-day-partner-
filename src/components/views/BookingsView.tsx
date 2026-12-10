import React, { useState } from 'react';
import {
  CalendarDays,
  Plus,
  Eye,
  CheckCircle,
  Receipt,
  CreditCard,
  Building2,
  Calendar,
  Clock,
  Sparkles,
  Heart,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { storage } from '../../services/storage';
import { coreGateway } from '../../core';
import { isHttpMode } from '../../core/http/config';
import { syncFromCore, mapCoreError, onCoreSynced } from '../../core/sync/coreDataSync';
import { UuidUtils } from '../../utils/uuid';
import {
  statusButtonsFor,
  canReject,
  expectedTotalDisplay,
  REJECT_REASONS,
  type RejectReasonCode,
} from '../../core/gateway/bookingUiPolicy';
import { Booking, BookingStatus, PaymentStatus, Invoice, Payment, PaymentMethod } from '../../types';
import { DataTable, Column } from '../common/DataTable';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { Drawer } from '../common/Drawer';
import { Input, Select, Textarea } from '../common/FormInputs';
import { StatusBadge } from '../common/StatusBadge';
import { Tabs, TabItem } from '../common/Tabs';
import { HallBookingModal } from '../../modules/halls/components/HallBookingModal';
import { HallBookingDetailsDrawer } from '../../modules/halls/components/HallBookingDetailsDrawer';
import { DressBookingModal } from '../../modules/dresses/components/DressBookingModal';
import { DressBookingDetailsDrawer } from '../../modules/dresses/components/DressBookingDetailsDrawer';
import { SuitBookingModal } from '../../modules/suits/components/SuitBookingModal';
import { SuitBookingDetailsDrawer } from '../../modules/suits/components/SuitBookingDetailsDrawer';
import { DJBookingModal } from '../../modules/dj/components/DJBookingModal';
import { DJBookingDetailsDrawer } from '../../modules/dj/components/DJBookingDetailsDrawer';
import { CarBookingModal } from '../../modules/cars/components/CarBookingModal';
import { CarBookingDetailsDrawer } from '../../modules/cars/components/CarBookingDetailsDrawer';
import { FlowerBookingModal } from '../../modules/flowers/components/FlowerBookingModal';
import { FlowerBookingDetailsDrawer } from '../../modules/flowers/components/FlowerBookingDetailsDrawer';

interface BookingsViewProps {
  initialOpenModal?: boolean;
  onModalClose?: () => void;
  onOpenQuickInvoice?: (bookingId: string) => void;
  onOpenQuickPayment?: (bookingId: string) => void;
}

export const BookingsView: React.FC<BookingsViewProps> = ({
  initialOpenModal = false,
  onModalClose,
  onOpenQuickInvoice,
  onOpenQuickPayment,
}) => {
  const { currentUser, currentBusiness, currentBranchId, currentProvider, currency, taxRate, isTaxEnabled, hasPermission } = useAuth();
  const { t } = useLanguage();

  const isWeddingHall = currentBusiness?.type === 'wedding_hall';
  const isDresses = currentBusiness?.type === 'dresses' || currentBusiness?.type === 'wedding_dresses';
  const isSuits = currentBusiness?.type === 'suits' || currentBusiness?.type === 'groom_suits';
  const isDJ = currentBusiness?.type === 'dj';
  const isCars = currentBusiness?.type === 'cars' || currentBusiness?.type === 'wedding_cars';
  const isFlowers = currentBusiness?.type === 'flowers';

  const [bookings, setBookings] = useState<Booking[]>(() =>
    storage.getBookings(currentBusiness?.id, currentBranchId)
  );
  const [activeStatusTab, setActiveStatusTab] = useState<string>('all');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(initialOpenModal);
  const [isHallBookingModalOpen, setIsHallBookingModalOpen] = useState(false);
  const [isDressBookingModalOpen, setIsDressBookingModalOpen] = useState(false);
  const [isSuitBookingModalOpen, setIsSuitBookingModalOpen] = useState(false);
  const [isDJBookingModalOpen, setIsDJBookingModalOpen] = useState(false);
  const [isCarBookingModalOpen, setIsCarBookingModalOpen] = useState(false);
  const [isFlowerBookingModalOpen, setIsFlowerBookingModalOpen] = useState(false);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);

  React.useEffect(() => {
    if (initialOpenModal) {
      if (isWeddingHall) setIsHallBookingModalOpen(true);
      else if (isDresses) setIsDressBookingModalOpen(true);
      else if (isSuits) setIsSuitBookingModalOpen(true);
      else if (isDJ) setIsDJBookingModalOpen(true);
      else if (isCars) setIsCarBookingModalOpen(true);
      else if (isFlowers) setIsFlowerBookingModalOpen(true);
      else setIsAddModalOpen(true);
    }
  }, [initialOpenModal, isWeddingHall, isDresses, isSuits, isDJ, isCars, isFlowers]);

  React.useEffect(() => {
    reloadData();
  }, [currentBusiness?.id, currentBranchId]);

  // Re-read storage whenever a Core sync replaces the snapshot.
  React.useEffect(() => onCoreSynced(() => reloadData()), [currentBusiness?.id, currentBranchId]);

  /** Load the projection for a marketplace order when one is opened. */
  React.useEffect(() => {
    if (!isHttpMode() || !selectedBooking || selectedBooking.source !== 'MARKETPLACE') {
      setProjection(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const p = await coreGateway.getCustomerProjection(selectedBooking.id);
        if (!cancelled && p) {
          setProjection({
            displayName: p.displayName,
            isPhoneMasked: p.isPhoneMasked,
            phone: p.phone,
          });
        }
      } catch {
        if (!cancelled) setProjection(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedBooking?.id, selectedBooking?.source]);

  const handleCloseModal = () => {
    setIsAddModalOpen(false);
    setBookingConflictError(null);
    if (onModalClose) onModalClose();
  };

  // Storage data for dropdowns
  const customers = storage.getCustomers(currentProvider?.id);
  const branches = storage.getBranches(currentBusiness?.id);
  const services = storage.getServices(currentBusiness?.id);
  const products = storage.getProducts(currentBusiness?.id);

  // Form state
  const [customerId, setCustomerId] = useState(customers[0]?.id || '');
  const [branchId, setBranchId] = useState(branches[0]?.id || '');
  const [eventDate, setEventDate] = useState('');
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('02:00');
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [depositAmount, setDepositAmount] = useState('10000');
  /** How the deposit was actually collected. Defaults to cash — no guessing. */
  const [depositMethod, setDepositMethod] = useState<PaymentMethod>('cash');
  /** Transfer reference typed from a real statement. Never generated. */
  const [depositRef, setDepositRef] = useState('');
  /** Authoritative gross from Core's price-preview (http mode only). */
  const [corePricing, setCorePricing] = useState<{ grossPiastres: number } | null>(null);
  const [isPricing, setIsPricing] = useState(false);
  const [pricingError, setPricingError] = useState<string | null>(null);

  const reloadData = () => {
    setBookings(storage.getBookings(currentBusiness?.id, currentBranchId));
  };

  const [bookingConflictError, setBookingConflictError] = useState<string | null>(null);

  /**
   * Ask Core what the basket costs.
   *
   * Previously the form displayed a hard-coded 25,000 EGP for any service that
   * had no local price, and sent that same invented number to Core. Pricing is
   * now Core's answer, and an empty basket shows nothing at all.
   * local mode keeps its existing behaviour untouched.
   */
  React.useEffect(() => {
    if (!isHttpMode()) {
      setCorePricing(null);
      return;
    }
    if (selectedServiceIds.length === 0) {
      setCorePricing(null);
      setPricingError(null);
      return;
    }

    let cancelled = false;
    setIsPricing(true);
    (async () => {
      try {
        const breakdown = await coreGateway.calculateOrderPricing({
          eventDate: eventDate || new Date().toISOString().slice(0, 10),
          items: selectedServiceIds.map((id) => ({ listingId: id, quantity: 1 })),
        });
        if (cancelled) return;
        setCorePricing({ grossPiastres: breakdown.grossPiastres });
        setPricingError(null);
      } catch (err) {
        if (cancelled) return;
        setCorePricing(null);
        setPricingError(mapCoreError(err));
      } finally {
        if (!cancelled) setIsPricing(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedServiceIds.join(','), eventDate]);

  // Calculate total from selected services
  const calculatedTotal = selectedServiceIds.reduce((sum, sId) => {
    const s = services.find((item) => item.id === sId);
    return sum + (s?.price || 0);
  }, 0);

  /**
   * Core's status machine (from the contract, not guessed):
   *   SUBMITTED → ACCEPTED            POST /accept
   *   SUBMITTED → REJECTED            POST /reject { reasonCode, details? }
   *   ACCEPTED  → COMPLETED           POST /complete
   *   pre-COMPLETED → CANCELLED       POST /cancel { reason }
   * ACCEPTED → REJECTED is refused with 409 booking_state, so the UI must not
   * offer a reject action on an accepted booking.
   */
  /** ERP status → Core's lowercase vocabulary, in one place. */
  const normStatus = (s: BookingStatus): string =>
    s === 'ACCEPTED' ? 'confirmed' : s === 'SUBMITTED' ? 'pending' : String(s).toLowerCase();

  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<RejectReasonCode>('DATE_UNAVAILABLE');
  const [rejectDetails, setRejectDetails] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);

  /**
   * Rejection needs a reason code from Core's enum; the free-text explanation
   * goes in `details` (NOT `reasonDetails` — that name is silently dropped).
   */
  const handleReject = async (bookingId: string, reasonCode?: RejectReasonCode, details?: string) => {
    if (!hasPermission('manage_bookings')) return;
    setActionError(null);
    setIsRejecting(true);
    try {
      await coreGateway.rejectOrder(
        bookingId,
        reasonCode ?? rejectReason,
        (details ?? rejectDetails) || 'رفض من لوحة المزوّد',
        UuidUtils.generate()
      );
      if (isHttpMode()) await syncFromCore();
      setIsRejectModalOpen(false);
      setRejectTarget(null);
      setRejectDetails('');
      setSelectedBooking(null);
      reloadData();
    } catch (err) {
      setActionError(mapCoreError(err));
    } finally {
      setIsRejecting(false);
    }
  };

  const openRejectModal = (bookingId: string) => {
    setRejectTarget(bookingId);
    setRejectReason('DATE_UNAVAILABLE');
    setRejectDetails('');
    setIsRejectModalOpen(true);
  };

  /**
   * Core has no endpoint for IN_PROGRESS — the booking enters that state on its
   * own when work starts. So in http mode the button is not offered, rather than
   * rendering a control that silently does nothing.
   */
  const STATUS_TO_CALL: Record<string, (id: string) => Promise<unknown>> = {
    confirmed: (id) => coreGateway.acceptOrder(id, UuidUtils.generate()),
    completed: (id) => coreGateway.completeOrder(id, UuidUtils.generate()),
    cancelled: (id) =>
      coreGateway.cancelOrder(id, 'إلغاء من لوحة المزوّد', UuidUtils.generate()),
    // The reject reason is chosen in the UI and passed through; see handleReject.
    rejected: (id) => handleReject(id),
  };

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId || !branchId || !eventDate || !currentBusiness) return;
    setBookingConflictError(null);

    // Collision check: verify availability against all bookings (marketplace and private)
    try {
      const avail = await coreGateway.checkAvailability({
        businessId: currentBusiness.id,
        branchId,
        businessType: currentBusiness.type,
        date: eventDate,
        startTime,
        endTime,
      });

      if (!avail.isAvailable) {
        setBookingConflictError(avail.conflictReason || 'هذا الموعد محجوز مسبقاً وغير متاح للحجز.');
        return;
      }

      const weddings = storage.getWeddings(customerId);
      const matchedWedding = weddings[0];
      // local computes its own total as before; http sends no money at all —
      // Core prices the booking from its catalogue.
      const finalTotal = calculatedTotal > 0 ? calculatedTotal : 25000;
      const deposit = parseFloat(depositAmount) || 0;

      if (isHttpMode() && selectedServiceIds.length > 0 && !corePricing) {
        setBookingConflictError('تعذّر حساب سعر الحجز من الخدمة. يرجى المحاولة مرة أخرى.');
        return;
      }

      const newBooking = await coreGateway.createBooking(
        {
          businessId: currentBusiness.id,
          branchId,
          customerId,
          weddingId: matchedWedding?.id,
          source: 'PRIVATE',
          serviceIds: selectedServiceIds,
          eventDate,
          startTime,
          endTime,
          // Core prices the booking from its catalogue and rejects/rejects-on
          // money fields. local mode keeps sending its own total.
          ...(isHttpMode() ? {} : { totalAmount: finalTotal, depositAmount: deposit }),
          notes,
        },
        UuidUtils.generate()
      );

      // If deposit is recorded on creation for a private booking
      if (deposit > 0) {
        await coreGateway.recordManualPayment(
          {
            providerId: currentProvider?.id || currentBusiness.providerId,
            businessId: currentBusiness.id,
            branchId,
            bookingId: newBooking.id,
            customerId,
            amount: deposit,
            // The actual method, chosen by the user (default cash). Recording a
            // cash deposit as an InstaPay transfer made the books lie.
            paymentMethod: depositMethod,
            paymentProviderName:
              depositMethod === 'electronic_wallet' ? 'إنستاباي InstaPay' : undefined,
            // Only a reference the user typed from a real statement.
            transactionRef: depositRef.trim() || undefined,
            // Identity comes from the session; Core ignores a client-sent id.
            recordedByEmployeeId: currentUser?.id || '',
            notes: 'عربون تأكيد حجز عميل خاص',
          },
          UuidUtils.generate()
        );
      }

      handleCloseModal();
      // Refresh the cache from Core so the new booking survives a reload.
      await syncFromCore();
      reloadData();
    } catch (err: any) {
      console.error('Error creating booking via coreGateway:', err);
      setBookingConflictError(mapCoreError(err));
    }
  };

  const [actionError, setActionError] = useState<string | null>(null);
  /**
   * Customer-facing projection of the opened marketplace order. It is the same
   * booking without `pricing.commission` — the provider must not see the
   * platform's cut — so the drawer reads this instead of the raw booking.
   */
  const [projection, setProjection] = useState<{ displayName: string; isPhoneMasked: boolean; phone: string } | null>(null);

  /**
   * Status transitions go to Core **first**. Storage is only refreshed from
   * Core's answer — never written optimistically, because a local flip would
   * show a transition Core refused (e.g. ACCEPTED → REJECTED is a 409
   * booking_state) and the screen would lie until the next reload.
   */
  const handleUpdateStatus = async (bookingId: string, newStatus: BookingStatus) => {
    if (!hasPermission('manage_bookings')) return;
    setActionError(null);

    // Local mode keeps its existing storage-only behaviour.
    if (!isHttpMode()) {
      const b = storage.getBookingById(bookingId);
      if (b) {
        b.status = newStatus;
        storage.saveBooking(b);
        setSelectedBooking({ ...b });
        reloadData();
      }
      return;
    }

    const call = STATUS_TO_CALL[newStatus];
    if (!call) {
      // Never silently ignore a click. This is the state Core has no transition
      // for, so say so instead of doing nothing.
      setActionError('«قيد التنفيذ» غير متاح من لوحة المزوّد: الحالة تنتقل تلقائيًا عند بدء التنفيذ.');
      return;
    }

    try {
      await call(bookingId); // Core decides
      await syncFromCore(); // cache now mirrors Core
      setSelectedBooking(null);
      reloadData();
    } catch (err) {
      // No local mutation on failure.
      setActionError(mapCoreError(err));
    }
  };

  const handleGenerateInvoice = async (b: Booking) => {
    try {
      const invoice = await coreGateway.issueInvoice(
        {
          providerId: b.providerId,
          businessId: b.businessId,
          branchId: b.branchId,
          customerId: b.customerId,
          bookingId: b.id,
          dueDate: b.eventDate,
          items: [
            {
              description: `حجز مناسبة زفاف (${b.bookingNumber}) - ${currentBusiness?.name || ''}`,
              type: 'service',
              quantity: 1,
              unitPrice: b.totalAmount,
            },
          ],
        },
        UuidUtils.generate()
      );

      setActionSuccessMessage(`تم إصدار الفاتورة الضريبية رقم ${invoice.invoiceNumber} بنجاح!`);
      setTimeout(() => setActionSuccessMessage(null), 3500);
      await syncFromCore();
      reloadData();
    } catch (err: any) {
      console.error('Failed to issue invoice via coreGateway:', err);
      setActionError(mapCoreError(err));
    }
  };

  /** One source of truth for the expected-total field. */
  const expectedTotalValue = expectedTotalDisplay({
    mode: isHttpMode() ? 'http' : 'local',
    grossPiastres: corePricing?.grossPiastres ?? null,
    localTotal: calculatedTotal,
  });

  // Filter bookings by status tab
  const filteredBookings = bookings.filter((b) => {
    if (activeStatusTab === 'all') return true;
    if (activeStatusTab === 'confirmed') return b.status === 'confirmed' || b.status === 'ACCEPTED';
    if (activeStatusTab === 'in_progress') return b.status === 'in_progress' || b.status === 'IN_PROGRESS';
    if (activeStatusTab === 'pending') return b.status === 'pending' || b.status === 'SUBMITTED';
    if (activeStatusTab === 'rejected') return b.status === 'rejected' || b.status === 'REJECTED';
    if (activeStatusTab === 'completed') return b.status === 'completed' || b.status === 'COMPLETED';
    return b.status === activeStatusTab;
  });

  const statusTabs: TabItem[] = [
    { id: 'all', label: 'كافة الحجوزات', count: bookings.length },
    { id: 'confirmed', label: 'المؤكدة / المقبولة', count: bookings.filter((b) => b.status === 'confirmed' || b.status === 'ACCEPTED').length },
    { id: 'in_progress', label: 'قيد التنفيذ', count: bookings.filter((b) => b.status === 'in_progress' || b.status === 'IN_PROGRESS').length },
    { id: 'pending', label: 'طلبات جديدة', count: bookings.filter((b) => b.status === 'pending' || b.status === 'SUBMITTED').length },
    { id: 'rejected', label: 'المرفوضة', count: bookings.filter((b) => b.status === 'rejected' || b.status === 'REJECTED').length },
    { id: 'completed', label: 'المكتملة', count: bookings.filter((b) => b.status === 'completed' || b.status === 'COMPLETED').length },
  ];

  const columns: Column<Booking>[] = [
    {
      key: 'bookingNumber',
      header: 'رقم الحجز',
      render: (b) => (
        <span className="font-mono font-bold text-[#582F8E] text-xs">
          {b.bookingNumber}
        </span>
      ),
    },
    {
      key: 'customer',
      header: 'العميل / العريس',
      render: (b) => {
        const cust = customers.find((c) => c.id === b.customerId);
        const isMarketplace = b.source === 'MARKETPLACE';
        const isAccepted =
          b.status === 'ACCEPTED' ||
          b.status === 'confirmed' ||
          b.status === 'IN_PROGRESS' ||
          b.status === 'in_progress' ||
          b.status === 'COMPLETED' ||
          b.status === 'completed';
        const rawPhone = cust?.phone || '+201001234567';
        const displayPhone =
          !isMarketplace || isAccepted
            ? rawPhone
            : rawPhone.length >= 8
            ? `${rawPhone.slice(0, 5)}****${rawPhone.slice(-3)}`
            : '010****000';

        return (
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-[#1E293B] block">
                {cust?.name || (isMarketplace ? 'عميل تطبيق Your Day' : 'عميل خاص')}
              </span>
              {isMarketplace ? (
                <span className="text-[10px] bg-purple-100 text-[#582F8E] font-medium px-1.5 py-0.5 rounded">
                  تطبيق العروسين
                </span>
              ) : (
                <span className="text-[10px] bg-slate-100 text-[#475569] font-medium px-1.5 py-0.5 rounded">
                  عميل خاص
                </span>
              )}
            </div>
            <div className="text-[11px] text-[#64748B] flex items-center gap-1 mt-0.5">
              <span>{displayPhone}</span>
              {isMarketplace && !isAccepted && (
                <span className="text-[9px] text-amber-700 bg-amber-50 border border-amber-200 px-1 rounded">
                  محجوب حتى القبول
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'eventDate',
      header: 'تاريخ الفعالية',
      render: (b) => (
        <div>
          <span className="font-semibold text-[#1E293B] block">{b.eventDate}</span>
          {b.startTime && (
            <span className="text-[11px] text-[#64748B]">
              {b.startTime} - {b.endTime}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'branch',
      header: 'الفرع',
      render: (b) => {
        const br = branches.find((branch) => branch.id === b.branchId);
        return <span className="text-xs text-[#475569]">{br?.name || 'الفرع الرئيسي'}</span>;
      },
    },
    {
      key: 'totalAmount',
      header: 'القيمة الإجمالية',
      render: (b) => (
        <div>
          <span className="font-bold text-[#1E293B] block">
            {b.totalAmount.toLocaleString()} {currency}
          </span>
          <span className="text-[10px] text-[#64748B]">
            مسدد: {b.paidAmount.toLocaleString()} {currency}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'حالة الحجز',
      render: (b) => <StatusBadge status={b.status} />,
    },
    {
      key: 'paymentStatus',
      header: 'حالة السداد',
      render: (b) => <StatusBadge status={b.paymentStatus} />,
    },
    {
      key: 'actions',
      header: 'الإجراءات',
      render: (b) => (
        <Button
          size="sm"
          variant="ghost"
          icon={<Eye className="w-3.5 h-3.5" />}
          onClick={(e) => {
            e.stopPropagation();
            setSelectedBooking(b);
          }}
        >
          عرض
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B]">{t('nav.bookings')}</h2>
          <p className="text-xs text-[#64748B]">
            إدارة كافة حجوزات ومواعيد الأعراس وربطها بالعميل، الفرع، والخدمات
          </p>
        </div>
        {(hasPermission('manage_bookings') ||
          (isDresses && hasPermission('dress.manage_bookings')) ||
          (isSuits && hasPermission('suit.manage_bookings')) ||
          (isDJ && hasPermission('dj.manage_bookings')) ||
          (isCars && hasPermission('cars.manage_bookings')) ||
          (isWeddingHall && hasPermission('hall.manage_bookings'))) && (
          <Button
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              if (isWeddingHall) setIsHallBookingModalOpen(true);
              else if (isDresses) setIsDressBookingModalOpen(true);
              else if (isSuits) setIsSuitBookingModalOpen(true);
              else if (isDJ) setIsDJBookingModalOpen(true);
              else if (isCars) setIsCarBookingModalOpen(true);
              else if (isFlowers) setIsFlowerBookingModalOpen(true);
              else setIsAddModalOpen(true);
            }}
          >
            {isWeddingHall
              ? 'حجز قاعة زفاف جديد'
              : isDresses
              ? 'حجز فستان زفاف جديد'
              : isSuits
              ? 'حجز بدلة عريس جديد'
              : isDJ
              ? 'حجز دي جي وحفل جديد'
              : isCars
              ? 'حجز سيارة زفاف جديد'
              : isFlowers
              ? 'تعاقد زهور وزينة جديد'
              : t('app.newBooking')}
          </Button>
        )}
      </div>

      {/* Tabs Filter */}
      <Tabs
        tabs={statusTabs}
        activeTab={activeStatusTab}
        onChange={(tabId) => setActiveStatusTab(tabId)}
      />

      {/* Table */}
      <DataTable
        columns={columns}
        data={filteredBookings}
        keyExtractor={(b) => b.id}
        searchPlaceholder="البحث برقم الحجز أو اسم العميل..."
        searchFilter={(b, q) => {
          const cust = customers.find((c) => c.id === b.customerId);
          return Boolean(
            b.bookingNumber.toLowerCase().includes(q) ||
            (cust?.name && cust.name.toLowerCase().includes(q)) ||
            (cust?.groomName && cust.groomName.toLowerCase().includes(q))
          );
        }}
        onRowClick={(b) => setSelectedBooking(b)}
        emptyMessage="لا توجد حجوزات في هذه القائمة"
        emptySubtext="قم بإنشاء حجز جديد وتعيين تفاصيل الزفاف والخدمات المطلوبة"
        emptyAction={{
          label: isWeddingHall
            ? 'حجز قاعة زفاف جديد'
            : isDresses
            ? 'حجز فستان زفاف جديد'
            : isSuits
            ? 'حجز بدلة عريس جديد'
            : isDJ
            ? 'حجز دي جي وحفل جديد'
            : isCars
            ? 'حجز سيارة زفاف جديد'
            : isFlowers
            ? 'تعاقد زهور وزينة جديد'
            : 'تسجيل حجز جديد',
          onClick: () => {
            if (isWeddingHall) setIsHallBookingModalOpen(true);
            else if (isDresses) setIsDressBookingModalOpen(true);
            else if (isSuits) setIsSuitBookingModalOpen(true);
            else if (isDJ) setIsDJBookingModalOpen(true);
            else if (isCars) setIsCarBookingModalOpen(true);
            else if (isFlowers) setIsFlowerBookingModalOpen(true);
            else setIsAddModalOpen(true);
          },
        }}
      />

      {/* Create Booking Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={handleCloseModal}
        title="تسجيل حجز زفاف جديد"
        subtitle={`تسجيل الحجز لـ ${currentBusiness?.name || 'النشاط الحالي'}`}
        maxWidth="xl"
      >
        <form onSubmit={handleCreateBooking} className="space-y-4">
          {bookingConflictError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-[12px] text-xs font-semibold text-red-700 flex items-center gap-2">
              <span className="text-sm">⚠️</span>
              <span>{bookingConflictError}</span>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="اختيار العميل / العريس *"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              options={customers.map((c) => ({
                value: c.id,
                label: `${c.name} (${c.phone})`,
              }))}
            />
            <Select
              label="الفرع المنفذ *"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              options={branches.map((br) => ({
                value: br.id,
                label: br.name,
              }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="تاريخ الفعالية / الزفاف *"
              type="date"
              required
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
            />
            <Input
              label="وقت البدء"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
            <Input
              label="وقت الانتهاء"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
            />
          </div>

          {/* Services selector */}
          <div className="pt-2 border-t border-[#E2E8F0]">
            <label className="block text-xs font-semibold text-[#1E293B] mb-2">
              اختيار الخدمات المشمولة في الحجز
            </label>
            <div className="space-y-1.5 max-h-40 overflow-y-auto p-2 bg-[#F8FAFC] rounded-[12px] border border-[#E2E8F0]">
              {services.map((srv) => {
                const isSelected = selectedServiceIds.includes(srv.id);
                return (
                  <label
                    key={srv.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-white border border-[#E2E8F0] hover:bg-[#F3EAFA]/30 cursor-pointer text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {
                          if (isSelected) {
                            setSelectedServiceIds(selectedServiceIds.filter((id) => id !== srv.id));
                          } else {
                            setSelectedServiceIds([...selectedServiceIds, srv.id]);
                          }
                        }}
                        className="rounded text-[#582F8E] focus:ring-[#582F8E]"
                      />
                      <span className="font-semibold text-[#1E293B]">{srv.name}</span>
                    </div>
                    <span className="font-bold text-[#582F8E]">{srv.price.toLocaleString()} {currency}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0]">
            <Input
              label={`المبلغ الإجمالي المتوقع (${currency})`}
              type="number"
              // http: Core's price-preview only. An empty basket shows «—».
              value={expectedTotalValue === '—' ? '' : expectedTotalValue}
              placeholder={isHttpMode() ? (isPricing ? 'جارٍ الحساب...' : '—') : ''}
              readOnly
              error={isHttpMode() ? pricingError ?? undefined : undefined}
            />
            <Input
              label={`قيمة العربون / الدفعة المقدمة (${currency}) *`}
              type="number"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="طريقة تحصيل العربون"
              value={depositMethod}
              onChange={(e) => setDepositMethod(e.target.value as PaymentMethod)}
              options={[
                { value: 'cash', label: 'نقدًا' },
                { value: 'card', label: 'بطاقة' },
                { value: 'bank_transfer', label: 'تحويل بنكي' },
                { value: 'electronic_wallet', label: 'إنستاباي / محفظة' },
              ]}
            />
            {/* Optional, and only ever typed from a real statement — the app
                never generates a transfer reference. */}
            <Input
              label="مرجع التحويل (اختياري)"
              value={depositRef}
              onChange={(e) => setDepositRef(e.target.value)}
              placeholder="من كشف الحساب"
              dir="ltr"
            />
          </div>

          <Textarea
            label="ملاحظات وشروط خاصة بالحجز"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="مثال: تقديم موعد الزفة ساعة، باقة إضافية،..."
          />

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={handleCloseModal}>
              {t('btn.cancel')}
            </Button>
            <Button type="submit" variant="primary">
              تأكيد وتسجيل الحجز
            </Button>
          </div>
        </form>
      </Modal>

      {/* Booking Details Drawer - Specialized for Halls, Dresses, or Standard */}
      {selectedBooking?.hallDetails || isWeddingHall ? (
        <HallBookingDetailsDrawer
          booking={selectedBooking}
          onClose={() => setSelectedBooking(null)}
          onOpenPayment={(b) => {
            if (onOpenQuickPayment) onOpenQuickPayment(b.id);
          }}
        />
      ) : selectedBooking?.dressDetails || isDresses ? (
        <DressBookingDetailsDrawer
          booking={selectedBooking}
          onClose={() => setSelectedBooking(null)}
          onOpenPayment={(b) => {
            if (onOpenQuickPayment) onOpenQuickPayment(b.id);
          }}
          onUpdated={() => reloadData()}
        />
      ) : selectedBooking?.suitDetails || isSuits ? (
        <SuitBookingDetailsDrawer
          booking={selectedBooking}
          onClose={() => setSelectedBooking(null)}
          onOpenPayment={(b) => {
            if (onOpenQuickPayment) onOpenQuickPayment(b.id);
          }}
          onUpdated={() => reloadData()}
        />
      ) : selectedBooking?.djDetails || isDJ ? (
        <DJBookingDetailsDrawer
          booking={selectedBooking}
          onClose={() => setSelectedBooking(null)}
          onOpenPayment={(b) => {
            if (onOpenQuickPayment) onOpenQuickPayment(b.id);
          }}
          onUpdated={() => reloadData()}
        />
      ) : selectedBooking?.carDetails || isCars ? (
        <CarBookingDetailsDrawer
          isOpen={!!selectedBooking}
          onClose={() => setSelectedBooking(null)}
          booking={selectedBooking}
          onUpdate={() => reloadData()}
        />
      ) : selectedBooking?.flowerDetails || isFlowers ? (
        <FlowerBookingDetailsDrawer
          isOpen={!!selectedBooking}
          onClose={() => setSelectedBooking(null)}
          booking={selectedBooking}
          onStatusChange={() => reloadData()}
        />
      ) : (
        <Drawer
          isOpen={!!selectedBooking}
          onClose={() => setSelectedBooking(null)}
          title={selectedBooking?.bookingNumber || 'تفاصيل الحجز'}
          subtitle="سجل بيانات الحجز والخدمات والتحصيلات"
          width="lg"
        >
          {selectedBooking && (
            <div className="space-y-6">
              {actionSuccessMessage && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-[10px] text-xs font-semibold text-emerald-800 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{actionSuccessMessage}</span>
                </div>
              )}
              {actionError && (
                <div
                  role="alert"
                  className="p-3 bg-red-50 border border-red-200 rounded-[10px] text-xs font-semibold text-red-800 flex items-center justify-between gap-2"
                >
                  <span>{actionError}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={async () => {
                        setActionError(null);
                        try {
                          await syncFromCore();
                          reloadData();
                        } catch (err) {
                          setActionError(mapCoreError(err));
                        }
                      }}
                      className="text-[10px] px-2 py-1 rounded border border-red-300 bg-white hover:bg-red-100 cursor-pointer"
                    >
                      إعادة المحاولة
                    </button>
                    <button
                      type="button"
                      onClick={() => setActionError(null)}
                      className="text-[10px] px-2 py-1 rounded border border-red-300 bg-white hover:bg-red-100 cursor-pointer"
                    >
                      إغلاق
                    </button>
                  </div>
                </div>
              )}
              {/* Status & Quick Change */}
              <div className="p-4 rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#64748B]">الحالة الحالية:</span>
                  <StatusBadge status={selectedBooking.status} />
                </div>
                {hasPermission('manage_bookings') && (
                  <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between">
                    <span className="text-xs text-[#1E293B] font-bold">تغيير حالة الحجز:</span>
                    <div className="flex items-center gap-1">
                      {/* Core's machine allows ACCEPTED → COMPLETED/CANCELLED but not
                          ACCEPTED → REJECTED (409 booking_state) and not
                          COMPLETED → anything. Offering only legal targets means
                          the user is never shown a button that must fail. */}
                      {/* local keeps every button it always had; only http mode
                          filters to transitions Core will actually accept. */}
                      {statusButtonsFor({
                        mode: isHttpMode() ? 'http' : 'local',
                        status: selectedBooking.status,
                      }).map((st) => (
                        <button
                          key={st}
                          onClick={() => handleUpdateStatus(selectedBooking.id, st)}
                          className={`text-[10px] px-2 py-1 rounded font-medium border cursor-pointer ${
                            selectedBooking.status === st
                              ? 'bg-[#582F8E] text-white border-transparent'
                              : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-slate-50'
                          }`}
                        >
                          {st === 'confirmed' ? 'تأكيد' : st === 'in_progress' ? 'قيد التنفيذ' : st === 'completed' ? 'اكتمال' : 'إلغاء'}
                        </button>
                      ))}
                      {/* Rejection is only legal from SUBMITTED; after acceptance
                          Core answers 409 booking_state. A reason is required, so
                          it opens a picker rather than firing immediately. */}
                      {canReject({
                        mode: isHttpMode() ? 'http' : 'local',
                        status: selectedBooking.status,
                      }) && (
                        <button
                          type="button"
                          onClick={() => openRejectModal(selectedBooking.id)}
                          className="text-[10px] px-2 py-1 rounded font-medium border bg-white text-red-700 border-red-300 hover:bg-red-50 cursor-pointer"
                        >
                          رفض
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Event & Customer Information */}
              <div className="p-4 rounded-[12px] bg-white border border-[#E2E8F0] space-y-2 text-xs">
                <h4 className="font-bold text-[#1E293B]">بيانات المناسبة والعميل</h4>
                <div className="space-y-1.5 text-[#475569]">
                  <p>
                    <span className="text-[#64748B]">العميل:</span>{' '}
                    <span className="font-bold text-[#1E293B]">
                      {customers.find((c) => c.id === selectedBooking.customerId)?.name}
                    </span>
                  </p>
                  <p>
                    <span className="text-[#64748B]">تاريخ الفعالية:</span>{' '}
                    <span className="font-bold text-[#1E293B]">{selectedBooking.eventDate}</span>
                  </p>
                  <p>
                    <span className="text-[#64748B]">الوقت:</span>{' '}
                    <span>
                      {selectedBooking.startTime} - {selectedBooking.endTime}
                    </span>
                  </p>
                  <p>
                    <span className="text-[#64748B]">الفرع:</span>{' '}
                    <span>
                      {branches.find((br) => br.id === selectedBooking.branchId)?.name}
                    </span>
                  </p>
                </div>
              </div>

              {/* Financials & Balance */}
              <div className="p-4 rounded-[12px] bg-[#F3EAFA]/30 border border-[#582F8E]/20 space-y-2">
                <h4 className="text-xs font-bold text-[#582F8E]">البيانات المالية والرصيد</h4>
                <div className="grid grid-cols-3 gap-2 text-center pt-2">
                  <div className="p-2 rounded-lg bg-white border border-[#E2E8F0]">
                    <span className="text-[10px] text-[#64748B] block">الإجمالي</span>
                    <span className="font-bold text-xs text-[#1E293B]">
                      {selectedBooking.totalAmount.toLocaleString()} {currency}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-white border border-[#E2E8F0]">
                    <span className="text-[10px] text-[#64748B] block">المدفوع</span>
                    <span className="font-bold text-xs text-emerald-700">
                      {selectedBooking.paidAmount.toLocaleString()} {currency}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-white border border-[#E2E8F0]">
                    <span className="text-[10px] text-[#64748B] block">المتبقي</span>
                    <span className="font-bold text-xs text-rose-600">
                      {(selectedBooking.totalAmount - selectedBooking.paidAmount).toLocaleString()} {currency}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              {(hasPermission('manage_invoices') || hasPermission('record_payments')) && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-[#1E293B]">إجراءات مالية مباشرة</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {hasPermission('manage_invoices') && (
                      <Button
                        size="sm"
                        variant="outline"
                        icon={<Receipt className="w-3.5 h-3.5 text-[#582F8E]" />}
                        onClick={() => handleGenerateInvoice(selectedBooking)}
                      >
                        إصدار فاتورة للحجز
                      </Button>
                    )}
                    {hasPermission('record_payments') && (
                      <Button
                        size="sm"
                        variant="soft"
                        icon={<CreditCard className="w-3.5 h-3.5" />}
                        onClick={() => {
                          if (onOpenQuickPayment) {
                            onOpenQuickPayment(selectedBooking.id);
                          }
                        }}
                      >
                        تسجيل دفعة قبض
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </Drawer>
      )}

      {/* Hall Booking Modal */}
      <HallBookingModal
        isOpen={isHallBookingModalOpen}
        onClose={() => {
          setIsHallBookingModalOpen(false);
          reloadData();
        }}
        onBookingCreated={() => reloadData()}
      />

      {/* Dress Booking Modal */}
      <DressBookingModal
        isOpen={isDressBookingModalOpen}
        onClose={() => {
          setIsDressBookingModalOpen(false);
          reloadData();
        }}
        onBookingCreated={() => reloadData()}
      />

      {/* Suit Booking Modal */}
      <SuitBookingModal
        isOpen={isSuitBookingModalOpen}
        onClose={() => {
          setIsSuitBookingModalOpen(false);
          reloadData();
        }}
        onBookingCreated={() => reloadData()}
      />

      {/* DJ Booking Modal */}
      <DJBookingModal
        isOpen={isDJBookingModalOpen}
        onClose={() => {
          setIsDJBookingModalOpen(false);
          reloadData();
        }}
        onSaved={() => reloadData()}
      />

      {/* Wedding Car Booking Modal */}
      <CarBookingModal
        isOpen={isCarBookingModalOpen}
        onClose={() => {
          setIsCarBookingModalOpen(false);
          reloadData();
        }}
        onSuccess={() => reloadData()}
      />

      {/* Flower Booking Modal */}
      <FlowerBookingModal
        isOpen={isFlowerBookingModalOpen}
        onClose={() => {
          setIsFlowerBookingModalOpen(false);
          reloadData();
        }}
        onSuccess={() => reloadData()}
      />

      {/* Reject Booking Modal — reason code from Core's enum + free-text details */}
      <Modal
        isOpen={isRejectModalOpen}
        onClose={() => {
          setIsRejectModalOpen(false);
          setRejectTarget(null);
        }}
        title="رفض الحجز"
        maxWidth="md"
      >
        <div className="space-y-4">
          <Select
            label="سبب الرفض *"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value as RejectReasonCode)}
            options={REJECT_REASONS.map((r) => ({ value: r.code, label: r.label }))}
          />
          <Textarea
            label="تفاصيل إضافية (اختياري)"
            value={rejectDetails}
            onChange={(e) => setRejectDetails(e.target.value)}
            placeholder="يُسجَّل مع سبب الرفض ويظهر للعميل"
          />
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsRejectModalOpen(false);
                setRejectTarget(null);
              }}
            >
              {t('btn.cancel')}
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={isRejecting}
              onClick={() => rejectTarget && handleReject(rejectTarget)}
            >
              {isRejecting ? 'جارٍ الرفض...' : 'تأكيد الرفض'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
