import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { DollarSign, Download, PieChart, Plus, TrendingDown, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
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

const FIN_TABS = [
  { id: 'overview', label: 'Finance Overview' },
  { id: 'revenue', label: 'Revenue' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'budgets', label: 'Budgets' },
  { id: 'profit', label: 'Profit Analysis' },
  { id: 'cashflow', label: 'Cash Flow' },
  { id: 'forecast', label: 'Forecasting' },
  { id: 'reports', label: 'Financial Reports' },
];

export function FinancePage() {
  const [tab, setTab] = useState('overview');
  const [recModalOpen, setRecModalOpen] = useState(false);
  const [budModalOpen, setBudModalOpen] = useState(false);
  const queryClient = useQueryClient();

  const [recForm, setRecForm] = useState({
    type: 'REVENUE',
    category: 'Enterprise Subscriptions',
    description: '',
    amount: 25000,
    date: new Date().toISOString().slice(0, 10),
    status: 'CLEARED',
  });

  const [budForm, setBudForm] = useState({
    departmentOrCategory: '',
    period: 'Q4 2026',
    allocatedAmount: 50000,
    spentAmount: 0,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['finance-overview'],
    queryFn: async () => (await api.get('/finance/overview')).data.data,
  });

  const { data: aiData } = useQuery({
    queryKey: ['ai-insights'],
    queryFn: async () => (await api.get('/ai/insights')).data.data,
  });

  const createRecord = useMutation({
    mutationFn: (payload: any) => api.post('/finance/records', payload),
    onSuccess: () => {
      toast.success('Financial entry recorded');
      setRecModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['finance-overview'] });
      queryClient.invalidateQueries({ queryKey: ['ai-insights'] });
    },
  });

  const createBudget = useMutation({
    mutationFn: (payload: any) => api.post('/finance/budgets', payload),
    onSuccess: () => {
      toast.success('Budget allocation saved');
      setBudModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['finance-overview'] });
    },
  });

  if (isLoading) return <LoadingState label="Loading Finance & FP&A workspace..." />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  const { records, budgets, cashFlowSeries, stats } = data;
  const revenues = records.filter((r: any) => r.type === 'REVENUE');
  const expenses = records.filter((r: any) => r.type === 'EXPENSE');

  const exportFinanceCSV = () => {
    const header = 'Type,Category,Description,Amount,Date,Status\n';
    const rows = records
      .map((r: any) => `${r.type},"${r.category}","${r.description}",${r.amount},${r.date},${r.status}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexora-finance-ledger.csv';
    a.click();
    toast.success('Finance Ledger CSV exported');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ModuleTabs tabs={FIN_TABS} activeTab={tab} onChange={setTab} />
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setBudModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Add Budget
          </Button>
          <Button size="sm" onClick={() => setRecModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Record Entry
          </Button>
        </div>
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Total Revenue" value={formatCurrency(stats.totalRevenue)} icon={TrendingUp} accentClass="bg-emerald-500/15 text-emerald-400" />
            <StatCard title="Total Expenses" value={formatCurrency(stats.totalExpense)} icon={TrendingDown} accentClass="bg-rose-500/15 text-rose-400" />
            <StatCard title="Net Profit" value={formatCurrency(stats.netProfit)} subtitle={`${stats.profitMarginPct}% margin`} icon={DollarSign} />
            <StatCard
              title="Budget Utilization"
              value={`${stats.totalBudgetAllocated > 0 ? Math.round((stats.totalBudgetSpent / stats.totalBudgetAllocated) * 100) : 0}%`}
              subtitle={`${formatCurrency(stats.totalBudgetSpent)} of ${formatCurrency(stats.totalBudgetAllocated)}`}
              icon={PieChart}
              accentClass="bg-amber-500/15 text-amber-400"
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Revenue, Expense & Net Cash Flow</CardTitle>
              <CardDescription>Monthly consolidated ledger performance</CardDescription>
            </CardHeader>
            <CardContent className="h-[290px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cashFlowSeries}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  <Bar dataKey="revenue" fill="#10b981" radius={[4, 4, 0, 0]} name="Revenue" />
                  <Bar dataKey="expense" fill="#f43f5e" radius={[4, 4, 0, 0]} name="Expense" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {(tab === 'revenue' || tab === 'expenses') && (
        <DataTable
          data={tab === 'revenue' ? revenues : expenses}
          searchPlaceholder={`Search ${tab}...`}
          columns={[
            { accessorKey: 'category', header: 'Category' },
            { accessorKey: 'description', header: 'Description' },
            { accessorKey: 'amount', header: 'Amount', cell: ({ row }) => <strong>{formatCurrency(row.original.amount)}</strong> },
            { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
            { accessorKey: 'status', header: 'Status', cell: ({ row }) => <Badge variant={row.original.status === 'CLEARED' ? 'success' : 'warning'}>{row.original.status}</Badge> },
          ]}
        />
      )}

      {tab === 'budgets' && (
        <div className="grid gap-4 md:grid-cols-2">
          {budgets.map((b: any) => {
            const pct = b.allocatedAmount > 0 ? Math.round((b.spentAmount / b.allocatedAmount) * 100) : 0;
            const exceeded = pct >= 100;
            return (
              <Card key={b._id}>
                <CardContent className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold">{b.departmentOrCategory}</h4>
                      <p className="text-xs text-muted-foreground">{b.period}</p>
                    </div>
                    <Badge variant={exceeded ? 'danger' : pct >= 85 ? 'warning' : 'success'}>
                      {pct}% used
                    </Badge>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full ${exceeded ? 'bg-rose-500' : pct >= 85 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Spent {formatCurrency(b.spentAmount)} of {formatCurrency(b.allocatedAmount)}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {(tab === 'profit' || tab === 'cashflow') && (
        <Card>
          <CardHeader>
            <CardTitle>{tab === 'profit' ? 'Profitability Trajectory' : 'Net Cash Flow Trend'}</CardTitle>
            <CardDescription>Net operating cash flow across reporting months</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cashFlowSeries}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={12} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Area type="monotone" dataKey="netCashFlow" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} name="Net Cash Flow" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {tab === 'forecast' && (
        <Card>
          <CardHeader>
            <CardTitle>ML Financial Forecasting (Next 3 Months)</CardTitle>
            <CardDescription>Powered by FastAPI Scikit-learn Ridge Regression</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(aiData?.financialForecast || []).map((f: any) => (
              <div key={f.period} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-sm">
                <span className="font-semibold">{f.period}</span>
                <div className="flex gap-6 text-xs">
                  <span>Projected Rev: <strong className="text-emerald-400">{formatCurrency(f.projectedRevenue)}</strong></span>
                  <span>Projected Exp: <strong className="text-rose-400">{formatCurrency(f.projectedExpense)}</strong></span>
                  <span>Projected Profit: <strong className="text-indigo-400">{formatCurrency(f.projectedProfit)}</strong></span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'reports' && (
        <Card>
          <CardHeader>
            <CardTitle>Financial Statements & Exports</CardTitle>
            <CardDescription>Export full revenue & expense ledger for external audit</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={exportFinanceCSV}>
              <Download className="h-4 w-4" /> Export Financial Ledger CSV
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Record Entry Modal */}
      <Modal open={recModalOpen} onClose={() => setRecModalOpen(false)} title="Record Revenue or Expense">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            createRecord.mutate(recForm);
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Type</Label>
              <Select value={recForm.type} onChange={(e) => setRecForm({ ...recForm, type: e.target.value })}>
                <option value="REVENUE">REVENUE</option>
                <option value="EXPENSE">EXPENSE</option>
              </Select>
            </div>
            <div>
              <Label>Amount ($)</Label>
              <Input type="number" required value={recForm.amount} onChange={(e) => setRecForm({ ...recForm, amount: Number(e.target.value) })} />
            </div>
          </div>
          <div>
            <Label>Category</Label>
            <Input required value={recForm.category} onChange={(e) => setRecForm({ ...recForm, category: e.target.value })} />
          </div>
          <div>
            <Label>Description</Label>
            <Input required value={recForm.description} onChange={(e) => setRecForm({ ...recForm, description: e.target.value })} />
          </div>
          <div>
            <Label>Date</Label>
            <Input type="date" required value={recForm.date} onChange={(e) => setRecForm({ ...recForm, date: e.target.value })} />
          </div>
          <Button type="submit" className="w-full">Save Entry</Button>
        </form>
      </Modal>

      {/* Budget Modal */}
      <Modal open={budModalOpen} onClose={() => setBudModalOpen(false)} title="Create Budget Allocation">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            createBudget.mutate(budForm);
          }}
        >
          <div>
            <Label>Department / Category</Label>
            <Input required value={budForm.departmentOrCategory} onChange={(e) => setBudForm({ ...budForm, departmentOrCategory: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Period</Label>
              <Input required value={budForm.period} onChange={(e) => setBudForm({ ...budForm, period: e.target.value })} />
            </div>
            <div>
              <Label>Allocated ($)</Label>
              <Input type="number" required value={budForm.allocatedAmount} onChange={(e) => setBudForm({ ...budForm, allocatedAmount: Number(e.target.value) })} />
            </div>
          </div>
          <Button type="submit" className="w-full">Save Budget</Button>
        </form>
      </Modal>
    </div>
  );
}
