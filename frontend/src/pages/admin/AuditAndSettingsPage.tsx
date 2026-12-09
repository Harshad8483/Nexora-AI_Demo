import React, { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Save, Settings } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { DataTable } from '@/components/shared/DataTable';
import { ErrorState, LoadingState } from '@/components/shared/StateViews';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';

export function AuditLogsPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: async () => (await api.get('/admin/audit-logs')).data.data,
  });

  if (isLoading) return <LoadingState label="Loading security audit trail..." />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Security & Governance Audit Log</CardTitle>
        <CardDescription>Immutable log of authentications, invitations, role changes & domain actions</CardDescription>
      </CardHeader>
      <CardContent>
        <DataTable
          data={data || []}
          searchPlaceholder="Filter audit actions or actors..."
          columns={[
            { accessorKey: 'action', header: 'Action', cell: ({ row }) => <Badge>{row.original.action}</Badge> },
            { accessorKey: 'actorEmail', header: 'Actor' },
            { accessorKey: 'actorRole', header: 'Role' },
            { accessorKey: 'resource', header: 'Resource' },
            { accessorKey: 'details', header: 'Details' },
            { accessorKey: 'createdAt', header: 'Timestamp', cell: ({ row }) => formatDate(row.original.createdAt) },
          ]}
        />
      </CardContent>
    </Card>
  );
}

export function OrgSettingsPage() {
  const setOrganization = useAuthStore((s) => s.setOrganization);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-org'],
    queryFn: async () => (await api.get('/admin/organization')).data.data,
  });

  const [form, setForm] = useState({
    name: '',
    industrySector: '',
    currency: 'USD',
    fiscalYearStart: 'January',
    budgetAlertThresholdPct: 85,
    overloadThresholdPct: 90,
  });

  useEffect(() => {
    if (data) {
      setForm({
        name: data.name || '',
        industrySector: data.industrySector || '',
        currency: data.currency || 'USD',
        fiscalYearStart: data.fiscalYearStart || 'January',
        budgetAlertThresholdPct: data.settings?.budgetAlertThresholdPct ?? 85,
        overloadThresholdPct: data.settings?.overloadThresholdPct ?? 90,
      });
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      api.patch('/admin/organization', {
        name: form.name,
        industrySector: form.industrySector,
        currency: form.currency,
        fiscalYearStart: form.fiscalYearStart,
        settings: {
          aiInsightsEnabled: true,
          autoRiskAlerts: true,
          budgetAlertThresholdPct: Number(form.budgetAlertThresholdPct),
          overloadThresholdPct: Number(form.overloadThresholdPct),
        },
      }),
    onSuccess: (res) => {
      const updated = res.data.data;
      setOrganization({
        id: updated._id,
        name: updated.name,
        industrySector: updated.industrySector,
        currency: updated.currency,
      });
      toast.success('Organization settings saved');
    },
  });

  if (isLoading) return <LoadingState label="Loading organization settings..." />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-4 w-4 text-primary" /> Organization & AI Threshold Settings
        </CardTitle>
        <CardDescription>Configure tenant profile and automated intelligence alert rules</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Organization Name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <Label>Industry Sector</Label>
              <Input value={form.industrySector} onChange={(e) => setForm({ ...form, industrySector: e.target.value })} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Currency</Label>
              <Input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} />
            </div>
            <div>
              <Label>Fiscal Year Start</Label>
              <Input value={form.fiscalYearStart} onChange={(e) => setForm({ ...form, fiscalYearStart: e.target.value })} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Budget Variance Alert Threshold (%)</Label>
              <Input
                type="number"
                value={form.budgetAlertThresholdPct}
                onChange={(e) =>
                  setForm({ ...form, budgetAlertThresholdPct: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <Label>Resource Overload Threshold (%)</Label>
              <Input
                type="number"
                value={form.overloadThresholdPct}
                onChange={(e) =>
                  setForm({ ...form, overloadThresholdPct: Number(e.target.value) })
                }
              />
            </div>
          </div>
          <Button type="submit" disabled={saveMutation.isPending}>
            <Save className="h-4 w-4" /> Save Configuration
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
