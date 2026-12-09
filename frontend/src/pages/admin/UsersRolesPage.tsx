import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Check,
  Copy,
  MailPlus,
  RefreshCw,
  ShieldBan,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { ROLE_LABELS, UserRole } from '@/types';
import { useAuthStore } from '@/store/authStore';
import { DataTable } from '@/components/shared/DataTable';
import { ErrorState, LoadingState } from '@/components/shared/StateViews';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';

const INVITABLE_ROLES: { value: UserRole; label: string }[] = [
  { value: 'HR_MANAGER', label: 'HR Manager' },
  { value: 'PROJECT_MANAGER', label: 'Project Manager' },
  { value: 'FINANCE_MANAGER', label: 'Finance Manager' },
  { value: 'CRM_MANAGER', label: 'CRM Manager' },
];

export function UsersRolesPage() {
  const currentUser = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('HR_MANAGER');
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => (await api.get('/admin/users')).data.data,
  });

  const invitesQuery = useQuery({
    queryKey: ['admin-invitations'],
    queryFn: async () => (await api.get('/admin/invitations')).data.data,
  });

  const createInvite = useMutation({
    mutationFn: async () =>
      (await api.post('/admin/invitations', { email: inviteEmail, role: inviteRole })).data,
    onSuccess: (res) => {
      setGeneratedLink(res.invitation.inviteUrl);
      toast.success(res.emailStatus?.message || 'Invitation generated');
      setInviteEmail('');
      queryClient.invalidateQueries({ queryKey: ['admin-invitations'] });
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Failed to invite user'),
  });

  const resendInvite = useMutation({
    mutationFn: async (id: string) => (await api.post(`/admin/invitations/${id}/resend`)).data,
    onSuccess: (res) => {
      toast.success('New one-time invitation link generated');
      if (res.inviteUrl) {
        navigator.clipboard?.writeText(res.inviteUrl);
        toast.info('Copied refreshed invite link to clipboard');
      }
      queryClient.invalidateQueries({ queryKey: ['admin-invitations'] });
    },
  });

  const updateRole = useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserRole }) =>
      api.patch(`/admin/users/${id}/role`, { role }),
    onSuccess: () => {
      toast.success('User role updated');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (e: any) => toast.error(e.response?.data?.message || 'Failed to update role'),
  });

  const toggleStatus = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'revoke' | 'activate' }) =>
      api.patch(`/admin/users/${id}/${action}`),
    onSuccess: () => {
      toast.success('User access updated');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });

  if (usersQuery.isLoading || invitesQuery.isLoading) {
    return <LoadingState label="Loading team members & invitations..." />;
  }
  if (usersQuery.isError || invitesQuery.isError) {
    return <ErrorState onRetry={() => usersQuery.refetch()} />;
  }

  const copyLink = (link: string) => {
    navigator.clipboard?.writeText(link);
    setCopied(true);
    toast.success('Invitation link copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">User, Role & Invitation Governance</h2>
          <p className="text-xs text-muted-foreground">
            Invite domain managers with locked one-time tokens, modify roles, or revoke access
          </p>
        </div>
        <Button
          onClick={() => {
            setGeneratedLink(null);
            setInviteOpen(true);
          }}
        >
          <UserPlus className="h-4 w-4" /> Invite Team Member
        </Button>
      </div>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle>Active & Revoked Team Members</CardTitle>
          <CardDescription>Manage role assignments and workspace access status</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable<any>
            data={usersQuery.data || []}
            searchPlaceholder="Search users by name or email..."
            columns={[
              {
                accessorKey: 'fullName',
                header: 'Member',
                cell: ({ row }) => (
                  <div>
                    <p className="font-medium">{row.original.fullName}</p>
                    <p className="text-xs text-muted-foreground">{row.original.email}</p>
                  </div>
                ),
              },
              {
                accessorKey: 'role',
                header: 'Assigned Role',
                cell: ({ row }) => {
                  const isSelf = row.original._id === currentUser?.id;
                  return isSelf ? (
                    <Badge>{ROLE_LABELS[row.original.role as UserRole]}</Badge>
                  ) : (
                    <Select
                      value={row.original.role}
                      onChange={(e) =>
                        updateRole.mutate({
                          id: row.original._id,
                          role: e.target.value as UserRole,
                        })
                      }
                      className="h-8 w-44 text-xs"
                    >
                      <option value="SUPER_ADMIN">Super Admin</option>
                      {INVITABLE_ROLES.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </Select>
                  );
                },
              },
              {
                accessorKey: 'status',
                header: 'Status',
                cell: ({ row }) => (
                  <Badge variant={row.original.status === 'ACTIVE' ? 'success' : 'danger'}>
                    {row.original.status}
                  </Badge>
                ),
              },
              {
                accessorKey: 'lastLoginAt',
                header: 'Last Login',
                cell: ({ row }) => formatDate(row.original.lastLoginAt),
              },
              {
                id: 'actions',
                header: 'Access Control',
                cell: ({ row }) => {
                  const isSelf = row.original._id === currentUser?.id;
                  if (isSelf) return <span className="text-xs text-muted-foreground">Current Session</span>;
                  return row.original.status === 'ACTIVE' ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleStatus.mutate({ id: row.original._id, action: 'revoke' })}
                    >
                      <ShieldBan className="h-3.5 w-3.5 text-rose-500" /> Revoke
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleStatus.mutate({ id: row.original._id, action: 'activate' })}
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Restore
                    </Button>
                  );
                },
              },
            ]}
          />
        </CardContent>
      </Card>

      {/* Invitations Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MailPlus className="h-4 w-4 text-primary" /> Invitation Links & Status
          </CardTitle>
          <CardDescription>One-time cryptographic links with locked role enforcement</CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable<any>
            data={invitesQuery.data || []}
            searchPlaceholder="Filter invitations..."
            columns={[
              { accessorKey: 'email', header: 'Invited Email' },
              {
                accessorKey: 'role',
                header: 'Locked Role',
                cell: ({ row }) => <Badge>{ROLE_LABELS[row.original.role as UserRole]}</Badge>,
              },
              {
                accessorKey: 'status',
                header: 'Status',
                cell: ({ row }) => (
                  <Badge
                    variant={
                      row.original.status === 'ACCEPTED'
                        ? 'success'
                        : row.original.status === 'PENDING'
                          ? 'warning'
                          : 'danger'
                    }
                  >
                    {row.original.status}
                  </Badge>
                ),
              },
              {
                accessorKey: 'expiresAt',
                header: 'Expires',
                cell: ({ row }) => formatDate(row.original.expiresAt),
              },
              {
                id: 'inviteActions',
                header: 'Actions',
                cell: ({ row }) => (
                  <div className="flex items-center gap-2">
                    {row.original.inviteUrl && row.original.status === 'PENDING' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyLink(row.original.inviteUrl)}
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy Link
                      </Button>
                    )}
                    {row.original.status !== 'ACCEPTED' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => resendInvite.mutate(row.original.id)}
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Resend
                      </Button>
                    )}
                  </div>
                ),
              },
            ]}
          />
        </CardContent>
      </Card>

      {/* Invite Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Department Manager"
        description="Generate a secure one-time onboarding link. The assigned role cannot be modified by the recipient."
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            createInvite.mutate();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="invite-email">Recipient Work Email</Label>
            <Input
              id="invite-email"
              type="email"
              required
              placeholder="manager@company.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="invite-role">Assign Role</Label>
            <Select
              id="invite-role"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as UserRole)}
            >
              {INVITABLE_ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </Select>
          </div>

          <Button type="submit" className="w-full" disabled={createInvite.isPending}>
            Generate One-Time Invitation
          </Button>
        </form>

        {generatedLink && (
          <div className="mt-4 space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5">
            <p className="text-xs font-semibold text-emerald-400">
              Invitation Ready — Share Link Below:
            </p>
            <div className="flex items-center gap-2">
              <Input readOnly value={generatedLink} className="text-xs font-mono" />
              <Button type="button" variant="outline" size="icon" onClick={() => copyLink(generatedLink)}>
                {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
