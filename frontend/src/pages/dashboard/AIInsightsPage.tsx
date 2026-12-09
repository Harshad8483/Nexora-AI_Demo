import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  AlertOctagon,
  BrainCircuit,
  Cpu,
  Flame,
  Play,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { ErrorState, LoadingState } from '@/components/shared/StateViews';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';

export function AIInsightsPage() {
  const [simParams, setSimParams] = useState({
    revenueGrowthDeltaPct: 12,
    headcountDelta: 2,
    expenseReductionPct: 5,
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['ai-insights'],
    queryFn: async () => (await api.get('/ai/insights')).data.data,
  });

  const simMutation = useMutation({
    mutationFn: async () => (await api.post('/ai/simulate', simParams)).data.data,
  });

  if (isLoading) return <LoadingState label="Running Scikit-learn & Pandas decision models..." />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  const kpis = data.kpis || {};

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="border-indigo-500/30 bg-gradient-to-r from-indigo-500/10 via-violet-500/10 to-transparent">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-400">
              <BrainCircuit className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold">Nexora Decision Intelligence Center</h2>
                <Badge variant="default" className="gap-1">
                  <Cpu className="h-3 w-3" /> {data.engineMode || 'fastapi-ml'}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Scope: <strong>{data.scopedDomain}</strong> • Cross-system ML risk scoring, anomaly
                detection & Ridge forecasting
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <Sparkles className="h-3.5 w-3.5" /> Recompute Models
          </Button>
        </CardContent>
      </Card>

      {/* Aggregated KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Avg Workforce Load</p>
            <p className="mt-1 text-2xl font-bold">{kpis.avgWorkloadPct}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">At-Risk Projects</p>
            <p className="mt-1 text-2xl font-bold text-rose-400">{kpis.atRiskProjects}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Profit Margin</p>
            <p className="mt-1 text-2xl font-bold text-emerald-400">{kpis.profitMarginPct}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Active Pipeline Value</p>
            <p className="mt-1 text-2xl font-bold text-indigo-400">
              {formatCurrency(kpis.activePipelineValue)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Cross-System Recommendations & Anomaly Alerts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-400" /> Cross-System Recommendations
            </CardTitle>
            <CardDescription>Correlated signals spanning HR, Projects, Finance & CRM</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(data.crossSystemRecommendations || []).map((rec: any) => (
              <div key={rec.id} className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{rec.title}</span>
                  <Badge variant={rec.severity === 'critical' ? 'danger' : 'default'}>
                    Impact {rec.impactScore}/100
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{rec.description}</p>
                <p className="mt-2 text-xs font-medium text-primary">→ {rec.suggestedAction}</p>
              </div>
            ))}
            {(data.recommendations || []).map((rec: any) => (
              <div key={rec.id} className="rounded-xl border p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{rec.title}</span>
                  <Badge variant="secondary">{rec.domain}</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{rec.description}</p>
                <p className="mt-1.5 text-xs font-medium text-primary">→ {rec.suggestedAction}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertOctagon className="h-4 w-4 text-rose-400" /> IsolationForest Anomaly Alerts
            </CardTitle>
            <CardDescription>Outlier spend & threshold breach detections</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(data.anomalyAlerts || []).length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                No critical anomalies detected within your scoped domain.
              </p>
            ) : (
              data.anomalyAlerts.map((a: any) => (
                <div key={a.id} className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-rose-400">{a.title}</span>
                    <Badge variant="danger">{a.severity.toUpperCase()}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{a.description}</p>
                  <p className="mt-2 text-xs font-medium">Action: {a.suggestedAction}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Project Delay Risk & Resource Utilization */}
      {((data.projectDelayRisks || []).length > 0 || (data.resourceUtilization || []).length > 0) && (
        <div className="grid gap-6 lg:grid-cols-2">
          {(data.projectDelayRisks || []).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-amber-400" /> Project Delay Risk Predictor
                </CardTitle>
                <CardDescription>RandomForest probability based on burn, blockers & workload</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.projectDelayRisks.map((p: any) => (
                  <div key={p.projectId} className="rounded-xl border p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">{p.projectName}</span>
                      <Badge variant={p.riskLevel === 'HIGH' || p.riskLevel === 'CRITICAL' ? 'danger' : 'success'}>
                        {Math.round(p.delayProbability * 100)}% Delay Risk ({p.riskLevel})
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Drivers: {p.keyDrivers.join(' • ')}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {(data.resourceUtilization || []).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Resource Overload & Underutilization</CardTitle>
                <CardDescription>Capacity balancing telemetry across active personnel</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {data.resourceUtilization.map((r: any) => (
                  <div key={r.employeeId} className="flex items-center justify-between rounded-xl border px-3.5 py-2.5">
                    <div>
                      <p className="text-sm font-medium">{r.fullName}</p>
                      <p className="text-xs text-muted-foreground">{r.department}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold">{r.workloadPct}%</span>
                      <Badge
                        variant={
                          r.classification === 'OVERLOADED'
                            ? 'danger'
                            : r.classification === 'UNDERUTILIZED'
                              ? 'warning'
                              : 'success'
                        }
                      >
                        {r.classification}
                      </Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Customer Churn & Budget Variance */}
      {((data.customerChurnRisks || []).length > 0 || (data.budgetVariances || []).length > 0) && (
        <div className="grid gap-6 lg:grid-cols-2">
          {(data.customerChurnRisks || []).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-rose-400" /> Customer Churn Risk (Logistic Regression)
                </CardTitle>
                <CardDescription>
                  Lead Conversion Rate: {data.leadConversionTrend?.conversionRatePct}% (
                  {data.leadConversionTrend?.trendDirection})
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.customerChurnRisks.map((c: any) => (
                  <div key={c.customerId} className="rounded-xl border p-3.5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold">{c.companyName}</p>
                        <p className="text-xs text-muted-foreground">
                          ACV: {formatCurrency(c.annualContractValue)}
                        </p>
                      </div>
                      <Badge variant={c.riskTier === 'HIGH' ? 'danger' : c.riskTier === 'MEDIUM' ? 'warning' : 'success'}>
                        {Math.round(c.churnProbability * 100)}% ({c.riskTier})
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">{c.drivers.join(' • ')}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {(data.budgetVariances || []).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Budget Variance Alerts</CardTitle>
                <CardDescription>Allocated vs actual spend across cost centers</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.budgetVariances.map((b: any) => (
                  <div key={b.budgetId} className="rounded-xl border p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">{b.category}</span>
                      <Badge variant={b.alertLevel === 'CRITICAL' ? 'danger' : b.alertLevel === 'WARNING' ? 'warning' : 'success'}>
                        {b.variancePct > 0 ? `+${b.variancePct}%` : `${b.variancePct}%`} ({b.alertLevel})
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Spent {formatCurrency(b.spentAmount)} of {formatCurrency(b.allocatedAmount)}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Financial Forecast & Interactive What-If Simulator */}
      <div className="grid gap-6 lg:grid-cols-5">
        {(data.financialForecast || []).length > 0 && (
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-400" /> 3-Month ML Financial Forecast
              </CardTitle>
              <CardDescription>Ridge Regression projection for revenue, expense & profit</CardDescription>
            </CardHeader>
            <CardContent className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.financialForecast}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="period" fontSize={12} />
                  <YAxis fontSize={12} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  <Line type="monotone" dataKey="projectedRevenue" stroke="#6366f1" strokeWidth={2.5} name="Projected Revenue" />
                  <Line type="monotone" dataKey="projectedExpense" stroke="#f43f5e" strokeWidth={2} name="Projected Expense" />
                  <Line type="monotone" dataKey="projectedProfit" stroke="#10b981" strokeWidth={2.5} name="Projected Profit" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        <Card className={(data.financialForecast || []).length > 0 ? 'lg:col-span-2' : 'lg:col-span-5'}>
          <CardHeader>
            <CardTitle>Executive What-If Scenario Simulator</CardTitle>
            <CardDescription>Model revenue, hiring & cost adjustments in real time</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              <div>
                <Label>Revenue Growth Delta (%)</Label>
                <Input
                  type="number"
                  value={simParams.revenueGrowthDeltaPct}
                  onChange={(e) =>
                    setSimParams((p) => ({ ...p, revenueGrowthDeltaPct: Number(e.target.value) }))
                  }
                />
              </div>
              <div>
                <Label>Net Headcount Change</Label>
                <Input
                  type="number"
                  value={simParams.headcountDelta}
                  onChange={(e) =>
                    setSimParams((p) => ({ ...p, headcountDelta: Number(e.target.value) }))
                  }
                />
              </div>
              <div>
                <Label>Expense Reduction (%)</Label>
                <Input
                  type="number"
                  value={simParams.expenseReductionPct}
                  onChange={(e) =>
                    setSimParams((p) => ({ ...p, expenseReductionPct: Number(e.target.value) }))
                  }
                />
              </div>
            </div>

            <Button className="w-full" onClick={() => simMutation.mutate()} disabled={simMutation.isPending}>
              <Play className="h-4 w-4" /> Run Decision Simulation
            </Button>

            {simMutation.data && (
              <div className="rounded-xl border bg-muted/40 p-3.5 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Simulated Revenue</span>
                  <span className="font-semibold">{formatCurrency(simMutation.data.simulated.revenue)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Simulated Expense</span>
                  <span className="font-semibold">{formatCurrency(simMutation.data.simulated.expense)}</span>
                </div>
                <div className="flex justify-between border-t pt-1.5">
                  <span className="font-semibold">Net Profit Delta</span>
                  <span
                    className={`font-bold ${
                      simMutation.data.deltaProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {simMutation.data.deltaProfit >= 0 ? '+' : ''}
                    {formatCurrency(simMutation.data.deltaProfit)} (Margin{' '}
                    {simMutation.data.simulated.projectedMarginPct}%)
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
