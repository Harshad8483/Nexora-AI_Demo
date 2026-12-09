import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { BrainCircuit, Loader2, LogIn } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';

const loginSchema = z.object({
  email: z.string().email('Enter a valid company email'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

const DEMO_ACCOUNTS = [
  { label: 'Super Admin', email: 'admin@nexora.ai' },
  { label: 'HR Manager', email: 'hr@nexora.ai' },
  { label: 'Project Manager', email: 'pm@nexora.ai' },
  { label: 'Finance Manager', email: 'finance@nexora.ai' },
  { label: 'CRM Manager', email: 'crm@nexora.ai' },
];

export function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginForm) => {
    try {
      const res = await api.post('/auth/login', values);
      setAuth(res.data.token, res.data.user, res.data.organization);
      toast.success(`Welcome back, ${res.data.user.fullName}`);
      navigate('/app/overview');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Login failed');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-5">
        <Link to="/" className="flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold tracking-tight">Nexora AI</span>
        </Link>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Sign in to your workspace</CardTitle>
            <CardDescription>
              Access your role-governed Cross-System Intelligence dashboard
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Company Email</Label>
                <Input id="email" type="email" placeholder="name@company.com" {...register('email')} />
                {errors.email && <p className="text-xs text-rose-500">{errors.email.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" placeholder="••••••••" {...register('password')} />
                {errors.password && <p className="text-xs text-rose-500">{errors.password.message}</p>}
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                Sign In
              </Button>
            </form>

            <div className="mt-5 rounded-xl border bg-muted/40 p-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Quick-Fill Seeded Demo Roles (Password: Nexora@2026!)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setValue('email', acc.email);
                      setValue('password', 'Nexora@2026!');
                    }}
                    className="rounded-md border bg-card px-2 py-1 text-[11px] font-medium hover:border-primary hover:text-primary"
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-5 text-center text-xs text-muted-foreground">
              Setting up a new enterprise?{' '}
              <Link to="/register" className="font-medium text-primary hover:underline">
                Register Organization
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
