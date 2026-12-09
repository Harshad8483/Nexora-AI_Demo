import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { BrainCircuit, CheckCircle2, Loader2, Lock, ShieldAlert } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { ROLE_LABELS, UserRole } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

const acceptSchema = z
  .object({
    fullName: z.string().min(2, 'Full name is required'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type AcceptForm = z.infer<typeof acceptSchema>;

export function AcceptInvitePage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inviteInfo, setInviteInfo] = useState<{
    email: string;
    role: UserRole;
    organizationName: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AcceptForm>({ resolver: zodResolver(acceptSchema) });

  useEffect(() => {
    async function validate() {
      if (!token) {
        setErrorMsg('No invitation token provided.');
        setLoading(false);
        return;
      }
      try {
        const res = await api.get(`/auth/invitations/validate/${token}`);
        setInviteInfo(res.data.invitation);
      } catch (err: any) {
        setErrorMsg(err.response?.data?.message || 'Invitation link is invalid or expired.');
      } finally {
        setLoading(false);
      }
    }
    validate();
  }, [token]);

  const onSubmit = async (values: AcceptForm) => {
    try {
      const res = await api.post('/auth/invitations/accept', {
        token,
        ...values,
      });
      setAuth(res.data.token, res.data.user, res.data.organization);
      toast.success('Account activated! Redirecting to your dashboard.');
      navigate('/app/overview');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to accept invitation');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-5">
        <Link to="/" className="flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold tracking-tight">Nexora AI</span>
        </Link>

        <Card>
          <CardHeader>
            <CardTitle>Complete Team Onboarding</CardTitle>
            <CardDescription>
              Verify your assigned role and set your account credentials
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex flex-col items-center gap-2 py-8">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <p className="text-xs text-muted-foreground">Validating one-time invitation token...</p>
              </div>
            ) : errorMsg ? (
              <div className="flex flex-col items-center gap-3 py-6 text-center">
                <ShieldAlert className="h-8 w-8 text-rose-500" />
                <p className="text-sm font-medium text-rose-500">{errorMsg}</p>
                <Link to="/login">
                  <Button variant="outline" size="sm">
                    Return to Login
                  </Button>
                </Link>
              </div>
            ) : (
              inviteInfo && (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div className="space-y-2 rounded-xl border bg-muted/40 p-3.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Organization</span>
                      <span className="font-semibold">{inviteInfo.organizationName}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Invited Email</span>
                      <span className="font-medium">{inviteInfo.email}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <Lock className="h-3 w-3" /> Assigned Role (Locked)
                      </span>
                      <Badge>{ROLE_LABELS[inviteInfo.role]}</Badge>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="fullName">Your Full Name</Label>
                    <Input id="fullName" placeholder="Jordan Lee" {...register('fullName')} />
                    {errors.fullName && (
                      <p className="text-xs text-rose-500">{errors.fullName.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="password">Create Password</Label>
                    <Input id="password" type="password" placeholder="Min 8 characters" {...register('password')} />
                    {errors.password && (
                      <p className="text-xs text-rose-500">{errors.password.message}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="confirmPassword">Confirm Password</Label>
                    <Input id="confirmPassword" type="password" placeholder="Re-enter password" {...register('confirmPassword')} />
                    {errors.confirmPassword && (
                      <p className="text-xs text-rose-500">{errors.confirmPassword.message}</p>
                    )}
                  </div>

                  <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    Activate Account & Enter Workspace
                  </Button>
                </form>
              )
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
