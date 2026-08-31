const request = require('supertest');
const app = require('../src/app');

describe('Auth', () => {
  it('registers a new organization + admin, then can log in', async () => {
    const registerRes = await request(app).post('/api/auth/register-organization').send({
      organizationName: 'Test Org',
      adminName: 'Test Admin',
      adminEmail: 'admin@testorg.test',
      password: 'Password123!',
    });

    expect(registerRes.status).toBe(201);
    expect(registerRes.body.token).toBeDefined();
    expect(registerRes.body.user.role).toBe('admin');

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'admin@testorg.test',
      password: 'Password123!',
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeDefined();
  });

  it('rejects login with wrong password', async () => {
    await request(app).post('/api/auth/register-organization').send({
      organizationName: 'Wrong Pw Org',
      adminName: 'Admin',
      adminEmail: 'admin@wrongpw.test',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'admin@wrongpw.test',
      password: 'wrong-password',
    });

    expect(res.status).toBe(401);
  });

  it('rejects unauthenticated access to protected routes', async () => {
    const res = await request(app).get('/api/employees');
    expect(res.status).toBe(401);
  });
});
