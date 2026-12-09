import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { BrainCircuit, Building2, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';

const registerSchema = z
  .object({
    industrySector: z.string().min(2, 'Select or enter an industry sector'),
    companyName: z.string().min(2, 'Company name must be at least 2 characters'),
    adminFullName: z.string().min(2, 'Full name is required'),
    companyEmail: z.string().email('Enter a valid company email'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8, 'Confirm password is required'),
    setupCode: z.string().min(4, 'Setup code is required'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterForm = z.infer<typeof registerSchema>;

const INDUSTRIES = [
  'Enterprise SaaS & AI',
  'FinTech & Banking',
  'Healthcare & Biotech',
  'E-Commerce & Retail',
  'Manufacturing & Logistics',
  'Consulting & Professional Services',
];

export function RegisterOrgPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      industrySector: 'Enterprise SaaS & AI',
    },
  });

  const onSubmit = async (values: RegisterForm) => {
    try {
      const res = await api.post('/auth/register-org', values);
      setAuth(res.data.token, res.data.user, res.data.organization);
      toast.success(`Organization "${res.data.organization.name}" initialized!`);
      navigate('/app/overview');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4 py-10">
      <div className="w-full max-w-lg space-y-5">
        <Link to="/" className="flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold tracking-tight">Nexora AI</span>
        </Link>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Register Enterprise Organization</CardTitle>
            <CardDescription>
              Create your Super Admin account and provision your unified Nexora AI tenant
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="industrySector">Industry Sector</Label>
                  <Select id="industrySector" {...register('industrySector')}>
                    {INDUSTRIES.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </Select>
                  {errors.industrySector && (
                    <p className="text-xs text-rose-500">{errors.industrySector.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="companyName">Company Name</Label>
                  <Input id="companyName" placeholder="Acme Global Inc." {...register('companyName')} />
                  {errors.companyName && (
                    <p className="text-xs text-rose-500">{errors.companyName.message}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="adminFullName">Admin Full Name</Label>
                  <Input id="adminFullName" placeholder="Clara Vance" {...register('adminFullName')} />
                  {errors.adminFullName && (
                    <p className="text-xs text-rose-500">{errors.adminFullName.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="companyEmail">Company Email</Label>
                  <Input id="companyEmail" type="email" placeholder="clara@acme.com" {...register('companyEmail')} />
                  {errors.companyEmail && (
                    <p className="text-xs text-rose-500">{errors.companyEmail.message}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <Input id="password" type="password" placeholder="Min 8 characters" {...register('password')} />
                  {errors.password && (
                    <p className="text-xs text-rose-500">{errors.password.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword">Confirm Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Re-enter password"
                    {...register('confirmPassword')}
                  />
                  {errors.confirmPassword && (
                    <p className="text-xs text-rose-500">{errors.confirmPassword.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="setupCode">Setup Code / Admin Invitation Code</Label>
                <Input
                  id="setupCode"
                  placeholder="Enter admin setup code (default: NEXORA-ADMIN-2026)"
                  {...register('setupCode')}
                />
                <p className="text-[11px] text-muted-foreground">
                  Demo setup code: <code className="rounded bg-muted px-1">NEXORA-ADMIN-2026</code>
                </p>
                {errors.setupCode && (
                  <p className="text-xs text-rose-500">{errors.setupCode.message}</p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Building2 className="h-4 w-4" />
                )}
                Register Organization & Launch Workspace
              </Button>
            </form>

            <p className="mt-5 text-center text-xs text-muted-foreground">
              Already have an account?{' '}
              <Link to="/login" className="font-medium text-primary hover:underline">
                Sign In
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
