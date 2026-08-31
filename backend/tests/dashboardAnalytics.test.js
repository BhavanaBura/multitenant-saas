const request = require('supertest');
const app = require('../src/app');

const registerOrg = async (name, email) => {
  const res = await request(app).post('/api/auth/register-organization').send({
    organizationName: name,
    adminName: 'Admin',
    adminEmail: email,
    password: 'Password123!',
  });
  return res.body;
};

const daysFromNowISO = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

describe('Dashboard analytics: risk detection, workload, AI insights', () => {
  it('returns project risk + employee workload to an admin, scoped to their own tenant only', async () => {
    const orgA = await registerOrg('Analytics Org A', 'admin@analyticsA.test');
    const orgB = await registerOrg('Analytics Org B', 'admin@analyticsB.test');
    const tokenA = orgA.token;
    const tokenB = orgB.token;

    // Org B: one overloaded employee + one high-risk project, should never
    // be visible to Org A.
    const empB = await request(app)
      .post('/api/employees')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ name: 'Overloaded Bob', email: 'bob@analyticsB.test' });

    const projectB = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ name: 'Org B Risky Project', status: 'active', dueDate: daysFromNowISO(-1) });

    for (let i = 0; i < 4; i++) {
      await request(app)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${tokenB}`)
        .send({
          title: `Overdue task ${i}`,
          project: projectB.body._id,
          assignedTo: empB.body._id,
          status: 'todo',
          dueDate: daysFromNowISO(-2),
        });
    }

    // Org A: healthy, on-track project, no overdue tasks.
    const projectA = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Org A Healthy Project', status: 'active', dueDate: daysFromNowISO(30) });

    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'On track task', project: projectA.body._id, status: 'in_progress', dueDate: daysFromNowISO(20) });

    // Org B admin sees its own risky project + overloaded employee.
    const dashboardB = await request(app).get('/api/dashboard').set('Authorization', `Bearer ${tokenB}`);
    expect(dashboardB.status).toBe(200);
    expect(dashboardB.body.projectRisks).toBeDefined();
    const riskyProject = dashboardB.body.projectRisks.find((p) => p.name === 'Org B Risky Project');
    expect(riskyProject.riskLevel).toBe('high');
    const overloaded = dashboardB.body.employeeWorkload.find((e) => e.name === 'Overloaded Bob');
    expect(overloaded.workloadLevel).toBe('high');
    expect(dashboardB.body.overloadedEmployees.map((e) => e.name)).toContain('Overloaded Bob');

    // Org A admin must NOT see any trace of Org B's data.
    const dashboardA = await request(app).get('/api/dashboard').set('Authorization', `Bearer ${tokenA}`);
    expect(dashboardA.status).toBe(200);
    expect(dashboardA.body.projectRisks.find((p) => p.name === 'Org B Risky Project')).toBeUndefined();
    expect(dashboardA.body.employeeWorkload.find((e) => e.name === 'Overloaded Bob')).toBeUndefined();
    const healthyProject = dashboardA.body.projectRisks.find((p) => p.name === 'Org A Healthy Project');
    expect(healthyProject.riskLevel).toBe('low');
  });

  it('does not expose risk/workload analytics fields to non-admin employees', async () => {
    const org = await registerOrg('Non Admin Dash Org', 'admin@nonadmindash.test');
    const adminToken = org.token;

    const empRes = await request(app)
      .post('/api/employees')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Regular Employee', email: 'emp@nonadmindash.test', createLogin: true, password: 'Password123!' });
    expect(empRes.status).toBe(201);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'emp@nonadmindash.test',
      password: 'Password123!',
    });
    const employeeToken = loginRes.body.token;

    const dashboard = await request(app).get('/api/dashboard').set('Authorization', `Bearer ${employeeToken}`);
    expect(dashboard.status).toBe(200);
    expect(dashboard.body.counts).toBeDefined();
    expect(dashboard.body.taskStats).toBeDefined();
    // Admin-only analytics must be absent for non-admin users.
    expect(dashboard.body.projectRisks).toBeUndefined();
    expect(dashboard.body.employeeWorkload).toBeUndefined();
    expect(dashboard.body.riskSummary).toBeUndefined();
  });

  it('includes a risk level on the project list and project detail endpoints', async () => {
    const org = await registerOrg('Project Risk Org', 'admin@projectrisk.test');
    const token = org.token;

    const project = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Detail Risk Project', status: 'active', dueDate: daysFromNowISO(1) });

    const listRes = await request(app).get('/api/projects').set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    const listed = listRes.body.find((p) => p._id === project.body._id);
    expect(['low', 'medium', 'high']).toContain(listed.riskLevel);

    const detailRes = await request(app).get(`/api/projects/${project.body._id}`).set('Authorization', `Bearer ${token}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.risk).toBeDefined();
    expect(['low', 'medium', 'high']).toContain(detailRes.body.risk.level);
  });

  describe('AI Insights', () => {
    it('lets an admin generate insights scoped to their own tenant', async () => {
      const org = await registerOrg('AI Insights Org', 'admin@aiinsights.test');
      const token = org.token;

      const res = await request(app).get('/api/dashboard/ai-insights').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(typeof res.body.summary).toBe('string');
      expect(res.body.summary.length).toBeGreaterThan(0);
      expect(Array.isArray(res.body.recommendations)).toBe(true);
      expect(res.body.recommendations.length).toBeGreaterThan(0);
      expect(res.body.recommendations.length).toBeLessThanOrEqual(3);
    });

    it('blocks non-admin employees from generating AI insights', async () => {
      const org = await registerOrg('AI Insights Role Org', 'admin@airole.test');
      const adminToken = org.token;

      await request(app)
        .post('/api/employees')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Employee', email: 'emp@airole.test', createLogin: true, password: 'Password123!' });

      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'emp@airole.test',
        password: 'Password123!',
      });

      const res = await request(app)
        .get('/api/dashboard/ai-insights')
        .set('Authorization', `Bearer ${loginRes.body.token}`);
      expect(res.status).toBe(403);
    });

    it("never leaks another tenant's data into the AI insights summary", async () => {
      const orgA = await registerOrg('AI Isolation Org A', 'admin@aiisoA.test');
      const orgB = await registerOrg('AI Isolation Org B', 'admin@aiisoB.test');

      await request(app)
        .post('/api/employees')
        .set('Authorization', `Bearer ${orgB.token}`)
        .send({ name: 'Secret Org B Person', email: 'secret@aiisoB.test' });

      const insightsA = await request(app).get('/api/dashboard/ai-insights').set('Authorization', `Bearer ${orgA.token}`);
      expect(insightsA.status).toBe(200);
      expect(insightsA.body.summary).not.toContain('Secret Org B Person');
      expect(JSON.stringify(insightsA.body)).not.toContain('Secret Org B Person');
    });
  });
});
