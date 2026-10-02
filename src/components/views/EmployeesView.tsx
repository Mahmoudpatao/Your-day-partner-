import React, { useState } from 'react';
import {
  UserCheck,
  UserPlus,
  Shield,
  Phone,
  Mail,
  Building2,
  DollarSign,
  Calendar,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { storage } from '../../services/storage';
import { Employee, UserRole } from '../../types';
import { DataTable, Column } from '../common/DataTable';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { Input, Select } from '../common/FormInputs';
import { StatusBadge } from '../common/StatusBadge';

export const EmployeesView: React.FC = () => {
  const { currentBusiness, currentBranchId, currentProvider, currency, hasPermission } = useAuth();
  const { t } = useLanguage();

  const [employees, setEmployees] = useState<Employee[]>(() =>
    storage.getEmployees(currentBusiness?.id, currentBranchId)
  );
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const branches = storage.getBranches(currentBusiness?.id);

  // Form state
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('employee');
  const [branchId, setBranchId] = useState(branches[0]?.id || '');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [salary, setSalary] = useState('8000');

  const reloadData = () => {
    setEmployees(storage.getEmployees(currentBusiness?.id, currentBranchId));
  };

  React.useEffect(() => {
    reloadData();
  }, [currentBusiness?.id, currentBranchId]);

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPermission('manage_employees')) return;
    if (!name || !email) return;

    const newEmp: Employee = {
      id: 'emp_' + Date.now(),
      providerId: currentProvider?.id || 'prov_egypt_1',
      businessId: currentBusiness?.id || 'biz_hall_1',
      branchId,
      name,
      role,
      email,
      phone,
      joinDate: new Date().toISOString().split('T')[0],
      salary: parseFloat(salary) || 0,
      status: 'active',
    };

    storage.saveEmployee(newEmp);
    setIsAddModalOpen(false);
    setName('');
    setEmail('');
    setPhone('');
    reloadData();
  };

  const columns: Column<Employee>[] = [
    {
      key: 'name',
      header: 'اسم الموظف',
      render: (e) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#F3EAFA] text-[#582F8E] flex items-center justify-center font-bold text-xs shrink-0">
            {e.name.charAt(0)}
          </div>
          <div>
            <span className="font-bold text-[#1E293B] block">{e.name}</span>
            <span className="text-[11px] text-[#64748B]">{e.email}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'الدور الوظيفي والصلاحيات',
      render: (e) => (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#582F8E] bg-[#F3EAFA] px-2 py-0.5 rounded">
          <Shield className="w-3 h-3" />
          {t(`role.${e.role}`)}
        </span>
      ),
    },
    {
      key: 'branch',
      header: 'الفرع المخصص',
      render: (e) => {
        const br = branches.find((b) => b.id === e.branchId);
        return <span className="text-xs text-[#475569]">{br?.name || 'الفرع الرئيسي'}</span>;
      },
    },
    {
      key: 'phone',
      header: 'رقم الهاتف',
      render: (e) => (
        <span className="font-mono text-xs text-[#475569]" dir="ltr">
          {e.phone}
        </span>
      ),
    },
    {
      key: 'joinDate',
      header: 'تاريخ الانضمام',
      render: (e) => <span className="text-xs text-[#64748B]">{e.joinDate}</span>,
    },
    {
      key: 'status',
      header: 'الحالة',
      render: (e) => <StatusBadge status={e.status} />,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#1E293B]">{t('nav.employees')}</h2>
          <p className="text-xs text-[#64748B]">
            فريق العمل، مدراء الفروع، طواقم التنسيق، وصلاحيات الوصول للمنظومة
          </p>
        </div>
        {hasPermission('manage_employees') && (
          <Button
            variant="primary"
            icon={<UserPlus className="w-4 h-4" />}
            onClick={() => setIsAddModalOpen(true)}
          >
            إضافة موظف جديد
          </Button>
        )}
      </div>

      {/* Table */}
      <DataTable
        columns={columns}
        data={employees}
        keyExtractor={(e) => e.id}
        searchPlaceholder="البحث بالاسم أو البريد أو الهاتف..."
        searchFilter={(e, q) =>
          e.name.toLowerCase().includes(q) ||
          e.email.toLowerCase().includes(q) ||
          e.phone.includes(q)
        }
        emptyMessage="لا يوجد موظفون مسجلون"
        emptySubtext="قم بإضافة طاقم العمل وتعيين أدوارهم الوظيفية"
        emptyAction={{
          label: 'إضافة موظف',
          onClick: () => setIsAddModalOpen(true),
        }}
      />

      {/* Add Employee Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="إضافة موظف جديد"
        subtitle={`إلحاق موظف بنشاط ${currentBusiness?.name}`}
      >
        <form onSubmit={handleAddEmployee} className="space-y-4">
          <Input
            label="اسم الموظف الكامل *"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: يوسف إبراهيم"
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="الدور الوظيفي *"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              options={[
                { value: 'manager', label: t('role.manager') },
                { value: 'branch_manager', label: t('role.branch_manager') },
                { value: 'accountant', label: t('role.accountant') },
                { value: 'employee', label: t('role.employee') },
                { value: 'staff', label: t('role.staff') },
              ]}
            />
            <Select
              label="الفرع المكلف به *"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              options={branches.map((b) => ({ value: b.id, label: b.name }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="البريد الإلكتروني المهني *"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@laylatelomr.eg"
            />
            <Input
              label="رقم الهاتف المحمول"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+20 100 000 0000"
              dir="ltr"
            />
          </div>
          <Input
            label={`الراتب الشهري (${currency})`}
            type="number"
            value={salary}
            onChange={(e) => setSalary(e.target.value)}
          />
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" variant="primary">
              حفظ الموظف
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
