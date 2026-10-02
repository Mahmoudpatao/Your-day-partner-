import React from 'react';
import { Card } from './Card';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
  onClick?: () => void;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  trend,
  onClick,
}) => {
  return (
    <Card
      onClick={onClick}
      hoverable={!!onClick}
      className="p-5 flex flex-col justify-between"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="text-xs font-medium text-[#64748B] block mb-1">{title}</span>
          <div className="text-2xl font-bold text-[#1E293B] tracking-tight">{value}</div>
        </div>
        {icon && (
          <div className="w-11 h-11 rounded-[12px] bg-[#F3EAFA] text-[#582F8E] flex items-center justify-center shrink-0">
            {icon}
          </div>
        )}
      </div>

      {(subtitle || trend) && (
        <div className="mt-4 pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
          {subtitle && <span className="text-[#64748B]">{subtitle}</span>}
          {trend && (
            <span
              className={`font-semibold flex items-center gap-1 ${
                trend.isPositive ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {trend.isPositive ? '↑' : '↓'} {trend.value}
            </span>
          )}
        </div>
      )}
    </Card>
  );
};
