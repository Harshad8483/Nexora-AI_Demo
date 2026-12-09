import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Bell,
  BrainCircuit,
  Briefcase,
  CheckCheck,
  DollarSign,
  FileClock,
  Sparkles,
  Users,
} from 'lucide-react';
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
import { ErrorState, LoadingState } from '@/components/shared/StateViews';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store/authStore';

export function OverviewPage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['overview-summary'],
    queryFn: async () => (await api.get('/overview/summary')).data.data,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/overview/notifications/${id}/read`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['overview-summary'] }),
  });

  if (isLoading) return <LoadingState label="Aggregating cross-system intelligence..." />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  const {
    workforceSummary,
    projectHealthSummary,
    financeSummary,
    crmPipelineSummary,
    aiRecommendations,
    notifications,
    recentActivities,
  } = data;

  return (
    <div className="space-y-6">
      {/* Top 4 Domain KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Workforce & Utilization"
          value={workforceSummary.totalEmployees}
          subtitle={`${workforceSummary.activeEmployees} active • ${workforceSummary.departmentsCount} depts`}
          icon={Users}
          trend={{ label: `${workforceSummary.avgWorkloadPct}% avg load`, positive: workforceSummary.avgWorkloadPct < 88 }}
          accentClass="bg-sky-500/15 text-sky-400"
        />
        <StatCard
          title="Project Delivery Health"
          value={`${projectHealthSummary.totalProjects} Projects`}
          subtitle={`${projectHealthSummary.atRisk} at risk • ${projectHealthSummary.blockedTasks} blocked tasks`}
          icon={Briefcase}
          trend={{
            label: `${projectHealthSummary.completed} completed`,
            positive: projectHealthSummary.atRisk === 0,
          }}
          accentClass="bg-violet-500/15 text-violet-400"
        />
        <StatCard
          title="Net Operating Profit"
          value={formatCurrency(financeSummary.netProfit)}
          subtitle={`Rev ${formatCurrency(financeSummary.totalRevenue)} • Exp ${formatCurrency(financeSummary.totalExpense)}`}
          icon={DollarSign}
          trend={{
            label: `${financeSummary.profitMarginPct}% profit margin`,
            positive: financeSummary.profitMarginPct >= 15,
          }}
          accentClass="bg-emerald-500/15 text-emerald-400"
        />
        <StatCard
          title="CRM Pipeline & ACV"
          value={formatCurrency(crmPipelineSummary.pipelineValue)}
          subtitle={`${crmPipelineSummary.activeLeads} active deals • ${formatCurrency(crmPipelineSummary.totalAcv)} ACV`}
          icon={Activity}
          trend={{
            label: `${crmPipelineSummary.highChurnCount} high churn alert(s)`,
            positive: crmPipelineSummary.highChurnCount === 0,
          }}
          accentClass="bg-amber-500/15 text-amber-400"
        />
      </div>

      {/* Finance & CRM Charts */}
      <div className="grid gap-6 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Cross-Period Revenue vs Expense</CardTitle>
            <CardDescription>Consolidated financial trajectory across active periods</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={financeSummary.monthlySeries}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={12} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Area type="monotone" dataKey="revenue" stroke="#6366f1" fill="url(#revGrad)" strokeWidth={2} name="Revenue" />
                <Area type="monotone" dataKey="expense" stroke="#f43f5e" fill="url(#expGrad)" strokeWidth={2} name="Expense" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>CRM Sales Pipeline Funnel</CardTitle>
            <CardDescription>Active deal value across funnel stages</CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={crmPipelineSummary.pipelineStages} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis type="number" fontSize={11} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                <YAxis type="category" dataKey="stage" width={92} fontSize={11} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Bar dataKey="value" fill="#8b5cf6" radius={[0, 6, 6, 0]} name="Pipeline Value" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Project Health + AI Recommendations */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <BrainCircuit className="h-4 w-4 text-primary" /> AI Executive Recommendations
                </CardTitle>
                <CardDescription>Prioritized cross-system & domain actions</CardDescription>
              </div>
              <Badge variant="default" className="gap-1">
                <Sparkles className="h-3 w-3" /> Live ML
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {aiRecommendations.map((rec: any) => (
              <div key={rec.id} className="rounded-xl border bg-muted/30 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{rec.title}</span>
                  <Badge
                    variant={
                      rec.severity === 'critical'
                        ? 'danger'
                        : rec.severity === 'high'
                          ? 'warning'
                          : 'secondary'
                    }
                  >
                    {rec.domain}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{rec.description}</p>
                <p className="mt-2 text-xs font-medium text-primary">Action: {rec.suggestedAction}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Project Portfolio Health</CardTitle>
            <CardDescription>Execution progress vs budget burn</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {projectHealthSummary.projects.map((p: any) => (
              <div key={p.id} className="space-y-1.5 rounded-xl border p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{p.name}</span>
                  <Badge
                    variant={
                      p.status === 'AT_RISK'
                        ? 'danger'
                        : p.status === 'COMPLETED'
                          ? 'success'
                          : 'default'
                    }
                  >
                    {p.status}
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Progress: {p.progressPct}%</span>
                  <span>
                    Spend: {formatCurrency(p.spent)} / {formatCurrency(p.budget)}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full ${
                      p.status === 'AT_RISK' ? 'bg-rose-500' : 'bg-indigo-500'
                    }`}
                    style={{ width: `${p.progressPct}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Notifications & Recent Activities */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-amber-400" /> Role Notifications
            </CardTitle>
            <CardDescription>Alerts targeted to your workspace role</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {notifications.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">No active alerts.</p>
            ) : (
              notifications.map((n: any) => {
                const isRead = (n.readBy || []).includes(user?.id);
                return (
                  <div
                    key={n._id}
                    className={`flex items-start justify-between gap-3 rounded-xl border p-3 ${
                      isRead ? 'opacity-65' : 'bg-muted/30'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold">{n.title}</span>
                        <Badge variant={n.severity === 'critical' ? 'danger' : 'warning'}>
                          {n.domain}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{n.message}</p>
                    </div>
                    {!isRead && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => markReadMutation.mutate(n._id)}
                        title="Mark as read"
                      >
                        <CheckCheck className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileClock className="h-4 w-4 text-sky-400" /> Recent Workspace Activity
            </CardTitle>
            <CardDescription>Real-time organizational event stream</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {recentActivities.map((act: any) => (
              <div key={act._id} className="flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs">
                <div>
                  <span className="font-semibold">{act.action}</span>
                  <p className="text-muted-foreground">
                    {act.actorEmail} • {act.details || act.resource}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {formatDate(act.createdAt)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
