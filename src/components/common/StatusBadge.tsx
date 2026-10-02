import React from 'react';
import { BookingStatus, PaymentStatus, InvoiceStatus } from '../../types';

type AnyStatus = BookingStatus | PaymentStatus | InvoiceStatus | string;

interface StatusBadgeProps {
  status: AnyStatus;
  type?: 'booking' | 'payment' | 'invoice' | 'general';
  className?: string;
  showDot?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  className = '',
  showDot = true,
}) => {
  let label = status;
  let dotColor = 'bg-slate-400';
  let textColor = 'text-slate-700';
  let bgColor = 'bg-slate-50';

  switch (status) {
    // Green / Confirmed / Paid
    case 'confirmed':
      label = 'مؤكد';
      dotColor = 'bg-emerald-500';
      textColor = 'text-emerald-800';
      bgColor = 'bg-emerald-50/70 border-emerald-200/60';
      break;
    case 'paid':
      label = 'مدفوع بالكامل';
      dotColor = 'bg-emerald-500';
      textColor = 'text-emerald-800';
      bgColor = 'bg-emerald-50/70 border-emerald-200/60';
      break;
    case 'completed':
      label = 'مكتمل';
      dotColor = 'bg-emerald-500';
      textColor = 'text-emerald-800';
      bgColor = 'bg-emerald-50/70 border-emerald-200/60';
      break;
    case 'active':
      label = 'نشط';
      dotColor = 'bg-emerald-500';
      textColor = 'text-emerald-800';
      bgColor = 'bg-emerald-50/70 border-emerald-200/60';
      break;
    case 'successful':
      label = 'ناجح';
      dotColor = 'bg-emerald-500';
      textColor = 'text-emerald-800';
      bgColor = 'bg-emerald-50/70 border-emerald-200/60';
      break;

    // Amber / Pending / Partial
    case 'pending':
      label = 'قيد الانتظار';
      dotColor = 'bg-amber-500';
      textColor = 'text-amber-800';
      bgColor = 'bg-amber-50/80 border-amber-200/60';
      break;
    case 'partial':
    case 'partially_paid':
      label = 'مدفوع جزئياً';
      dotColor = 'bg-amber-500';
      textColor = 'text-amber-800';
      bgColor = 'bg-amber-50/80 border-amber-200/60';
      break;

    // Blue / In Progress / Issued
    case 'in_progress':
      label = 'قيد التنفيذ';
      dotColor = 'bg-[#582F8E]';
      textColor = 'text-[#582F8E]';
      bgColor = 'bg-[#F3EAFA] border-[#582F8E]/20';
      break;
    case 'issued':
      label = 'صادرة';
      dotColor = 'bg-blue-500';
      textColor = 'text-blue-800';
      bgColor = 'bg-blue-50/80 border-blue-200/60';
      break;
    case 'draft':
      label = 'مسودة';
      dotColor = 'bg-slate-400';
      textColor = 'text-slate-600';
      bgColor = 'bg-slate-100 border-slate-200';
      break;

    // Red / Cancelled / Unpaid / Overdue
    case 'cancelled':
      label = 'ملغي';
      dotColor = 'bg-rose-500';
      textColor = 'text-rose-800';
      bgColor = 'bg-rose-50/80 border-rose-200/60';
      break;
    case 'unpaid':
      label = 'غير مدفوع';
      dotColor = 'bg-rose-500';
      textColor = 'text-rose-800';
      bgColor = 'bg-rose-50/80 border-rose-200/60';
      break;
    case 'overdue':
      label = 'متأخر';
      dotColor = 'bg-rose-500';
      textColor = 'text-rose-800';
      bgColor = 'bg-rose-50/80 border-rose-200/60';
      break;
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium border ${bgColor} ${textColor} ${className}`}
    >
      {showDot && <span className={`w-1.5 h-1.5 rounded-full ${dotColor} shrink-0`} />}
      {label}
    </span>
  );
};
