import bcrypt from 'bcryptjs';
import { Organization } from '../models/Organization';
import { User } from '../models/User';
import { Department } from '../models/Department';
import { Employee } from '../models/Employee';
import { Attendance } from '../models/Attendance';
import { LeaveRequest } from '../models/LeaveRequest';
import { Payroll } from '../models/Payroll';
import { Recruitment } from '../models/Recruitment';
import { Project } from '../models/Project';
import { Task } from '../models/Task';
import { FinanceRecord } from '../models/FinanceRecord';
import { Budget } from '../models/Budget';
import { Customer } from '../models/Customer';
import { Lead } from '../models/Lead';
import { ClientFeedback } from '../models/ClientFeedback';
import { Notification } from '../models/Notification';
import { AuditLog } from '../models/AuditLog';
import { UserRole } from '../types/roles';

export async function seedOrganizationDomainData(organizationId: string, adminEmail: string) {
  // Check if departments already exist for this org
  const existingDept = await Department.findOne({ organizationId });
  if (existingDept) return;

  const departments = await Department.insertMany([
    {
      organizationId,
      name: 'Engineering & AI',
      code: 'ENG',
      headName: 'Elena Vance',
      budgetAllocated: 480000,
      headcountTarget: 18,
    },
    {
      organizationId,
      name: 'Product & Delivery',
      code: 'PRD',
      headName: 'Marcus Chen',
      budgetAllocated: 240000,
      headcountTarget: 10,
    },
    {
      organizationId,
      name: 'Finance & Operations',
      code: 'FIN',
      headName: 'Sophia Patel',
      budgetAllocated: 180000,
      headcountTarget: 7,
    },
    {
      organizationId,
      name: 'Revenue & Customer Success',
      code: 'CRM',
      headName: 'Liam Brooks',
      budgetAllocated: 290000,
      headcountTarget: 12,
    },
  ]);

  const employees = await Employee.insertMany([
    {
      organizationId,
      employeeCode: 'NX-101',
      fullName: 'Elena Vance',
      email: 'elena.vance@nexora-demo.ai',
      departmentId: departments[0]._id,
      departmentName: 'Engineering & AI',
      designation: 'Principal Systems Architect',
      employmentType: 'FULL_TIME',
      status: 'ACTIVE',
      baseSalary: 165000,
      workloadPct: 96,
    },
    {
      organizationId,
      employeeCode: 'NX-102',
      fullName: 'Devon Carter',
      email: 'devon.carter@nexora-demo.ai',
      departmentId: departments[0]._id,
      departmentName: 'Engineering & AI',
      designation: 'Senior ML Engineer',
      employmentType: 'FULL_TIME',
      status: 'ACTIVE',
      baseSalary: 148000,
      workloadPct: 92,
    },
    {
      organizationId,
      employeeCode: 'NX-103',
      fullName: 'Aria Kim',
      email: 'aria.kim@nexora-demo.ai',
      departmentId: departments[0]._id,
      departmentName: 'Engineering & AI',
      designation: 'Full-Stack Engineer',
      employmentType: 'FULL_TIME',
      status: 'ACTIVE',
      baseSalary: 122000,
      workloadPct: 48,
    },
    {
      organizationId,
      employeeCode: 'NX-104',
      fullName: 'Noah Sterling',
      email: 'noah.sterling@nexora-demo.ai',
      departmentId: departments[1]._id,
      departmentName: 'Product & Delivery',
      designation: 'Technical Delivery Lead',
      employmentType: 'FULL_TIME',
      status: 'ACTIVE',
      baseSalary: 132000,
      workloadPct: 82,
    },
    {
      organizationId,
      employeeCode: 'NX-105',
      fullName: 'Maya Lin',
      email: 'maya.lin@nexora-demo.ai',
      departmentId: departments[1]._id,
      departmentName: 'Product & Delivery',
      designation: 'UX Product Designer',
      employmentType: 'FULL_TIME',
      status: 'ON_LEAVE',
      baseSalary: 112000,
      workloadPct: 50,
    },
    {
      organizationId,
      employeeCode: 'NX-106',
      fullName: 'Sophia Patel',
      email: 'sophia.patel@nexora-demo.ai',
      departmentId: departments[2]._id,
      departmentName: 'Finance & Operations',
      designation: 'FP&A Controller',
      employmentType: 'FULL_TIME',
      status: 'ACTIVE',
      baseSalary: 128000,
      workloadPct: 76,
    },
    {
      organizationId,
      employeeCode: 'NX-107',
      fullName: 'Liam Brooks',
      email: 'liam.brooks@nexora-demo.ai',
      departmentId: departments[3]._id,
      departmentName: 'Revenue & Customer Success',
      designation: 'Enterprise Account Director',
      employmentType: 'FULL_TIME',
      status: 'ACTIVE',
      baseSalary: 138000,
      workloadPct: 84,
    },
  ]);

  const today = new Date().toISOString().slice(0, 10);
  await Attendance.insertMany([
    { organizationId, employeeId: employees[0]._id, employeeName: employees[0].fullName, date: today, status: 'PRESENT', hoursWorked: 9.5 },
    { organizationId, employeeId: employees[1]._id, employeeName: employees[1].fullName, date: today, status: 'REMOTE', hoursWorked: 9.0 },
    { organizationId, employeeId: employees[2]._id, employeeName: employees[2].fullName, date: today, status: 'PRESENT', hoursWorked: 7.5 },
    { organizationId, employeeId: employees[3]._id, employeeName: employees[3].fullName, date: today, status: 'LATE', hoursWorked: 8.0 },
    { organizationId, employeeId: employees[4]._id, employeeName: employees[4].fullName, date: today, status: 'ABSENT', hoursWorked: 0 },
  ]);

  await LeaveRequest.insertMany([
    {
      organizationId,
      employeeId: employees[4]._id,
      employeeName: employees[4].fullName,
      leaveType: 'ANNUAL',
      startDate: new Date(Date.now() - 2 * 86400000),
      endDate: new Date(Date.now() + 3 * 86400000),
      reason: 'Scheduled family travel',
      status: 'APPROVED',
    },
    {
      organizationId,
      employeeId: employees[2]._id,
      employeeName: employees[2].fullName,
      leaveType: 'SICK',
      startDate: new Date(Date.now() + 5 * 86400000),
      endDate: new Date(Date.now() + 6 * 86400000),
      reason: 'Medical checkup',
      status: 'PENDING',
    },
  ]);

  const currentMonth = new Date().toISOString().slice(0, 7);
  await Payroll.insertMany(
    employees.map((e, idx) => {
      const monthlyBase = Math.round(e.baseSalary / 12);
      const bonus = idx % 2 === 0 ? 1200 : 500;
      const deductions = Math.round(monthlyBase * 0.18);
      return {
        organizationId,
        employeeId: e._id,
        employeeName: e.fullName,
        month: currentMonth,
        baseSalary: monthlyBase,
        bonus,
        deductions,
        netPay: monthlyBase + bonus - deductions,
        status: idx < 5 ? 'PROCESSED' : 'PENDING',
      };
    })
  );

  await Recruitment.insertMany([
    {
      organizationId,
      jobTitle: 'Senior Cloud Reliability Engineer',
      departmentName: 'Engineering & AI',
      openings: 2,
      applicantsCount: 34,
      stage: 'INTERVIEWING',
      targetHireDate: new Date(Date.now() + 25 * 86400000),
    },
    {
      organizationId,
      jobTitle: 'Enterprise Solutions Consultant',
      departmentName: 'Revenue & Customer Success',
      openings: 1,
      applicantsCount: 19,
      stage: 'OFFER',
      targetHireDate: new Date(Date.now() + 12 * 86400000),
    },
  ]);

  const projects = await Project.insertMany([
    {
      organizationId,
      name: 'Titan Cloud Migration',
      code: 'PRJ-TCM',
      clientName: 'Globex Financial',
      managerName: 'Noah Sterling',
      status: 'AT_RISK',
      priority: 'CRITICAL',
      progressPct: 44,
      budget: 180000,
      spent: 162000,
      startDate: new Date(Date.now() - 45 * 86400000),
      dueDate: new Date(Date.now() + 9 * 86400000),
      assignedEmployeeIds: [employees[0]._id, employees[1]._id],
    },
    {
      organizationId,
      name: 'Apex Analytics Data Lake',
      code: 'PRJ-AAD',
      clientName: 'Vanguard Retail',
      managerName: 'Noah Sterling',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      progressPct: 72,
      budget: 140000,
      spent: 91000,
      startDate: new Date(Date.now() - 35 * 86400000),
      dueDate: new Date(Date.now() + 28 * 86400000),
      assignedEmployeeIds: [employees[2]._id, employees[3]._id],
    },
    {
      organizationId,
      name: 'Zero-Trust IAM Rollout',
      code: 'PRJ-ZTI',
      clientName: 'Helios Biotech',
      managerName: 'Elena Vance',
      status: 'COMPLETED',
      priority: 'MEDIUM',
      progressPct: 100,
      budget: 95000,
      spent: 88500,
      startDate: new Date(Date.now() - 90 * 86400000),
      dueDate: new Date(Date.now() - 10 * 86400000),
      assignedEmployeeIds: [employees[0]._id, employees[2]._id],
    },
  ]);

  await Task.insertMany([
    {
      organizationId,
      projectId: projects[0]._id,
      projectName: projects[0].name,
      title: 'Resolve Kubernetes multi-region ingress bottleneck',
      assigneeId: employees[0]._id,
      assigneeName: employees[0].fullName,
      status: 'BLOCKED',
      priority: 'CRITICAL',
      estimatedHours: 24,
      loggedHours: 21,
      dueDate: new Date(Date.now() + 3 * 86400000),
    },
    {
      organizationId,
      projectId: projects[0]._id,
      projectName: projects[0].name,
      title: 'Legacy schema dual-write validation',
      assigneeId: employees[1]._id,
      assigneeName: employees[1].fullName,
      status: 'BLOCKED',
      priority: 'HIGH',
      estimatedHours: 16,
      loggedHours: 14,
      dueDate: new Date(Date.now() + 5 * 86400000),
    },
    {
      organizationId,
      projectId: projects[1]._id,
      projectName: projects[1].name,
      title: 'Build executive cohort warehouse views',
      assigneeId: employees[2]._id,
      assigneeName: employees[2].fullName,
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      estimatedHours: 20,
      loggedHours: 12,
      dueDate: new Date(Date.now() + 14 * 86400000),
    },
    {
      organizationId,
      projectId: projects[1]._id,
      projectName: projects[1].name,
      title: 'Automated BI pipeline QA suite',
      assigneeId: employees[3]._id,
      assigneeName: employees[3].fullName,
      status: 'DONE',
      priority: 'MEDIUM',
      estimatedHours: 12,
      loggedHours: 11,
      dueDate: new Date(Date.now() - 2 * 86400000),
    },
  ]);

  const now = new Date();
  const monthsAgo = (m: number, day: number) => {
    const d = new Date(now.getFullYear(), now.getMonth() - m, day);
    return d;
  };

  await FinanceRecord.insertMany([
    { organizationId, type: 'REVENUE', category: 'Enterprise Subscriptions', description: 'Q3 SaaS renewals', amount: 185000, date: monthsAgo(4, 10), status: 'CLEARED' },
    { organizationId, type: 'EXPENSE', category: 'Cloud Infrastructure', description: 'AWS & GPU clusters', amount: 42000, date: monthsAgo(4, 15), status: 'CLEARED' },
    { organizationId, type: 'EXPENSE', category: 'Payroll', description: 'Monthly staff payroll', amount: 79000, date: monthsAgo(4, 28), status: 'CLEARED' },

    { organizationId, type: 'REVENUE', category: 'Enterprise Subscriptions', description: 'Mid-quarter expansion', amount: 210000, date: monthsAgo(3, 12), status: 'CLEARED' },
    { organizationId, type: 'EXPENSE', category: 'Cloud Infrastructure', description: 'AWS & observability', amount: 44500, date: monthsAgo(3, 18), status: 'CLEARED' },
    { organizationId, type: 'EXPENSE', category: 'Payroll', description: 'Monthly staff payroll', amount: 81000, date: monthsAgo(3, 28), status: 'CLEARED' },

    { organizationId, type: 'REVENUE', category: 'Implementation Services', description: 'Globex & Vanguard milestone', amount: 235000, date: monthsAgo(2, 8), status: 'CLEARED' },
    { organizationId, type: 'EXPENSE', category: 'Marketing & Events', description: 'Annual Summit sponsorship', amount: 48000, date: monthsAgo(2, 19), status: 'CLEARED' },
    { organizationId, type: 'EXPENSE', category: 'Payroll', description: 'Monthly staff payroll', amount: 82500, date: monthsAgo(2, 28), status: 'CLEARED' },

    { organizationId, type: 'REVENUE', category: 'Enterprise Subscriptions', description: 'Recurring ARR billing', amount: 262000, date: monthsAgo(1, 5), status: 'CLEARED' },
    { organizationId, type: 'EXPENSE', category: 'Cloud Infrastructure', description: 'Unplanned egress spike', amount: 138000, date: monthsAgo(1, 14), status: 'CLEARED' },
    { organizationId, type: 'EXPENSE', category: 'Payroll', description: 'Monthly staff payroll', amount: 84000, date: monthsAgo(1, 28), status: 'CLEARED' },

    { organizationId, type: 'REVENUE', category: 'Enterprise Subscriptions', description: 'Current month ARR', amount: 288000, date: monthsAgo(0, 4), status: 'CLEARED' },
    { organizationId, type: 'EXPENSE', category: 'Operations & Legal', description: 'SOC2 Type II audit fees', amount: 36000, date: monthsAgo(0, 11), status: 'PENDING' },
  ]);

  await Budget.insertMany([
    { organizationId, departmentOrCategory: 'Cloud Infrastructure', period: 'Q4 2026', allocatedAmount: 190000, spentAmount: 224500 },
    { organizationId, departmentOrCategory: 'Engineering Payroll', period: 'Q4 2026', allocatedAmount: 360000, spentAmount: 326500 },
    { organizationId, departmentOrCategory: 'Marketing & Growth', period: 'Q4 2026', allocatedAmount: 110000, spentAmount: 78000 },
    { organizationId, departmentOrCategory: 'Security & Compliance', period: 'Q4 2026', allocatedAmount: 75000, spentAmount: 36000 },
  ]);

  const customers = await Customer.insertMany([
    {
      organizationId,
      companyName: 'Globex Financial',
      contactName: 'Arthur Pendelton',
      email: 'a.pendelton@globexfin.com',
      industry: 'FinTech',
      tier: 'ENTERPRISE',
      annualContractValue: 260000,
      healthScore: 46,
      churnRisk: 'HIGH',
      satisfactionScore: 2.9,
    },
    {
      organizationId,
      companyName: 'Vanguard Retail',
      contactName: 'Claire Dubois',
      email: 'cdubois@vanguardretail.com',
      industry: 'E-Commerce',
      tier: 'ENTERPRISE',
      annualContractValue: 185000,
      healthScore: 88,
      churnRisk: 'LOW',
      satisfactionScore: 4.7,
    },
    {
      organizationId,
      companyName: 'Helios Biotech',
      contactName: 'Dr. Kenji Sato',
      email: 'ksato@heliosbio.org',
      industry: 'Healthcare',
      tier: 'GROWTH',
      annualContractValue: 115000,
      healthScore: 81,
      churnRisk: 'LOW',
      satisfactionScore: 4.4,
    },
    {
      organizationId,
      companyName: 'Northstar Logistics',
      contactName: 'Hannah Alvarez',
      email: 'halvarez@northstarlog.io',
      industry: 'Supply Chain',
      tier: 'GROWTH',
      annualContractValue: 96000,
      healthScore: 63,
      churnRisk: 'MEDIUM',
      satisfactionScore: 3.6,
    },
  ]);

  await Lead.insertMany([
    { organizationId, name: 'Victor Holloway', company: 'Meridian Energy', email: 'v.holloway@meridian.io', source: 'INBOUND', stage: 'NEGOTIATION', estimatedValue: 175000, probabilityPct: 75, assignedTo: 'Liam Brooks' },
    { organizationId, name: 'Nadia Okafor', company: 'Kinetix Robotics', email: 'n.okafor@kinetix.ai', source: 'REFERRAL', stage: 'PROPOSAL', estimatedValue: 120000, probabilityPct: 55, assignedTo: 'Liam Brooks' },
    { organizationId, name: 'Samir Haddad', company: 'Aurelia Capital', email: 'shaddad@aureliacap.com', source: 'OUTBOUND', stage: 'QUALIFIED', estimatedValue: 210000, probabilityPct: 35, assignedTo: 'Liam Brooks' },
    { organizationId, name: 'Rachel Greenwald', company: 'Pulse Health', email: 'rachel@pulsehealth.co', source: 'PARTNER', stage: 'WON', estimatedValue: 145000, probabilityPct: 100, assignedTo: 'Liam Brooks' },
    { organizationId, name: 'Tomoko Takahashi', company: 'Kuroda Mfg', email: 't.takahashi@kuroda.jp', source: 'INBOUND', stage: 'NEW', estimatedValue: 88000, probabilityPct: 20, assignedTo: 'Liam Brooks' },
  ]);

  await ClientFeedback.insertMany([
    {
      organizationId,
      customerId: customers[0]._id,
      companyName: 'Globex Financial',
      projectName: 'Titan Cloud Migration',
      rating: 2,
      sentiment: 'NEGATIVE',
      comment: 'Ingress cutover delays are impacting our Q4 compliance readiness window.',
    },
    {
      organizationId,
      customerId: customers[1]._id,
      companyName: 'Vanguard Retail',
      projectName: 'Apex Analytics Data Lake',
      rating: 5,
      sentiment: 'POSITIVE',
      comment: 'Cohort reporting speed improved 4x after the latest warehouse sprint.',
    },
  ]);

  await Notification.insertMany([
    {
      organizationId,
      targetRoles: [UserRole.SUPER_ADMIN, UserRole.PROJECT_MANAGER, UserRole.CRM_MANAGER],
      title: 'Critical Cross-System Risk Detected',
      message: 'Titan Cloud Migration delay risk (78%+) overlaps with Globex Financial ($260K ACV) renewal.',
      severity: 'critical',
      domain: 'PROJECTS',
    },
    {
      organizationId,
      targetRoles: [UserRole.SUPER_ADMIN, UserRole.FINANCE_MANAGER],
      title: 'Cloud Infrastructure Budget Exceeded',
      message: 'Spend reached $224.5K against $190K Q4 allocation (+18.2% variance).',
      severity: 'warning',
      domain: 'FINANCE',
    },
    {
      organizationId,
      targetRoles: [UserRole.SUPER_ADMIN, UserRole.HR_MANAGER],
      title: 'Engineering Capacity Alert',
      message: '2 senior engineers exceed 90% workload while 1 engineer is at 48% capacity.',
      severity: 'warning',
      domain: 'HRMS',
    },
  ]);

  await AuditLog.create({
    organizationId,
    actorEmail: adminEmail,
    actorRole: UserRole.SUPER_ADMIN,
    action: 'SEED_WORKSPACE',
    resource: 'Organization',
    resourceId: organizationId,
    details: 'Initialized Nexora AI enterprise dataset across HRMS, Projects, Finance, and CRM.',
  });
}

export async function runStandaloneSeed() {
  const existingOrg = await Organization.findOne({ name: 'Nexora Global Enterprise' });
  if (existingOrg) {
    console.log('Seed data already exists for Nexora Global Enterprise.');
    return;
  }

  const org = await Organization.create({
    name: 'Nexora Global Enterprise',
    industrySector: 'Enterprise SaaS & AI',
    currency: 'USD',
    fiscalYearStart: 'January',
  });

  const passwordHash = await bcrypt.hash('Nexora@2026!', 10);

  const users = await User.insertMany([
    {
      organizationId: org._id,
      fullName: 'Alexander Mercer',
      email: 'admin@nexora.ai',
      passwordHash,
      role: UserRole.SUPER_ADMIN,
      status: 'ACTIVE',
    },
    {
      organizationId: org._id,
      fullName: 'Priya Sharma',
      email: 'hr@nexora.ai',
      passwordHash,
      role: UserRole.HR_MANAGER,
      status: 'ACTIVE',
    },
    {
      organizationId: org._id,
      fullName: 'Noah Sterling',
      email: 'pm@nexora.ai',
      passwordHash,
      role: UserRole.PROJECT_MANAGER,
      status: 'ACTIVE',
    },
    {
      organizationId: org._id,
      fullName: 'Sophia Patel',
      email: 'finance@nexora.ai',
      passwordHash,
      role: UserRole.FINANCE_MANAGER,
      status: 'ACTIVE',
    },
    {
      organizationId: org._id,
      fullName: 'Liam Brooks',
      email: 'crm@nexora.ai',
      passwordHash,
      role: UserRole.CRM_MANAGER,
      status: 'ACTIVE',
    },
  ]);

  org.createdBy = users[0]._id;
  await org.save();

  await seedOrganizationDomainData(org._id.toString(), users[0].email);
  console.log('Seeded Nexora Global Enterprise with 5 role accounts (password: Nexora@2026!).');
}
