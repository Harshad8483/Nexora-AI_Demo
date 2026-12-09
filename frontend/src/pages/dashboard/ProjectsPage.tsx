import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Briefcase,
  Calendar,
  CheckCircle2,
  Download,
  ListChecks,
  Plus,
  Users,
} from 'lucide-react';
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

const PROJECT_TABS = [
  { id: 'overview', label: 'Project Overview' },
  { id: 'projects', label: 'Projects' },
  { id: 'tasks', label: 'Task Management' },
  { id: 'allocation', label: 'Team Allocation' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'risk', label: 'Risk Analysis' },
  { id: 'reports', label: 'Project Reports' },
];

export function ProjectsPage() {
  const [tab, setTab] = useState('overview');
  const [projModalOpen, setProjModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const queryClient = useQueryClient();

  const [projForm, setProjForm] = useState({
    name: '',
    code: '',
    clientName: '',
    managerName: 'Noah Sterling',
    status: 'IN_PROGRESS',
    priority: 'HIGH',
    progressPct: 10,
    budget: 100000,
    spent: 0,
    startDate: new Date().toISOString().slice(0, 10),
    dueDate: new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10),
  });

  const [taskForm, setTaskForm] = useState({
    projectId: '',
    title: '',
    assigneeId: '',
    status: 'TODO',
    priority: 'MEDIUM',
    estimatedHours: 12,
    dueDate: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['projects-overview'],
    queryFn: async () => (await api.get('/projects/overview')).data.data,
  });

  const createProject = useMutation({
    mutationFn: (payload: any) => api.post('/projects/projects', payload),
    onSuccess: () => {
      toast.success('Project created');
      setProjModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['projects-overview'] });
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Failed to create project'),
  });

  const createTask = useMutation({
    mutationFn: (payload: any) => api.post('/projects/tasks', payload),
    onSuccess: () => {
      toast.success('Task added');
      setTaskModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['projects-overview'] });
    },
  });

  const updateTaskStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/projects/tasks/${id}`, { status }),
    onSuccess: () => {
      toast.success('Task updated');
      queryClient.invalidateQueries({ queryKey: ['projects-overview'] });
    },
  });

  if (isLoading) return <LoadingState label="Loading Project Portfolio..." />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  const { projects, tasks, teamMembers, stats } = data;

  const exportReport = () => {
    const header = 'Code,Name,Client,Status,Progress%,Budget,Spent,DueDate\n';
    const rows = projects
      .map(
        (p: any) =>
          `${p.code},"${p.name}","${p.clientName || ''}",${p.status},${p.progressPct},${p.budget},${p.spent},${p.dueDate}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexora-projects-report.csv';
    a.click();
    toast.success('Projects CSV exported');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ModuleTabs tabs={PROJECT_TABS} activeTab={tab} onChange={setTab} />
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setTaskModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Add Task
          </Button>
          <Button size="sm" onClick={() => setProjModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New Project
          </Button>
        </div>
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Active Portfolio" value={stats.totalProjects} subtitle={`${stats.avgProgressPct}% avg completion`} icon={Briefcase} />
            <StatCard title="At-Risk Projects" value={stats.atRiskCount} subtitle="Requires scope or capacity intervention" icon={AlertTriangle} accentClass="bg-rose-500/15 text-rose-400" />
            <StatCard title="Blocked Tasks" value={stats.blockedTasksCount} subtitle={`${tasks.length} total tasks`} icon={ListChecks} accentClass="bg-amber-500/15 text-amber-400" />
            <StatCard title="Completed" value={stats.completedCount} subtitle="Delivered on record" icon={CheckCircle2} accentClass="bg-emerald-500/15 text-emerald-400" />
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((p: any) => (
              <Card key={p._id}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-mono text-muted-foreground">{p.code}</p>
                      <h4 className="font-semibold">{p.name}</h4>
                      <p className="text-xs text-muted-foreground">Client: {p.clientName || 'Internal'}</p>
                    </div>
                    <Badge variant={p.status === 'AT_RISK' ? 'danger' : p.status === 'COMPLETED' ? 'success' : 'default'}>
                      {p.status}
                    </Badge>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>Progress</span>
                      <span className="font-semibold">{p.progressPct}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${p.progressPct}%` }} />
                    </div>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Budget: {formatCurrency(p.spent)} / {formatCurrency(p.budget)}</span>
                    <span>Due: {formatDate(p.dueDate)}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'projects' && (
        <DataTable
          data={projects}
          searchPlaceholder="Search projects..."
          columns={[
            { accessorKey: 'code', header: 'Code' },
            { accessorKey: 'name', header: 'Project Name' },
            { accessorKey: 'clientName', header: 'Client' },
            { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <Badge variant="secondary">{row.original.priority}</Badge> },
            { accessorKey: 'progressPct', header: 'Progress', cell: ({ row }) => `${row.original.progressPct}%` },
            { accessorKey: 'budget', header: 'Budget', cell: ({ row }) => formatCurrency(row.original.budget) },
            { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant={row.original.status === 'AT_RISK' ? 'danger' : 'default'}>{row.original.status}</Badge> },
          ]}
        />
      )}

      {tab === 'tasks' && (
        <DataTable<any>
          data={tasks}
          searchPlaceholder="Search tasks..."
          columns={[
            { accessorKey: 'title', header: 'Task' },
            { accessorKey: 'projectName', header: 'Project' },
            { accessorKey: 'assigneeName', header: 'Assignee' },
            { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <Badge variant="secondary">{row.original.priority}</Badge> },
            {
              accessorKey: 'status',
              header: 'Status',
              cell: ({ row }) => (
                <Select
                  value={row.original.status}
                  onChange={(e) => updateTaskStatus.mutate({ id: row.original._id, status: e.target.value })}
                  className="h-8 w-36 text-xs"
                >
                  {['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE', 'BLOCKED'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
              ),
            },
            { accessorKey: 'dueDate', header: 'Due', cell: ({ row }) => formatDate(row.original.dueDate) },
          ]}
        />
      )}

      {tab === 'allocation' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Users className="h-4 w-4 text-primary" /> Team Capacity Allocation</CardTitle>
            <CardDescription>Identify overloaded and underutilized specialists for sprint rebalancing</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {teamMembers.map((m: any) => (
              <div key={m._id} className="space-y-1.5 rounded-xl border p-3.5">
                <div className="flex items-center justify-between text-sm">
                  <div>
                    <span className="font-semibold">{m.fullName}</span>
                    <span className="ml-2 text-xs text-muted-foreground">{m.designation}</span>
                  </div>
                  <Badge variant={m.workloadPct >= 90 ? 'danger' : m.workloadPct <= 55 ? 'warning' : 'success'}>
                    {m.workloadPct}% Allocated
                  </Badge>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full ${m.workloadPct >= 90 ? 'bg-rose-500' : m.workloadPct <= 55 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                    style={{ width: `${Math.min(m.workloadPct, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'timeline' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Calendar className="h-4 w-4 text-indigo-400" /> Delivery Timeline</CardTitle>
            <CardDescription>Start-to-target schedule window across active initiatives</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {projects.map((p: any) => (
              <div key={p._id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4">
                <div>
                  <p className="text-sm font-semibold">{p.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(p.startDate)} → {formatDate(p.dueDate)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium">{p.progressPct}% complete</span>
                  <Badge variant={p.status === 'AT_RISK' ? 'danger' : 'default'}>{p.status}</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'risk' && (
        <Card>
          <CardHeader>
            <CardTitle>Project Delivery Risk Matrix</CardTitle>
            <CardDescription>Budget burn & blocker exposure per project</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {projects.map((p: any) => {
              const burnPct = p.budget > 0 ? Math.round((p.spent / p.budget) * 100) : 0;
              const blocked = tasks.filter((t: any) => t.projectId === p._id && t.status === 'BLOCKED').length;
              return (
                <div key={p._id} className="rounded-xl border p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{p.name}</span>
                    <Badge variant={p.status === 'AT_RISK' || blocked > 0 ? 'danger' : 'success'}>
                      {blocked} Blocked Task(s) • {burnPct}% Budget Burn
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Progress is at {p.progressPct}% against {burnPct}% budget consumed.
                  </p>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {tab === 'reports' && (
        <Card>
          <CardHeader>
            <CardTitle>Project Execution Reports</CardTitle>
            <CardDescription>Download portfolio metrics and budget utilization CSV</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={exportReport}>
              <Download className="h-4 w-4" /> Export Portfolio CSV
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Create Project Modal */}
      <Modal open={projModalOpen} onClose={() => setProjModalOpen(false)} title="Create New Project">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            createProject.mutate(projForm);
          }}
        >
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <Label>Project Name</Label>
              <Input required value={projForm.name} onChange={(e) => setProjForm({ ...projForm, name: e.target.value })} />
            </div>
            <div>
              <Label>Code</Label>
              <Input required placeholder="PRJ-01" value={projForm.code} onChange={(e) => setProjForm({ ...projForm, code: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Client Name</Label>
              <Input value={projForm.clientName} onChange={(e) => setProjForm({ ...projForm, clientName: e.target.value })} />
            </div>
            <div>
              <Label>Budget ($)</Label>
              <Input type="number" required value={projForm.budget} onChange={(e) => setProjForm({ ...projForm, budget: Number(e.target.value) })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Start Date</Label>
              <Input type="date" required value={projForm.startDate} onChange={(e) => setProjForm({ ...projForm, startDate: e.target.value })} />
            </div>
            <div>
              <Label>Due Date</Label>
              <Input type="date" required value={projForm.dueDate} onChange={(e) => setProjForm({ ...projForm, dueDate: e.target.value })} />
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={createProject.isPending}>
            Launch Project
          </Button>
        </form>
      </Modal>

      {/* Create Task Modal */}
      <Modal open={taskModalOpen} onClose={() => setTaskModalOpen(false)} title="Create Project Task">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const targetProjectId = taskForm.projectId || projects[0]?._id;
            if (!targetProjectId) return toast.error('Create a project first');
            createTask.mutate({ ...taskForm, projectId: targetProjectId });
          }}
        >
          <div>
            <Label>Project</Label>
            <Select
              value={taskForm.projectId || projects[0]?._id || ''}
              onChange={(e) => setTaskForm({ ...taskForm, projectId: e.target.value })}
            >
              {projects.map((p: any) => (
                <option key={p._id} value={p._id}>{p.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Task Title</Label>
            <Input required value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Assignee</Label>
              <Select value={taskForm.assigneeId} onChange={(e) => setTaskForm({ ...taskForm, assigneeId: e.target.value })}>
                <option value="">Unassigned</option>
                {teamMembers.map((m: any) => (
                  <option key={m._id} value={m._id}>{m.fullName}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Due Date</Label>
              <Input type="date" required value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
            </div>
          </div>
          <Button type="submit" className="w-full">Add Task</Button>
        </form>
      </Modal>
    </div>
  );
}
