import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import {
  BriefcaseBusiness,
  Building,
  Check,
  Download,
  Plus,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { StatCard } from '@/components/shared/StatCard';
import { DataTable } from '@/components/shared/DataTable';
import { ErrorState, LoadingState } from '@/components/shared/StateViews';
import { ModuleTabs } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';

const HR_TABS = [
  { id: 'overview', label: 'HR Overview' },
  { id: 'employees', label: 'Employees' },
  { id: 'attendance', label: 'Attendance' },
  { id: 'leaves', label: 'Leave Management' },
  { id: 'payroll', label: 'Payroll' },
  { id: 'departments', label: 'Departments' },
  { id: 'recruitment', label: 'Recruitment' },
  { id: 'reports', label: 'HR Reports' },
];

export function HRMSPage() {
  const [tab, setTab] = useState('overview');
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const queryClient = useQueryClient();

  const [empForm, setEmpForm] = useState({
    fullName: '',
    email: '',
    departmentName: 'Engineering & AI',
    designation: '',
    baseSalary: 110000,
    workloadPct: 75,
  });

  const [deptForm, setDeptForm] = useState({
    name: '',
    code: '',
    headName: '',
    budgetAllocated: 150000,
    headcountTarget: 8,
  });

  const [jobForm, setJobForm] = useState({
    jobTitle: '',
    departmentName: 'Engineering & AI',
    openings: 1,
    targetHireDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['hrms-overview'],
    queryFn: async () => (await api.get('/hrms/overview')).data.data,
  });

  const createEmp = useMutation({
    mutationFn: (payload: any) => api.post('/hrms/employees', payload),
    onSuccess: () => {
      toast.success('Employee onboarded');
      setEmpModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['hrms-overview'] });
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Failed to add employee'),
  });

  const createDept = useMutation({
    mutationFn: (payload: any) => api.post('/hrms/departments', payload),
    onSuccess: () => {
      toast.success('Department created');
      setDeptModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['hrms-overview'] });
    },
  });

  const createJob = useMutation({
    mutationFn: (payload: any) => api.post('/hrms/recruitment', payload),
    onSuccess: () => {
      toast.success('Job requisition opened');
      setJobModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['hrms-overview'] });
    },
  });

  const updateLeave = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'APPROVED' | 'REJECTED' }) =>
      api.patch(`/hrms/leaves/${id}/status`, { status }),
    onSuccess: () => {
      toast.success('Leave status updated');
      queryClient.invalidateQueries({ queryKey: ['hrms-overview'] });
    },
  });

  if (isLoading) return <LoadingState label="Loading HRMS & Workforce data..." />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  const { employees, departments, attendance, leaves, payrolls, recruitments, stats } = data;

  const employeeCols: ColumnDef<any>[] = [
    { accessorKey: 'employeeCode', header: 'ID' },
    {
      accessorKey: 'fullName',
      header: 'Employee',
      cell: ({ row }) => (
        <div>
          <p className="font-medium">{row.original.fullName}</p>
          <p className="text-xs text-muted-foreground">{row.original.email}</p>
        </div>
      ),
    },
    { accessorKey: 'departmentName', header: 'Department' },
    { accessorKey: 'designation', header: 'Role' },
    {
      accessorKey: 'workloadPct',
      header: 'Workload',
      cell: ({ row }) => (
        <Badge
          variant={
            row.original.workloadPct >= 90
              ? 'danger'
              : row.original.workloadPct <= 55
                ? 'warning'
                : 'success'
          }
        >
          {row.original.workloadPct}%
        </Badge>
      ),
    },
    {
      accessorKey: 'baseSalary',
      header: 'Annual Salary',
      cell: ({ row }) => formatCurrency(row.original.baseSalary),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'ACTIVE' ? 'success' : 'warning'}>
          {row.original.status}
        </Badge>
      ),
    },
  ];

  const exportHRReport = () => {
    const headers = 'Code,Name,Department,Designation,Salary,Workload%,Status\n';
    const rows = employees
      .map(
        (e: any) =>
          `${e.employeeCode},"${e.fullName}","${e.departmentName}","${e.designation}",${e.baseSalary},${e.workloadPct},${e.status}`
      )
      .join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexora-hr-workforce-report.csv';
    a.click();
    toast.success('HR Workforce CSV exported');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ModuleTabs tabs={HR_TABS} activeTab={tab} onChange={setTab} />
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={exportHRReport}>
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
          <Button size="sm" onClick={() => setEmpModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Add Employee
          </Button>
        </div>
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Total Headcount" value={stats.totalHeadcount} subtitle={`${stats.activeCount} active`} icon={Users} />
            <StatCard title="Avg Workload" value={`${stats.avgWorkloadPct}%`} subtitle="Target band: 65–85%" icon={UserCheck} accentClass="bg-amber-500/15 text-amber-400" />
            <StatCard title="Monthly Payroll" value={formatCurrency(stats.monthlyPayrollTotal)} subtitle={`${payrolls.length} cycles logged`} icon={Wallet} accentClass="bg-emerald-500/15 text-emerald-400" />
            <StatCard title="Open Requisitions" value={stats.openRequisitions} subtitle={`${stats.pendingLeaves} pending leaves`} icon={BriefcaseBusiness} accentClass="bg-violet-500/15 text-violet-400" />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Workforce Workload Distribution</CardTitle>
              <CardDescription>Individual capacity percentage across active personnel</CardDescription>
            </CardHeader>
            <CardContent className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={employees}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="fullName" fontSize={11} />
                  <YAxis fontSize={12} unit="%" />
                  <Tooltip />
                  <Bar dataKey="workloadPct" fill="#6366f1" radius={[6, 6, 0, 0]} name="Workload %" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'employees' && <DataTable columns={employeeCols} data={employees} searchPlaceholder="Search employees..." />}

      {tab === 'attendance' && (
        <Card>
          <CardHeader>
            <CardTitle>Daily Attendance Log</CardTitle>
            <CardDescription>Presence, remote work & logged hours</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {attendance.map((a: any) => (
              <div key={a._id} className="flex items-center justify-between rounded-xl border px-4 py-3 text-sm">
                <div>
                  <p className="font-medium">{a.employeeName}</p>
                  <p className="text-xs text-muted-foreground">{a.date}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground">{a.hoursWorked}h logged</span>
                  <Badge variant={a.status === 'ABSENT' ? 'danger' : a.status === 'LATE' ? 'warning' : 'success'}>
                    {a.status}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'leaves' && (
        <Card>
          <CardHeader>
            <CardTitle>Leave Approvals Queue</CardTitle>
            <CardDescription>Review and approve employee leave requests</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {leaves.map((l: any) => (
              <div key={l._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{l.employeeName}</span>
                    <Badge variant="secondary">{l.leaveType}</Badge>
                    <Badge variant={l.status === 'APPROVED' ? 'success' : l.status === 'REJECTED' ? 'danger' : 'warning'}>
                      {l.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatDate(l.startDate)} → {formatDate(l.endDate)} • {l.reason}
                  </p>
                </div>
                {l.status === 'PENDING' && (
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => updateLeave.mutate({ id: l._id, status: 'APPROVED' })}>
                      <Check className="h-3.5 w-3.5 text-emerald-500" /> Approve
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => updateLeave.mutate({ id: l._id, status: 'REJECTED' })}>
                      <X className="h-3.5 w-3.5 text-rose-500" /> Reject
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'payroll' && (
        <DataTable
          data={payrolls}
          searchPlaceholder="Search payroll..."
          columns={[
            { accessorKey: 'employeeName', header: 'Employee' },
            { accessorKey: 'month', header: 'Period' },
            { accessorKey: 'baseSalary', header: 'Base', cell: ({ row }) => formatCurrency(row.original.baseSalary) },
            { accessorKey: 'bonus', header: 'Bonus', cell: ({ row }) => formatCurrency(row.original.bonus) },
            { accessorKey: 'deductions', header: 'Deductions', cell: ({ row }) => formatCurrency(row.original.deductions) },
            { accessorKey: 'netPay', header: 'Net Pay', cell: ({ row }) => <strong>{formatCurrency(row.original.netPay)}</strong> },
            { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant={row.original.status === 'PROCESSED' ? 'success' : 'warning'}>{row.original.status}</Badge> },
          ]}
        />
      )}

      {tab === 'departments' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setDeptModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Department
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {departments.map((d: any) => (
              <Card key={d._id}>
                <CardContent className="p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Building className="h-4 w-4 text-primary" />
                      <span className="font-semibold">{d.name}</span>
                    </div>
                    <Badge>{d.code}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">Department Head: {d.headName}</p>
                  <div className="flex justify-between pt-2 text-xs">
                    <span>Budget: {formatCurrency(d.budgetAllocated)}</span>
                    <span>Target Headcount: {d.headcountTarget}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'recruitment' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setJobModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Open Requisition
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {recruitments.map((r: any) => (
              <Card key={r._id}>
                <CardContent className="p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{r.jobTitle}</span>
                    <Badge>{r.stage}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.departmentName}</p>
                  <div className="flex justify-between pt-2 text-xs text-muted-foreground">
                    <span>{r.openings} opening(s) • {r.applicantsCount} applicants</span>
                    <span>Target: {formatDate(r.targetHireDate)}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <Card>
          <CardHeader>
            <CardTitle>Executive HR Summary Report</CardTitle>
            <CardDescription>Workforce cost, department distribution & compliance snapshot</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3 text-sm">
              <div className="rounded-xl border p-4">
                <p className="text-xs text-muted-foreground">Annualized Payroll Commitment</p>
                <p className="mt-1 text-xl font-bold">
                  {formatCurrency(employees.reduce((s: number, e: any) => s + e.baseSalary, 0))}
                </p>
              </div>
              <div className="rounded-xl border p-4">
                <p className="text-xs text-muted-foreground">Overloaded Staff (&ge;90%)</p>
                <p className="mt-1 text-xl font-bold text-rose-400">
                  {employees.filter((e: any) => e.workloadPct >= 90).length}
                </p>
              </div>
              <div className="rounded-xl border p-4">
                <p className="text-xs text-muted-foreground">Total Departments</p>
                <p className="mt-1 text-xl font-bold">{departments.length}</p>
              </div>
            </div>
            <Button onClick={exportHRReport}>
              <Download className="h-4 w-4" /> Download Full HR CSV Report
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Add Employee Modal */}
      <Modal open={empModalOpen} onClose={() => setEmpModalOpen(false)} title="Onboard New Employee">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            createEmp.mutate(empForm);
          }}
        >
          <div>
            <Label>Full Name</Label>
            <Input required value={empForm.fullName} onChange={(e) => setEmpForm({ ...empForm, fullName: e.target.value })} />
          </div>
          <div>
            <Label>Work Email</Label>
            <Input required type="email" value={empForm.email} onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Department</Label>
              <Select value={empForm.departmentName} onChange={(e) => setEmpForm({ ...empForm, departmentName: e.target.value })}>
                {departments.map((d: any) => (
                  <option key={d._id} value={d.name}>{d.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Designation</Label>
              <Input required value={empForm.designation} onChange={(e) => setEmpForm({ ...empForm, designation: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Annual Base Salary ($)</Label>
              <Input type="number" required value={empForm.baseSalary} onChange={(e) => setEmpForm({ ...empForm, baseSalary: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Initial Workload (%)</Label>
              <Input type="number" required value={empForm.workloadPct} onChange={(e) => setEmpForm({ ...empForm, workloadPct: Number(e.target.value) })} />
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={createEmp.isPending}>
            Save Employee
          </Button>
        </form>
      </Modal>

      {/* Add Department Modal */}
      <Modal open={deptModalOpen} onClose={() => setDeptModalOpen(false)} title="Create Department">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            createDept.mutate(deptForm);
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Department Name</Label>
              <Input required value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} />
            </div>
            <div>
              <Label>Code</Label>
              <Input required value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} />
            </div>
          </div>
          <div>
            <Label>Department Head</Label>
            <Input required value={deptForm.headName} onChange={(e) => setDeptForm({ ...deptForm, headName: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Annual Budget ($)</Label>
              <Input type="number" required value={deptForm.budgetAllocated} onChange={(e) => setDeptForm({ ...deptForm, budgetAllocated: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Target Headcount</Label>
              <Input type="number" required value={deptForm.headcountTarget} onChange={(e) => setDeptForm({ ...deptForm, headcountTarget: Number(e.target.value) })} />
            </div>
          </div>
          <Button type="submit" className="w-full">Create Department</Button>
        </form>
      </Modal>

      {/* Add Requisition Modal */}
      <Modal open={jobModalOpen} onClose={() => setJobModalOpen(false)} title="Open Hiring Requisition">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            createJob.mutate(jobForm);
          }}
        >
          <div>
            <Label>Job Title</Label>
            <Input required value={jobForm.jobTitle} onChange={(e) => setJobForm({ ...jobForm, jobTitle: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Department</Label>
              <Select value={jobForm.departmentName} onChange={(e) => setJobForm({ ...jobForm, departmentName: e.target.value })}>
                {departments.map((d: any) => (
                  <option key={d._id} value={d.name}>{d.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Openings</Label>
              <Input type="number" min={1} required value={jobForm.openings} onChange={(e) => setJobForm({ ...jobForm, openings: Number(e.target.value) })} />
            </div>
          </div>
          <div>
            <Label>Target Hire Date</Label>
            <Input type="date" required value={jobForm.targetHireDate} onChange={(e) => setJobForm({ ...jobForm, targetHireDate: e.target.value })} />
          </div>
          <Button type="submit" className="w-full">Publish Requisition</Button>
        </form>
      </Modal>
    </div>
  );
}
