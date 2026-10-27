import React, { useState } from 'react';
import {
  AlertCircle,
  Radio,
  CheckCircle2,
  AlertTriangle,
  Info,
  Clock,
  ShieldCheck,
  Package,
  Scissors,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { barberV2Storage } from '../services/barberV2Storage';
import { BarberRadarItemV2, RadarSeverity } from '../types/v2';
import { Button } from '../../../components/common/Button';

const SEVERITY_CONFIG: Record<RadarSeverity, { badge: string; icon: React.ElementType; border: string }> = {
  critical: { badge: 'bg-rose-50 text-rose-700', icon: AlertCircle, border: 'border-rose-200 bg-rose-50/20' },
  warning: { badge: 'bg-amber-50 text-amber-700', icon: AlertTriangle, border: 'border-amber-200 bg-amber-50/20' },
  info: { badge: 'bg-[#582F8E]/10 text-[#582F8E]', icon: Info, border: 'border-[#582F8E]/20 bg-[#582F8E]/5' },
};

export const BarberV2RadarView: React.FC = () => {
  const { currentBusiness, currentBranch } = useAuth();
  const businessId = currentBusiness?.id || 'biz_barber_1';
  const branchId = currentBranch?.id;

  const [alerts, setAlerts] = useState<BarberRadarItemV2[]>(() =>
    barberV2Storage.getRadarAlerts(businessId, branchId)
  );

  const [filterSeverity, setFilterSeverity] = useState<string>('all');

  const refreshAlerts = () => {
    setAlerts(barberV2Storage.getRadarAlerts(businessId, branchId));
  };

  const handleDismiss = (alertId: string) => {
    barberV2Storage.dismissRadarAlert(alertId, businessId);
    refreshAlerts();
  };

  const filteredAlerts = alerts.filter(
    (a) => filterSeverity === 'all' || a.severity === filterSeverity
  );

  return (
    <div className="space-y-6 font-['Cairo'] text-[#1E293B]">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-[#E2E8F0] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#582F8E]/10 text-[#582F8E] flex items-center justify-center font-bold">
            <Radio className="w-5 h-5 text-[#582F8E]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1E293B]">رادار العمليات والتنبيهات (Operations Radar V2)</h1>
            <p className="text-sm text-slate-500">
              مراقبة حية للمخاطر التشغيلية، نقص مخزون الشفرات والماسكات، ضغط الكراسي، وتأخيرات الإيفاد الخارجي
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilterSeverity('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              filterSeverity === 'all'
                ? 'bg-[#582F8E] text-white'
                : 'bg-white text-slate-600 border border-[#E2E8F0]'
            }`}
          >
            الكل ({alerts.length})
          </button>
          <button
            onClick={() => setFilterSeverity('critical')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              filterSeverity === 'critical'
                ? 'bg-rose-600 text-white'
                : 'bg-white text-slate-600 border border-[#E2E8F0]'
            }`}
          >
            حرجة ({alerts.filter((a) => a.severity === 'critical').length})
          </button>
          <button
            onClick={() => setFilterSeverity('warning')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              filterSeverity === 'warning'
                ? 'bg-amber-600 text-white'
                : 'bg-white text-slate-600 border border-[#E2E8F0]'
            }`}
          >
            تحذيرات ({alerts.filter((a) => a.severity === 'warning').length})
          </button>
        </div>
      </div>

      {/* Alerts List */}
      <div className="space-y-4">
        {filteredAlerts.length > 0 ? (
          filteredAlerts.map((alert) => {
            const config = SEVERITY_CONFIG[alert.severity] || SEVERITY_CONFIG.info;
            const IconComponent = config.icon;

            return (
              <div
                key={alert.id}
                className={`p-5 rounded-2xl border transition-all ${config.border} flex flex-col md:flex-row md:items-center justify-between gap-4`}
              >
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-xl shrink-0 ${config.badge}`}>
                    <IconComponent className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-[#1E293B] text-base">{alert.title}</h3>
                      <span className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${config.badge}`}>
                        {alert.severity === 'critical'
                          ? 'أولوية قصوى'
                          : alert.severity === 'warning'
                          ? 'تحذير تشغيلي'
                          : 'معلومة'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{alert.message}</p>
                    <span className="text-[11px] text-slate-400 mt-2 block">
                      التوقيت: {alert.timestamp.replace('T', ' ').slice(0, 16)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end md:self-center">
                  <button
                    onClick={() => handleDismiss(alert.id)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-white border border-[#E2E8F0] hover:bg-slate-50 text-slate-700 flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>تمت المعالجة / استبعاد</span>
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-white rounded-2xl p-12 text-center border border-[#E2E8F0] space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
            <h3 className="text-base font-bold text-[#1E293B]">جميع مؤشرات الصالون مستقرة</h3>
            <p className="text-xs text-slate-500">
              لا توجد تنبيهات تشغيلية حرجة أو نقص مخزون يتطلب التدخل في الوقت الراهن.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
