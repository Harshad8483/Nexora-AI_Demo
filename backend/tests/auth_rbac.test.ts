import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

describe('Nexora AI Auth, Invitation & RBAC Integration Tests', () => {
  const orgPayload = {
    industrySector: 'Enterprise Software',
    companyName: 'Orion Systems',
    adminFullName: 'Clara Vance',
    companyEmail: 'clara@orion.ai',
    password: 'Password@2026',
    confirmPassword: 'Password@2026',
    setupCode: 'NEXORA-ADMIN-2026',
  };

  it('rejects organization registration with invalid setup code', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register-org')
      .send({ ...orgPayload, setupCode: 'WRONG-CODE' });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('registers organization, creates Super Admin, invites HR Manager, locks role, and enforces RBAC', async () => {
    // 1. Register Org as Super Admin
    const regRes = await request(app).post('/api/v1/auth/register-org').send(orgPayload);
    expect(regRes.status).toBe(201);
    expect(regRes.body.user.role).toBe('SUPER_ADMIN');
    const adminToken = regRes.body.token;

    // 2. Super Admin invites HR Manager
    const inviteRes = await request(app)
      .post('/api/v1/admin/invitations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ email: 'hr.lead@orion.ai', role: 'HR_MANAGER' });

    expect(inviteRes.status).toBe(201);
    const inviteUrl: string = inviteRes.body.invitation.inviteUrl;
    const tokenParam = inviteUrl.split('token=')[1];
    expect(tokenParam).toBeTruthy();

    // 3. Validate token
    const valRes = await request(app).get(`/api/v1/auth/invitations/validate/${tokenParam}`);
    expect(valRes.status).toBe(200);
    expect(valRes.body.invitation.role).toBe('HR_MANAGER');
    expect(valRes.body.invitation.email).toBe('hr.lead@orion.ai');

    // 4. Invited user accepts invite (even if attempting to pass SUPER_ADMIN role in body, server enforces HR_MANAGER)
    const acceptRes = await request(app).post('/api/v1/auth/invitations/accept').send({
      token: tokenParam,
      fullName: 'Jordan Lee',
      password: 'HrPassword@2026',
      confirmPassword: 'HrPassword@2026',
      role: 'SUPER_ADMIN',
    });

    expect(acceptRes.status).toBe(201);
    expect(acceptRes.body.user.role).toBe('HR_MANAGER');
    const hrToken = acceptRes.body.token;

    // 5. HR Manager can access HRMS & Overview & AI Insights
    const hrmsRes = await request(app)
      .get('/api/v1/hrms/overview')
      .set('Authorization', `Bearer ${hrToken}`);
    expect(hrmsRes.status).toBe(200);

    const aiRes = await request(app)
      .get('/api/v1/ai/insights')
      .set('Authorization', `Bearer ${hrToken}`);
    expect(aiRes.status).toBe(200);
    expect(aiRes.body.data.scopedDomain).toBe('HRMS');

    // 6. HR Manager is BLOCKED (403) from Finance, Projects, CRM, and Admin
    const financeRes = await request(app)
      .get('/api/v1/finance/overview')
      .set('Authorization', `Bearer ${hrToken}`);
    expect(financeRes.status).toBe(403);

    const projectsRes = await request(app)
      .get('/api/v1/projects/overview')
      .set('Authorization', `Bearer ${hrToken}`);
    expect(projectsRes.status).toBe(403);

    const crmRes = await request(app)
      .get('/api/v1/crm/overview')
      .set('Authorization', `Bearer ${hrToken}`);
    expect(crmRes.status).toBe(403);

    const adminRes = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${hrToken}`);
    expect(adminRes.status).toBe(403);

    // 7. Super Admin revokes HR Manager -> HR Manager gets 401
    const hrUserId = acceptRes.body.user.id;
    const revokeRes = await request(app)
      .patch(`/api/v1/admin/users/${hrUserId}/revoke`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(revokeRes.status).toBe(200);

    const blockedAfterRevoke = await request(app)
      .get('/api/v1/hrms/overview')
      .set('Authorization', `Bearer ${hrToken}`);
    expect(blockedAfterRevoke.status).toBe(401);
  });
});
