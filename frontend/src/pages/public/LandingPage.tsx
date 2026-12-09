import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  Briefcase,
  CheckCircle2,
  DollarSign,
  Lock,
  Sparkles,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useThemeStore } from '@/store/themeStore';
import { Moon, Sun } from 'lucide-react';

const DOMAINS = [
  {
    title: 'HRMS & Workforce',
    desc: 'Employee directory, attendance, leave approvals, payroll ledger, recruitment & workload telemetry.',
    icon: Users,
    color: 'text-sky-400 bg-sky-500/10',
  },
  {
    title: 'Project Management',
    desc: 'Milestones, task boards, team allocation, timeline tracking & ML-driven project delay risk.',
    icon: Briefcase,
    color: 'text-violet-400 bg-violet-500/10',
  },
  {
    title: 'Finance & FP&A',
    desc: 'Revenue/expense ledgers, budget variance alerts, cash flow & Ridge-regression forecasting.',
    icon: DollarSign,
    color: 'text-emerald-400 bg-emerald-500/10',
  },
  {
    title: 'CRM & Revenue Ops',
    desc: 'Customer health, sales pipeline stages, client feedback sentiment & churn prediction.',
    icon: Activity,
    color: 'text-amber-400 bg-amber-500/10',
  },
];

export function LandingPage() {
  const { theme, toggleTheme } = useThemeStore();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">Nexora AI</span>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Link to="/login">
              <Button variant="outline">Login</Button>
            </Link>
            <Link to="/register">
              <Button>
                Register Organization <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden py-20 sm:py-28">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-500/15 via-transparent to-transparent" />
          <div className="relative mx-auto max-w-6xl px-4 text-center sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
            >
              <Badge className="mb-5 gap-1.5 px-3 py-1 text-xs">
                <Sparkles className="h-3.5 w-3.5" /> Cross-System Business & Decision Intelligence
              </Badge>
              <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight sm:text-6xl">
                Unify Operations.{' '}
                <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-cyan-400 bg-clip-text text-transparent">
                  Predict Decisions
                </span>{' '}
                Across Every Department.
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-base text-muted-foreground sm:text-lg">
                Nexora AI connects HRMS, Project Management, Finance, and CRM into a single
                role-governed SaaS command center—powered by a live Python Scikit-learn intelligence
                engine.
              </p>

              <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
                <Link to="/register">
                  <Button size="lg" className="shadow-lg shadow-indigo-500/25">
                    Register Your Organization <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button size="lg" variant="outline">
                    Sign In to Workspace
                  </Button>
                </Link>
              </div>
            </motion.div>

            {/* Domain Cards */}
            <div className="mt-16 grid gap-5 text-left sm:grid-cols-2 lg:grid-cols-4">
              {DOMAINS.map((d, i) => {
                const Icon = d.icon;
                return (
                  <motion.div
                    key={d.title}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 * i, duration: 0.3 }}
                    className="rounded-2xl border bg-card/80 p-5 shadow-sm backdrop-blur transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                  >
                    <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${d.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-semibold">{d.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{d.desc}</p>
                  </motion.div>
                );
              })}
            </div>

            {/* Governance & AI strip */}
            <div className="mt-12 grid gap-4 rounded-2xl border bg-card/60 p-6 text-left sm:grid-cols-3">
              <div className="flex items-start gap-3">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-indigo-400" />
                <div>
                  <p className="text-sm font-semibold">Strict Multi-Role RBAC</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Super Admin invites managers with locked roles via cryptographic one-time links.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <BrainCircuit className="mt-0.5 h-5 w-5 shrink-0 text-violet-400" />
                <div>
                  <p className="text-sm font-semibold">Cross-System ML Signals</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Links overloaded engineers to project delay risks and enterprise churn exposure.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <div>
                  <p className="text-sm font-semibold">Enterprise Audit & What-If Sim</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Full audit trail, Swagger API docs, and interactive financial scenario modeling.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
