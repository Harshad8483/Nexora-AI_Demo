import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Activity,
  Briefcase,
  Building2,
  Download,
  HeartHandshake,
  MessageSquare,
  Plus,
  Target,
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

const CRM_TABS = [
  { id: 'overview', label: 'CRM Overview' },
  { id: 'customers', label: 'Customers' },
  { id: 'leads', label: 'Leads' },
  { id: 'pipeline', label: 'Sales Pipeline' },
  { id: 'feedback', label: 'Client Feedback' },
  { id: 'projects', label: 'Client Projects' },
  { id: 'analytics', label: 'Customer Analytics' },
  { id: 'reports', label: 'CRM Reports' },
];

export function CRMPage() {
  const [tab, setTab] = useState('overview');
  const [custModalOpen, setCustModalOpen] = useState(false);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const queryClient = useQueryClient();

  const [custForm, setCustForm] = useState({
    companyName: '',
    contactName: '',
    email: '',
    industry: 'Technology',
    tier: 'GROWTH',
    annualContractValue: 85000,
    healthScore: 82,
  });

  const [leadForm, setLeadForm] = useState({
    name: '',
    company: '',
    email: '',
    source: 'INBOUND',
    stage: 'QUALIFIED',
    estimatedValue: 65000,
    probabilityPct: 40,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['crm-overview'],
    queryFn: async () => (await api.get('/crm/overview')).data.data,
  });

  const createCustomer = useMutation({
    mutationFn: (payload: any) => api.post('/crm/customers', payload),
    onSuccess: () => {
      toast.success('Customer account added');
      setCustModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['crm-overview'] });
    },
  });

  const createLead = useMutation({
    mutationFn: (payload: any) => api.post('/crm/leads', payload),
    onSuccess: () => {
      toast.success('Lead created');
      setLeadModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['crm-overview'] });
    },
  });

  const updateLeadStage = useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: string }) =>
      api.patch(`/crm/leads/${id}/stage`, { stage }),
    onSuccess: () => {
      toast.success('Pipeline stage updated');
      queryClient.invalidateQueries({ queryKey: ['crm-overview'] });
    },
  });

  if (isLoading) return <LoadingState label="Loading CRM & Revenue Pipeline..." />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  const { customers, leads, feedback, clientProjects, stats } = data;

  const pipelineByStage = ['NEW', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'].map(
    (stage) => {
      const items = leads.filter((l: any) => l.stage === stage);
      return {
        stage,
        count: items.length,
        value: items.reduce((s: number, i: any) => s + i.estimatedValue, 0),
      };
    }
  );

  const exportCRM = () => {
    const header = 'Company,Contact,Tier,ACV,HealthScore,ChurnRisk\n';
    const rows = customers
      .map(
        (c: any) =>
          `"${c.companyName}","${c.contactName}",${c.tier},${c.annualContractValue},${c.healthScore},${c.churnRisk}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexora-crm-accounts.csv';
    a.click();
    toast.success('CRM CSV exported');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ModuleTabs tabs={CRM_TABS} activeTab={tab} onChange={setTab} />
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setLeadModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Add Lead
          </Button>
          <Button size="sm" onClick={() => setCustModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Add Customer
          </Button>
        </div>
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Enterprise Accounts" value={stats.totalCustomers} subtitle={`Avg Health ${stats.avgHealthScore}/100`} icon={Building2} />
            <StatCard title="Total Book ACV" value={formatCurrency(stats.totalAcv)} icon={HeartHandshake} accentClass="bg-emerald-500/15 text-emerald-400" />
            <StatCard title="Active Leads" value={stats.activeLeadsCount} subtitle="In open pipeline" icon={Target} accentClass="bg-amber-500/15 text-amber-400" />
            <StatCard title="Pipeline Value" value={formatCurrency(stats.pipelineValue)} icon={Activity} accentClass="bg-violet-500/15 text-violet-400" />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Sales Pipeline Stage Distribution</CardTitle>
              <CardDescription>Deal value by qualification & closing stage</CardDescription>
            </CardHeader>
            <CardContent className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pipelineByStage}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="stage" fontSize={12} />
                  <YAxis fontSize={12} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  <Bar dataKey="value" fill="#6366f1" radius={[6, 6, 0, 0]} name="Deal Value" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'customers' && (
        <DataTable
          data={customers}
          searchPlaceholder="Search accounts..."
          columns={[
            { accessorKey: 'companyName', header: 'Company' },
            { accessorKey: 'contactName', header: 'Primary Contact' },
            { accessorKey: 'tier', header: 'Tier', cell: ({ row }) => <Badge variant="secondary">{row.original.tier}</Badge> },
            { accessorKey: 'annualContractValue', header: 'ACV', cell: ({ row }) => formatCurrency(row.original.annualContractValue) },
            { accessorKey: 'healthScore', header: 'Health', cell: ({ row }) => `${row.original.healthScore}/100` },
            { accessorKey: 'churnRisk', header: 'Churn Risk', cell: ({ row }) => <Badge variant={row.original.churnRisk === 'HIGH' ? 'danger' : row.original.churnRisk === 'MEDIUM' ? 'warning' : 'success'}>{row.original.churnRisk}</Badge> },
          ]}
        />
      )}

      {tab === 'leads' && (
        <DataTable<any>
          data={leads}
          searchPlaceholder="Search leads..."
          columns={[
            { accessorKey: 'company', header: 'Company' },
            { accessorKey: 'name', header: 'Contact' },
            { accessorKey: 'source', header: 'Source' },
            { accessorKey: 'estimatedValue', header: 'Value', cell: ({ row }) => formatCurrency(row.original.estimatedValue) },
            {
              accessorKey: 'stage',
              header: 'Stage',
              cell: ({ row }) => (
                <Select
                  value={row.original.stage}
                  onChange={(e) => updateLeadStage.mutate({ id: row.original._id, stage: e.target.value })}
                  className="h-8 w-36 text-xs"
                >
                  {['NEW', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
              ),
            },
          ]}
        />
      )}

      {tab === 'pipeline' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pipelineByStage.map((s) => (
            <Card key={s.stage}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">{s.stage}</CardTitle>
                  <Badge>{s.count}</Badge>
                </div>
                <CardDescription>{formatCurrency(s.value)}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {leads
                  .filter((l: any) => l.stage === s.stage)
                  .map((l: any) => (
                    <div key={l._id} className="rounded-lg border bg-muted/30 p-2.5 text-xs">
                      <p className="font-semibold">{l.company}</p>
                      <p className="text-muted-foreground">
                        {l.name} • {formatCurrency(l.estimatedValue)}
                      </p>
                    </div>
                  ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {tab === 'feedback' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><MessageSquare className="h-4 w-4 text-primary" /> Voice of Customer & Sentiment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {feedback.map((f: any) => (
              <div key={f._id} className="rounded-xl border p-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{f.companyName}</span>
                  <Badge variant={f.sentiment === 'NEGATIVE' ? 'danger' : f.sentiment === 'NEUTRAL' ? 'warning' : 'success'}>
                    {f.rating}/5 • {f.sentiment}
                  </Badge>
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">{f.comment}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'projects' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Briefcase className="h-4 w-4 text-violet-400" /> Linked Client Delivery Projects</CardTitle>
            <CardDescription>Cross-system visibility into customer onboarding & delivery risk</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {clientProjects.map((p: any) => (
              <div key={p._id} className="flex items-center justify-between rounded-xl border p-4 text-sm">
                <div>
                  <p className="font-semibold">{p.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Client: {p.clientName} • Due {formatDate(p.dueDate)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs">{p.progressPct}%</span>
                  <Badge variant={p.status === 'AT_RISK' ? 'danger' : 'success'}>{p.status}</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'analytics' && (
        <div className="grid gap-4 sm:grid-cols-2">
          {customers.map((c: any) => (
            <Card key={c._id}>
              <CardContent className="p-5 space-y-2">
                <div className="flex justify-between">
                  <span className="font-semibold">{c.companyName}</span>
                  <Badge variant={c.churnRisk === 'HIGH' ? 'danger' : 'success'}>{c.churnRisk} RISK</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Health: {c.healthScore}/100 • CSAT: {c.satisfactionScore}/5 • ACV: {formatCurrency(c.annualContractValue)}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {tab === 'reports' && (
        <Card>
          <CardHeader>
            <CardTitle>CRM Account & Pipeline Exports</CardTitle>
          </CardHeader>
          <CardContent>
            <Button onClick={exportCRM}>
              <Download className="h-4 w-4" /> Export CRM Accounts CSV
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Add Customer Modal */}
      <Modal open={custModalOpen} onClose={() => setCustModalOpen(false)} title="Add Enterprise Customer">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            createCustomer.mutate(custForm);
          }}
        >
          <div>
            <Label>Company Name</Label>
            <Input required value={custForm.companyName} onChange={(e) => setCustForm({ ...custForm, companyName: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Contact Name</Label>
              <Input required value={custForm.contactName} onChange={(e) => setCustForm({ ...custForm, contactName: e.target.value })} />
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" required value={custForm.email} onChange={(e) => setCustForm({ ...custForm, email: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Tier</Label>
              <Select value={custForm.tier} onChange={(e) => setCustForm({ ...custForm, tier: e.target.value })}>
                <option value="ENTERPRISE">ENTERPRISE</option>
                <option value="GROWTH">GROWTH</option>
                <option value="STARTER">STARTER</option>
              </Select>
            </div>
            <div>
              <Label>ACV ($)</Label>
              <Input type="number" required value={custForm.annualContractValue} onChange={(e) => setCustForm({ ...custForm, annualContractValue: Number(e.target.value) })} />
            </div>
          </div>
          <Button type="submit" className="w-full">Save Customer</Button>
        </form>
      </Modal>

      {/* Add Lead Modal */}
      <Modal open={leadModalOpen} onClose={() => setLeadModalOpen(false)} title="Create Sales Lead">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            createLead.mutate(leadForm);
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Lead Name</Label>
              <Input required value={leadForm.name} onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })} />
            </div>
            <div>
              <Label>Company</Label>
              <Input required value={leadForm.company} onChange={(e) => setLeadForm({ ...leadForm, company: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Email</Label>
              <Input type="email" required value={leadForm.email} onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })} />
            </div>
            <div>
              <Label>Estimated Value ($)</Label>
              <Input type="number" required value={leadForm.estimatedValue} onChange={(e) => setLeadForm({ ...leadForm, estimatedValue: Number(e.target.value) })} />
            </div>
          </div>
          <Button type="submit" className="w-full">Add Lead</Button>
        </form>
      </Modal>
    </div>
  );
}
