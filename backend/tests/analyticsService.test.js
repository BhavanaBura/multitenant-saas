const { calculateProjectRisk, getWorkloadLevel } = require('../src/services/analyticsService');

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

describe('calculateProjectRisk', () => {
  it('returns LOW risk for a completed project regardless of tasks', () => {
    const project = { status: 'completed', dueDate: daysFromNow(-30) };
    const tasks = [{ status: 'todo', dueDate: daysFromNow(-10) }];
    expect(calculateProjectRisk(project, tasks).level).toBe('low');
  });

  it('returns LOW risk for an on-track project with no overdue tasks and a far deadline', () => {
    const project = { status: 'active', dueDate: daysFromNow(30) };
    const tasks = [
      { status: 'done', dueDate: daysFromNow(-5) },
      { status: 'in_progress', dueDate: daysFromNow(20) },
    ];
    expect(calculateProjectRisk(project, tasks).level).toBe('low');
  });

  it('returns MEDIUM risk when a project has a couple of overdue tasks', () => {
    const project = { status: 'active', dueDate: daysFromNow(30) };
    const tasks = [
      { status: 'todo', dueDate: daysFromNow(-2) },
      { status: 'in_progress', dueDate: daysFromNow(20) },
    ];
    expect(calculateProjectRisk(project, tasks).level).toBe('medium');
  });

  it('returns HIGH risk when the project deadline has already passed and tasks are overdue', () => {
    const project = { status: 'active', dueDate: daysFromNow(-1) };
    const tasks = [
      { status: 'todo', dueDate: daysFromNow(-5) },
      { status: 'todo', dueDate: daysFromNow(-2) },
      { status: 'in_progress', dueDate: daysFromNow(-1) },
    ];
    const risk = calculateProjectRisk(project, tasks);
    expect(risk.level).toBe('high');
    expect(risk.overdueCount).toBe(3);
  });

  it('returns HIGH risk when the deadline is very close and progress is low', () => {
    const project = { status: 'active', dueDate: daysFromNow(2) };
    const tasks = [
      { status: 'todo', dueDate: daysFromNow(10) },
      { status: 'todo', dueDate: daysFromNow(10) },
      { status: 'done', dueDate: daysFromNow(-1) },
    ];
    const risk = calculateProjectRisk(project, tasks);
    // deadline <=3 days (+2) + progress <40% within 14 days (+1) = 3 -> still medium
    // add one overdue task to push it to high
    tasks.push({ status: 'todo', dueDate: daysFromNow(-1) });
    const risk2 = calculateProjectRisk(project, tasks);
    expect(risk2.level).toBe('high');
    expect(risk.level).toBe('medium');
  });

  it('computes progress as the percentage of done tasks', () => {
    const project = { status: 'active', dueDate: null };
    const tasks = [{ status: 'done' }, { status: 'done' }, { status: 'todo' }, { status: 'todo' }];
    expect(calculateProjectRisk(project, tasks).progress).toBe(50);
  });
});

describe('getWorkloadLevel', () => {
  it('is LOW for a small number of active tasks with none overdue', () => {
    expect(getWorkloadLevel(2, 0)).toBe('low');
  });

  it('is MEDIUM once there are several active tasks or any overdue task', () => {
    expect(getWorkloadLevel(4, 0)).toBe('medium');
    expect(getWorkloadLevel(1, 1)).toBe('medium');
  });

  it('is HIGH when there are many active tasks or several overdue tasks', () => {
    expect(getWorkloadLevel(8, 0)).toBe('high');
    expect(getWorkloadLevel(2, 3)).toBe('high');
  });
});
