import React, { useState } from 'react';
import {
  Users,
  UserCheck,
  ShieldAlert,
  Key,
  LogOut,
  UserCog,
  Search,
  CheckCircle,
  AlertCircle,
  Laptop,
  Smartphone,
  Eye,
  Shield,
  HelpCircle,
} from 'lucide-react';
import { storage } from '../../../../services/storage';
import { User, UserRole, PLATFORM_ROLES, ROLE_PERMISSIONS } from '../../../../types';
import { platformSecurityService } from '../../services/platformSecurityService';
import { platformAuditService } from '../../services/platformAuditService';

interface IdentityViewProps {
  currentAdmin: { id: string; role: UserRole; name?: string };
  onRefresh: () => void;
}

export const IdentityView: React.FC<IdentityViewProps> = ({ currentAdmin, onRefresh }) => {
  const [activeTab, setActiveTab] = useState<'users' | 'employees' | 'roles' | 'sessions'>('users');
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal states
  const [roleModalUser, setRoleModalUser] = useState<User | null>(null);
  const [newSelectedRole, setNewSelectedRole] = useState<UserRole>('employee');
  const [roleChangeReason, setRoleChangeReason] = useState('');

  const [impersonateModalUser, setImpersonateModalUser] = useState<User | null>(null);
  const [impersonateReason, setImpersonateReason] = useState('');

  const [forceLogoutUser, setForceLogoutUser] = useState<User | null>(null);
  const [logoutReason, setLogoutReason] = useState('');

  const users = storage.getUsers();
  const businesses = storage.getBusinesses();
  const employees = businesses.flatMap((b) => storage.getEmployees(b.id));
  const sessions = platformSecurityService.getActiveSessions();

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.phone.includes(searchTerm);
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const handleRoleChangeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleModalUser) return;

    try {
      platformSecurityService.setUserRole(
        roleModalUser.id,
        newSelectedRole,
        currentAdmin,
        roleChangeReason
      );
      setFeedbackMsg({
        type: 'success',
        text: `تم تعديل دور المستخدم "${roleModalUser.name}" بنجاح إلى "${newSelectedRole}".`,
      });
      setRoleModalUser(null);
      setRoleChangeReason('');
      onRefresh();
    } catch (err: any) {
      setFeedbackMsg({
        type: 'error',
        text: err?.message || 'حدث خطأ أثناء تعديل دور المستخدم.',
      });
    }
  };

  const handleImpersonationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!impersonateModalUser) return;

    try {
      platformSecurityService.startImpersonation(
        currentAdmin,
        impersonateModalUser.id,
        impersonateReason
      );
      setFeedbackMsg({
        type: 'success',
        text: `تم تفعيل وضع الدعم الفني والمحاكاة لـ "${impersonateModalUser.name}". الشريط العلوي سيعرض التنبيه الدائم.`,
      });
      setImpersonateModalUser(null);
      setImpersonateReason('');
      onRefresh();
    } catch (err: any) {
      setFeedbackMsg({
        type: 'error',
        text: err?.message || 'حدث خطأ أثناء بدء انتحال صفة الدعم الفني.',
      });
    }
  };

  const handleForceLogoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forceLogoutUser) return;

    try {
      platformSecurityService.forceLogoutUser(
        forceLogoutUser.id,
        currentAdmin,
        logoutReason
      );
      setFeedbackMsg({
        type: 'success',
        text: `تم إنهاء كافة جلسات المستخدم "${forceLogoutUser.name}" إدارياً بنجاح.`,
      });
      setForceLogoutUser(null);
      setLogoutReason('');
      onRefresh();
    } catch (err: any) {
      setFeedbackMsg({
        type: 'error',
        text: err?.message || 'فشل فرض تسجيل الخروج.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-nav Tabs */}
      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
        <div className="flex items-center gap-2">
          {[
            { id: 'users', label: 'المستخدمين والحسابات' },
            { id: 'employees', label: 'سجل الموظفين' },
            { id: 'roles', label: 'الأدوار والصلاحيات' },
            { id: 'sessions', label: 'الجلسات والأجهزة' },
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
          إجمالي المستخدمين: <span className="font-bold text-[#1E293B]">{users.length}</span>
        </div>
      </div>

      {feedbackMsg && (
        <div
          className={`p-3 rounded-[12px] text-xs flex items-center justify-between border ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
          <button onClick={() => setFeedbackMsg(null)} className="text-xs font-bold hover:underline">
            إغلاق
          </button>
        </div>
      )}

      {/* Tab 1: Users */}
      {activeTab === 'users' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-[#64748B] absolute right-3 top-3" />
              <input
                type="text"
                placeholder="بحث بالاسم أو البريد أو الهاتف..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pr-9 pl-3 py-2 text-xs border border-[#E2E8F0] rounded-[10px] focus:outline-none focus:border-[#582F8E] bg-[#F8FAFC]"
              />
            </div>
            <div className="flex items-center gap-2 w-full md:w-auto">
              <span className="text-xs text-[#64748B]">تصفية الدور:</span>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="text-xs border border-[#E2E8F0] rounded-[10px] px-3 py-2 bg-white text-[#1E293B] focus:outline-none focus:border-[#582F8E]"
              >
                <option value="all">كافة الأدوار</option>
                <option value="platform_super_admin">Platform Super Admin</option>
                <option value="platform_admin">Platform Admin</option>
                <option value="platform_operations">Platform Operations</option>
                <option value="platform_finance">Platform Finance</option>
                <option value="platform_support">Platform Support</option>
                <option value="platform_security_auditor">Platform Security Auditor</option>
                <option value="platform_read_only_auditor">Platform Read-Only Auditor</option>
                <option value="owner">Owner (مالك منشأة)</option>
                <option value="manager">Manager (مدير عام)</option>
                <option value="branch_manager">Branch Manager (مدير فرع)</option>
                <option value="accountant">Accountant (محاسب)</option>
                <option value="employee">Employee (موظف)</option>
                <option value="staff">Staff (طاقم عمل)</option>
              </select>
            </div>
          </div>

          {/* Users Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-[#F8FAFC]">
                  <th className="py-3 px-3">المستخدم</th>
                  <th className="py-3 px-3">البريد الإلكتروني / الهاتف</th>
                  <th className="py-3 px-3">الدور الحالي (Role)</th>
                  <th className="py-3 px-3">نطاق المنشآت</th>
                  <th className="py-3 px-3 text-center">الإجراءات الإدارية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredUsers.map((u) => {
                  const isPlatform = PLATFORM_ROLES.includes(u.role as any);
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-3 font-medium text-[#1E293B]">
                        <div>{u.name}</div>
                        <div className="text-[10px] text-[#64748B] font-mono">{u.id}</div>
                      </td>
                      <td className="py-3 px-3 text-[#64748B]">
                        <div>{u.email}</div>
                        <div className="text-[11px]">{u.phone}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`font-semibold text-[11px] px-2 py-0.5 rounded ${
                            isPlatform
                              ? 'bg-purple-100 text-[#582F8E]'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-[#64748B]">
                        {u.accessibleBranchIds.includes('all') ? 'كافة الفروع' : `${u.accessibleBranchIds.length} فروع`}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              setRoleModalUser(u);
                              setNewSelectedRole(u.role);
                            }}
                            title="تعديل الدور والصلاحيات"
                            className="p-1.5 hover:bg-purple-50 text-[#582F8E] rounded-[8px] transition"
                          >
                            <UserCog className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setImpersonateModalUser(u);
                              setImpersonateReason('');
                            }}
                            title="انتحال صفة للدعم الفني (Support Impersonation)"
                            className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-[8px] transition"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setForceLogoutUser(u);
                              setLogoutReason('');
                            }}
                            title="فرض تسجيل الخروج (Force Logout)"
                            className="p-1.5 hover:bg-rose-50 text-rose-600 rounded-[8px] transition"
                          >
                            <LogOut className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Employees */}
      {activeTab === 'employees' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1E293B]">سجل القوى العاملة المركزية (Canonical Workforce)</h3>
            <span className="text-xs text-[#64748B]">{employees.length} موظف مسجل</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-[#F8FAFC]">
                  <th className="py-3 px-3">الموظف</th>
                  <th className="py-3 px-3">الرقم القومي / الهاتف</th>
                  <th className="py-3 px-3">المنشأة</th>
                  <th className="py-3 px-3">المسمى الوظيفي</th>
                  <th className="py-3 px-3">الحالة التشغيلية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {employees.map((emp) => {
                  const biz = businesses.find((b) => b.id === emp.businessId);
                  return (
                    <tr key={emp.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-3 font-medium text-[#1E293B]">{emp.name}</td>
                      <td className="py-3 px-3 text-[#64748B]">
                        <div>{emp.phone}</div>
                        <div className="text-[10px]">{emp.nationalId || 'مسجل معتمد'}</div>
                      </td>
                      <td className="py-3 px-3 text-[#1E293B]">{biz?.name || emp.businessId}</td>
                      <td className="py-3 px-3 text-[#64748B]">{emp.role}</td>
                      <td className="py-3 px-3">
                        <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[11px] font-medium">
                          {emp.status}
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

      {/* Tab 3: Roles & Permissions Matrix */}
      {activeTab === 'roles' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#1E293B]">مصفوفة الصلاحيات والأدوار (RBAC Permission Matrix)</h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                تطبيق صارم لمبدأ الأقل تفويضاً (Least Privilege) مع حماية دور السوبر أدمن الأخير.
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded bg-purple-50 text-[#582F8E]">
              13 دوراً معتمداً
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(
              [
                { role: 'platform_super_admin', title: 'Platform Super Admin', desc: 'التحكم الكامل بكافة صلاحيات المنصة وحالات الطوارئ' },
                { role: 'platform_admin', title: 'Platform Admin', desc: 'الإدارة العامة للمنصة واستثناء إجراءات الطوارئ القصوى' },
                { role: 'platform_operations', title: 'Platform Operations', desc: 'إدارة المنشآت والرايات والموديولات والعمليات' },
                { role: 'platform_finance', title: 'Platform Finance', desc: 'الرقابة المالية وتعديلات الفواتير وسندات القبض المعتمدة' },
                { role: 'platform_support', title: 'Platform Support', desc: 'الدعم الفني وانتحال الصفة الموثق وإدارة التذاكر' },
                { role: 'platform_security_auditor', title: 'Security Auditor', desc: 'مراجعة الأمان وسجلات التدقيق بدون حق التعديل' },
                { role: 'platform_read_only_auditor', title: 'Read-Only Auditor', desc: 'اطلاع تدقيقي فقط على شاشات المنصة بدون صلاحيات تعديل' },
                { role: 'owner', title: 'Provider Owner', desc: 'مالك المنشأة بصلاحيات إدارة كاملة على منشآته وفروعه فقط' },
                { role: 'manager', title: 'General Manager', desc: 'المدير التشغيلي للمنشأة وفروعها المحددة' },
                { role: 'branch_manager', title: 'Branch Manager', desc: 'إدارة فرع محدد والعمليات التشغيلية التابعة له' },
                { role: 'accountant', title: 'Accountant', desc: 'إدارة الفواتير والمدفوعات والتقارير المالية للفرع' },
                { role: 'employee', title: 'Employee', desc: 'تسجيل الحجوزات وخدمة العملاء والبروفات' },
                { role: 'staff', title: 'Staff', desc: 'عرض الجداول والمواعيد وتنفيذ المهام اللوجستية' },
              ] as const
            ).map((item) => {
              const perms = ROLE_PERMISSIONS[item.role] || [];
              const isPlat = PLATFORM_ROLES.includes(item.role as any);
              return (
                <div
                  key={item.role}
                  className={`border rounded-[14px] p-4 space-y-2 ${
                    isPlat ? 'border-purple-200 bg-purple-50/30' : 'border-[#E2E8F0] bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-[#1E293B]">{item.title}</span>
                    <span className="font-mono text-[11px] text-[#582F8E] font-medium">
                      {perms.length} صلاحية
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B] leading-relaxed">{item.desc}</p>
                  <div className="text-[10px] text-[#64748B] pt-2 border-t border-slate-200 flex items-center justify-between">
                    <span>النوع: {isPlat ? 'تحكم منصة (Control Plane)' : 'مزود خدمة (Data Plane)'}</span>
                    <span>{users.filter((u) => u.role === item.role).length} مستخدم</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 4: Active Sessions */}
      {activeTab === 'sessions' && (
        <div className="bg-white border border-[#E2E8F0] rounded-[16px] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#1E293B]">جلسات الأجهزة النشطة (Active Sessions & Devices)</h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                متابعة عناوين IP والمتصفحات وإمكانية إلغاء الجلسات المشبوهة إدارياً.
              </p>
            </div>
            <span className="text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded font-semibold">
              {sessions.filter((s) => s.status === 'active').length} جلسة نشطة
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-[#F8FAFC]">
                  <th className="py-3 px-3">المستخدم / الرتبة</th>
                  <th className="py-3 px-3">الجهاز والموقع</th>
                  <th className="py-3 px-3">عنوان IP</th>
                  <th className="py-3 px-3">آخر نشاط</th>
                  <th className="py-3 px-3">حالة الجلسة</th>
                  <th className="py-3 px-3 text-center">إجراء الأمان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {sessions.map((sess) => (
                  <tr key={sess.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-3">
                      <div className="font-medium text-[#1E293B]">{sess.userName}</div>
                      <div className="text-[10px] text-[#64748B] font-mono">{sess.role}</div>
                    </td>
                    <td className="py-3 px-3 text-[#64748B]">
                      <div className="flex items-center gap-1.5">
                        {sess.device.includes('iOS') ? (
                          <Smartphone className="w-3.5 h-3.5 text-[#582F8E]" />
                        ) : (
                          <Laptop className="w-3.5 h-3.5 text-[#582F8E]" />
                        )}
                        <span>{sess.device}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-[#64748B]">{sess.ipAddress}</td>
                    <td className="py-3 px-3 text-[#64748B]">
                      {new Date(sess.lastActive).toLocaleTimeString('ar-EG', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded font-medium ${
                          sess.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {sess.status === 'active' ? 'نشطة' : 'ملغاة إدارياً'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      {sess.status === 'active' && (
                        <button
                          onClick={() => {
                            const target = users.find((u) => u.id === sess.userId);
                            if (target) {
                              setForceLogoutUser(target);
                              setLogoutReason(`إلغاء الجلسة ${sess.id} لأسباب أمنية`);
                            }
                          }}
                          className="px-2.5 py-1 text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-[8px] text-[11px] font-bold transition"
                        >
                          إلغاء الجلسة
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Role Change Modal */}
      {roleModalUser && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-[16px] max-w-md w-full p-6 shadow-xl space-y-4 border border-[#E2E8F0]">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2 text-[#582F8E]">
                <UserCog className="w-5 h-5" />
                <h3 className="font-bold text-sm text-[#1E293B]">تعديل دور المستخدم إدارياً</h3>
              </div>
              <button onClick={() => setRoleModalUser(null)} className="text-[#64748B] hover:text-[#1E293B] text-xs">
                ✕
              </button>
            </div>

            <form onSubmit={handleRoleChangeSubmit} className="space-y-3 text-xs">
              <div>
                <span className="text-[#64748B]">المستخدم:</span>
                <div className="font-bold text-sm text-[#1E293B] mt-0.5">{roleModalUser.name}</div>
                <div className="text-[11px] text-[#64748B]">الدور الحالي: {roleModalUser.role}</div>
              </div>

              <div>
                <label className="block text-[#1E293B] font-semibold mb-1">اختر الدور الجديد:</label>
                <select
                  value={newSelectedRole}
                  onChange={(e) => setNewSelectedRole(e.target.value as UserRole)}
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs bg-white text-[#1E293B] focus:border-[#582F8E] focus:outline-none"
                >
                  <optgroup label="أدوار مركز القيادة والتحكم (Platform Roles)">
                    <option value="platform_super_admin">Platform Super Admin (المدير الأعلى)</option>
                    <option value="platform_admin">Platform Admin (مدير المنصة)</option>
                    <option value="platform_operations">Platform Operations (العمليات)</option>
                    <option value="platform_finance">Platform Finance (المالية)</option>
                    <option value="platform_support">Platform Support (الدعم الفني)</option>
                    <option value="platform_security_auditor">Platform Security Auditor (الأمان)</option>
                    <option value="platform_read_only_auditor">Platform Read-Only Auditor (تدقيق قراءة)</option>
                  </optgroup>
                  <optgroup label="أدوار مزودي الخدمة (Provider Roles)">
                    <option value="owner">Owner (مالك المنشأة)</option>
                    <option value="manager">Manager (مدير عام)</option>
                    <option value="branch_manager">Branch Manager (مدير فرع)</option>
                    <option value="accountant">Accountant (محاسب)</option>
                    <option value="employee">Employee (موظف)</option>
                    <option value="staff">Staff (طاقم عمل)</option>
                  </optgroup>
                </select>
              </div>

              <div>
                <label className="block text-[#1E293B] font-semibold mb-1">سبب التعديل (إلزامي للتدقيق الأمني):</label>
                <textarea
                  required
                  rows={2}
                  value={roleChangeReason}
                  onChange={(e) => setRoleChangeReason(e.target.value)}
                  placeholder="اكتب مبرر تعديل الصلاحية للمستخدم..."
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs focus:border-[#582F8E] focus:outline-none bg-[#F8FAFC]"
                />
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-[10px] text-[11px] text-amber-800 leading-relaxed">
                قاعدة أمان المنصة: النظام يمنع عزل أو تجريد آخر مدير أعلى مسجل بالمنصة (Last Super Admin Protection Rule).
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setRoleModalUser(null)}
                  className="px-4 py-2 border border-[#E2E8F0] rounded-[10px] text-[#64748B] hover:bg-slate-50 transition"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#582F8E] text-white rounded-[10px] font-bold hover:bg-[#482476] transition shadow-xs"
                >
                  تأكيد التعديل وتوثيقه
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Support Impersonation Modal */}
      {impersonateModalUser && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-[16px] max-w-md w-full p-6 shadow-xl space-y-4 border border-[#E2E8F0]">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2 text-blue-600">
                <Eye className="w-5 h-5" />
                <h3 className="font-bold text-sm text-[#1E293B]">انتحال صفة الدعم الفني (Support Impersonation)</h3>
              </div>
              <button onClick={() => setImpersonateModalUser(null)} className="text-[#64748B] hover:text-[#1E293B] text-xs">
                ✕
              </button>
            </div>

            <form onSubmit={handleImpersonationSubmit} className="space-y-3 text-xs">
              <div>
                <span className="text-[#64748B]">المستخدم المستهدف:</span>
                <div className="font-bold text-sm text-[#1E293B] mt-0.5">{impersonateModalUser.name}</div>
                <div className="text-[11px] text-[#64748B]">الدور: {impersonateModalUser.role}</div>
              </div>

              <div>
                <label className="block text-[#1E293B] font-semibold mb-1">سبب الدعم الفني والمحاكاة (إلزامي):</label>
                <textarea
                  required
                  rows={2}
                  value={impersonateReason}
                  onChange={(e) => setImpersonateReason(e.target.value)}
                  placeholder="رقم تذكرة الدعم الفني أو وصف المشكلة للمعاينة..."
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs focus:border-[#582F8E] focus:outline-none bg-[#F8FAFC]"
                />
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-[10px] text-[11px] text-blue-900 leading-relaxed">
                قواعد الدعم الفني:
                <ul className="list-disc list-inside mt-1 space-y-0.5">
                  <li>لا يتم إخفاء هوية الأدمن الحقيقي في سجلات التدقيق.</li>
                  <li>سيظهر شريط علوي دائم ينبه بوجود جلسة محاكاة نشطة.</li>
                  <li>لا يمكن للمستخدم المنتحل ترقية صلاحياته لمنصة التحكم.</li>
                </ul>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setImpersonateModalUser(null)}
                  className="px-4 py-2 border border-[#E2E8F0] rounded-[10px] text-[#64748B] hover:bg-slate-50 transition"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-[10px] font-bold hover:bg-blue-700 transition shadow-xs"
                >
                  بدء جلسة الدعم والمحاكاة
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Force Logout Modal */}
      {forceLogoutUser && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-[16px] max-w-md w-full p-6 shadow-xl space-y-4 border border-[#E2E8F0]">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2 text-rose-600">
                <LogOut className="w-5 h-5" />
                <h3 className="font-bold text-sm text-[#1E293B]">تأكيد فرض تسجيل الخروج</h3>
              </div>
              <button onClick={() => setForceLogoutUser(null)} className="text-[#64748B] hover:text-[#1E293B] text-xs">
                ✕
              </button>
            </div>

            <form onSubmit={handleForceLogoutSubmit} className="space-y-3 text-xs">
              <div>
                <p className="text-xs text-[#1E293B]">
                  هل أنت متأكد من رغبتك في إلغاء كافة الجلسات النشطة للمستخدم <span className="font-bold">{forceLogoutUser.name}</span>؟ سيتم تسجيل خروجه فوراً من جميع الأجهزة.
                </p>
              </div>

              <div>
                <label className="block text-[#1E293B] font-semibold mb-1">سبب الإجراء:</label>
                <input
                  type="text"
                  required
                  value={logoutReason}
                  onChange={(e) => setLogoutReason(e.target.value)}
                  placeholder="مثال: إجراء أمني وقائي / انتهاء ساعات العمل"
                  className="w-full border border-[#E2E8F0] rounded-[10px] p-2 text-xs focus:border-[#582F8E] focus:outline-none bg-[#F8FAFC]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setForceLogoutUser(null)}
                  className="px-4 py-2 border border-[#E2E8F0] rounded-[10px] text-[#64748B] hover:bg-slate-50 transition"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-600 text-white rounded-[10px] font-bold hover:bg-rose-700 transition shadow-xs"
                >
                  تأكيد فرض الخروج
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
