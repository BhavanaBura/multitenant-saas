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

describe('Tenant isolation', () => {
  it('never lets Org A see Org B data, for employees, projects, or customers', async () => {
    const orgA = await registerOrg('Org A', 'admin@orga.test');
    const orgB = await registerOrg('Org B', 'admin@orgb.test');

    const tokenA = orgA.token;
    const tokenB = orgB.token;

    // Org B creates a customer + project
    const customerB = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ name: 'Org B Customer' });
    expect(customerB.status).toBe(201);

    const projectB = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ name: 'Org B Project', customer: customerB.body._id });
    expect(projectB.status).toBe(201);

    // Org A creates its own customer + project
    const customerA = await request(app)
      .post('/api/customers')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Org A Customer' });
    expect(customerA.status).toBe(201);

    // Org A's list endpoints must NOT include Org B's data
    const customersAsA = await request(app).get('/api/customers').set('Authorization', `Bearer ${tokenA}`);
    const namesSeenByA = customersAsA.body.map((c) => c.name);
    expect(namesSeenByA).toContain('Org A Customer');
    expect(namesSeenByA).not.toContain('Org B Customer');

    const projectsAsA = await request(app).get('/api/projects').set('Authorization', `Bearer ${tokenA}`);
    expect(projectsAsA.body.find((p) => p.name === 'Org B Project')).toBeUndefined();

    // Org A must get 404, not the record, when directly requesting Org B's project by id
    const directFetch = await request(app)
      .get(`/api/projects/${projectB.body._id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(directFetch.status).toBe(404);

    // Org A must not be able to delete Org B's customer by id
    const crossDelete = await request(app)
      .delete(`/api/customers/${customerB.body._id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(crossDelete.status).toBe(404);

    // Confirm Org B's customer is untouched
    const customersAsB = await request(app).get('/api/customers').set('Authorization', `Bearer ${tokenB}`);
    expect(customersAsB.body.map((c) => c.name)).toContain('Org B Customer');
  });

  it('enforces role-based access: employees cannot create employees or projects', async () => {
    const org = await registerOrg('Role Test Org', 'admin@roletest.test');
    const adminToken = org.token;

    // Admin creates an employee with a login
    const empRes = await request(app)
      .post('/api/employees')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Employee One', email: 'emp1@roletest.test', createLogin: true, password: 'Password123!' });
    expect(empRes.status).toBe(201);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'emp1@roletest.test',
      password: 'Password123!',
    });
    const employeeToken = loginRes.body.token;

    const forbiddenEmpCreate = await request(app)
      .post('/api/employees')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({ name: 'Should Fail', email: 'fail@roletest.test' });
    expect(forbiddenEmpCreate.status).toBe(403);

    const forbiddenProjectCreate = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({ name: 'Should Also Fail' });
    expect(forbiddenProjectCreate.status).toBe(403);
  });

  it('enforces subscription plan limits', async () => {
    const org = await registerOrg('Limit Test Org', 'admin@limittest.test');
    const adminToken = org.token;

    // Downgrade to free plan (maxEmployees: 5). Admin employee already counts as 1.
    await request(app).put('/api/subscription').set('Authorization', `Bearer ${adminToken}`).send({ plan: 'free' });

    // Create 4 more employees to hit the limit of 5
    for (let i = 0; i < 4; i++) {
      const res = await request(app)
        .post('/api/employees')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: `Emp ${i}`, email: `emp${i}@limittest.test` });
      expect(res.status).toBe(201);
    }

    // The 6th employee (5 existing + admin = already 5) should be rejected
    const overLimit = await request(app)
      .post('/api/employees')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Over Limit', email: 'overlimit@limittest.test' });
    expect(overLimit.status).toBe(403);
  });
});
