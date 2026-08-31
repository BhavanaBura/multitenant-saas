/**
 * Seed script: creates two fully independent demo organizations (tenants)
 * with admins, employees, projects, tasks and customers — so tenant
 * isolation can be demonstrated by logging into either one.
 *
 * Run with:  npm run seed
 * Destroy with: npm run seed:destroy
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');

const Organization = require('../models/Organization');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Customer = require('../models/Customer');
const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');

const destroy = process.argv.includes('--destroy');

const wipe = async () => {
  await Promise.all([
    Organization.deleteMany({}),
    User.deleteMany({}),
    Employee.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
    Customer.deleteMany({}),
    AuditLog.deleteMany({}),
    Notification.deleteMany({}),
  ]);
};

const buildTenant = async ({ orgName, slug, plan, adminName, adminEmail, employees, customers, projects }) => {
  const organization = await Organization.create({ name: orgName, slug, plan });
  organization.applyPlanLimits();
  await organization.save();

  const adminUser = await User.create({
    organization: organization._id,
    name: adminName,
    email: adminEmail,
    password: 'Password123!',
    role: 'admin',
  });

  const adminEmployee = await Employee.create({
    organization: organization._id,
    user: adminUser._id,
    name: adminName,
    email: adminEmail,
    role: 'admin',
    title: 'Administrator',
    department: 'Management',
  });

  const employeeDocs = [adminEmployee];
  for (const emp of employees) {
    const user = await User.create({
      organization: organization._id,
      name: emp.name,
      email: emp.email,
      password: 'Password123!',
      role: 'employee',
    });
    const employee = await Employee.create({
      organization: organization._id,
      user: user._id,
      name: emp.name,
      email: emp.email,
      role: 'employee',
      title: emp.title,
      department: emp.department,
    });
    employeeDocs.push(employee);
  }

  const customerDocs = [];
  for (const c of customers) {
    const customer = await Customer.create({ organization: organization._id, createdBy: adminUser._id, ...c });
    customerDocs.push(customer);
  }

  for (const p of projects) {
    const customer = customerDocs.find((c) => c.name === p.customerName);
    const members = employeeDocs.filter((e) => p.memberEmails.includes(e.email)).map((e) => e._id);

    const project = await Project.create({
      organization: organization._id,
      name: p.name,
      description: p.description,
      status: p.status,
      startDate: p.startDate,
      dueDate: p.dueDate,
      budget: p.budget,
      customer: customer?._id,
      members,
      createdBy: adminUser._id,
    });

    for (const t of p.tasks) {
      const assignee = employeeDocs.find((e) => e.email === t.assigneeEmail);
      await Task.create({
        organization: organization._id,
        project: project._id,
        title: t.title,
        description: t.description || '',
        status: t.status,
        priority: t.priority,
        dueDate: t.dueDate,
        assignedTo: assignee?._id,
        createdBy: adminUser._id,
      });

      if (assignee?.user) {
        await Notification.create({
          organization: organization._id,
          user: assignee.user,
          title: 'New task assigned to you',
          message: `You were assigned "${t.title}" on project "${project.name}"`,
          type: 'info',
        });
      }
    }
  }

  await AuditLog.create({
    organization: organization._id,
    actor: adminUser._id,
    actorName: adminUser.name,
    action: 'SEED_ORGANIZATION',
    entityType: 'Organization',
    entityId: organization._id,
    details: { note: 'Organization created by seed script' },
  });

  return { organization, adminUser };
};

const run = async () => {
  await connectDB(process.env.MONGO_URI);

  await wipe();
  console.log('Existing data wiped.');

  if (destroy) {
    console.log('Destroy flag set — database cleared, no seed data inserted.');
    await mongoose.connection.close();
    process.exit(0);
  }

  // ---- Tenant 1: Acme Corp ----
  await buildTenant({
    orgName: 'Acme Corp',
    slug: 'acme-corp',
    plan: 'pro',
    adminName: 'Alice Admin',
    adminEmail: 'admin@acme.test',
    employees: [
      { name: 'Ethan Rivera', email: 'ethan@acme.test', title: 'Software Engineer', department: 'Engineering' },
      { name: 'Priya Nair', email: 'priya@acme.test', title: 'Product Designer', department: 'Design' },
    ],
    customers: [
      { name: 'Northwind Traders', company: 'Northwind Traders Ltd', email: 'contact@northwind.test', status: 'active' },
      { name: 'Contoso Retail', company: 'Contoso Retail Inc', email: 'hello@contoso.test', status: 'lead' },
    ],
    projects: [
      {
        name: 'Website Redesign',
        description: 'Full redesign of the Northwind e-commerce storefront',
        status: 'active',
        startDate: new Date('2026-06-01'),
        dueDate: new Date('2026-10-01'),
        budget: 45000,
        customerName: 'Northwind Traders',
        memberEmails: ['ethan@acme.test', 'priya@acme.test'],
        tasks: [
          { title: 'Set up design system', status: 'done', priority: 'high', assigneeEmail: 'priya@acme.test' },
          { title: 'Build product listing page', status: 'in_progress', priority: 'high', assigneeEmail: 'ethan@acme.test' },
          { title: 'Integrate payment gateway', status: 'todo', priority: 'urgent', assigneeEmail: 'ethan@acme.test' },
        ],
      },
      {
        name: 'Mobile App MVP',
        description: 'Initial MVP build for Contoso mobile ordering app',
        status: 'planned',
        startDate: new Date('2026-09-01'),
        dueDate: new Date('2027-01-15'),
        budget: 60000,
        customerName: 'Contoso Retail',
        memberEmails: ['ethan@acme.test'],
        tasks: [{ title: 'Draft technical spec', status: 'todo', priority: 'medium', assigneeEmail: 'ethan@acme.test' }],
      },
    ],
  });

  // ---- Tenant 2: Globex Inc ----
  await buildTenant({
    orgName: 'Globex Inc',
    slug: 'globex-inc',
    plan: 'free',
    adminName: 'Grace Global',
    adminEmail: 'admin@globex.test',
    employees: [{ name: 'Marcus Webb', email: 'marcus@globex.test', title: 'Consultant', department: 'Operations' }],
    customers: [{ name: 'Initech Holdings', company: 'Initech Holdings LLC', email: 'ops@initech.test', status: 'active' }],
    projects: [
      {
        name: 'Process Audit',
        description: 'Operational efficiency audit for Initech warehouse operations',
        status: 'active',
        startDate: new Date('2026-07-15'),
        dueDate: new Date('2026-09-15'),
        budget: 15000,
        customerName: 'Initech Holdings',
        memberEmails: ['marcus@globex.test'],
        tasks: [
          { title: 'Interview warehouse staff', status: 'done', priority: 'medium', assigneeEmail: 'marcus@globex.test' },
          { title: 'Compile findings report', status: 'in_progress', priority: 'high', assigneeEmail: 'marcus@globex.test' },
        ],
      },
    ],
  });

  console.log('\nSeed complete! Demo accounts (password for all: Password123!):\n');
  console.log('Tenant 1 — Acme Corp (slug: acme-corp, plan: pro)');
  console.log('  Admin:    admin@acme.test');
  console.log('  Employee: ethan@acme.test');
  console.log('  Employee: priya@acme.test\n');
  console.log('Tenant 2 — Globex Inc (slug: globex-inc, plan: free)');
  console.log('  Admin:    admin@globex.test');
  console.log('  Employee: marcus@globex.test\n');
  console.log('Log in with email + password + organizationSlug (or just email+password if unique).');

  await mongoose.connection.close();
  process.exit(0);
};

run().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
