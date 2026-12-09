import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LandingPage } from '@/pages/public/LandingPage';
import { AppShell } from '@/components/layout/AppShell';
import { useAuthStore } from '@/store/authStore';

describe('Nexora AI Frontend Core & RBAC UI', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
  });

  it('renders LandingPage with Login and Register CTAs', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/Unify Operations\./i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Login/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Register Organization/i })).toBeInTheDocument();
  });

  it('dynamically scopes sidebar links for HR_MANAGER role', () => {
    useAuthStore.getState().setAuth(
      'fake-token',
      {
        id: 'u1',
        fullName: 'Priya Sharma',
        email: 'hr@nexora.ai',
        role: 'HR_MANAGER',
        organizationId: 'org1',
      },
      { id: 'org1', name: 'Nexora Corp', industrySector: 'SaaS', currency: 'USD' }
    );

    render(
      <MemoryRouter initialEntries={['/app/overview']}>
        <AppShell />
      </MemoryRouter>
    );

    expect(screen.getByText('HRMS & Workforce')).toBeInTheDocument();
    expect(screen.getByText('AI Decision Engine')).toBeInTheDocument();
    expect(screen.queryByText('Finance & FP&A')).not.toBeInTheDocument();
    expect(screen.queryByText('CRM & Pipeline')).not.toBeInTheDocument();
    expect(screen.queryByText('Users & Invitations')).not.toBeInTheDocument();
  });
});
