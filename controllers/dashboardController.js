const prisma = require('../lib/prisma');

async function index(req, res) {
  const statuses = ['active', 'inactive', 'invited', 'suspended'];
  const [
    totalUsers,
    adminUsers,
    departments,
    activeUsers,
    inactiveUsers,
    invitedUsers,
    suspendedUsers,
    recentUsers,
    recentLogs,
    departmentCards,
    statusMembers,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: 'admin' } }),
    prisma.department.count(),
    prisma.user.count({ where: { status: 'active' } }),
    prisma.user.count({ where: { status: 'inactive' } }),
    prisma.user.count({ where: { status: 'invited' } }),
    prisma.user.count({ where: { status: 'suspended' } }),
    prisma.user.findMany({
      include: { department: true },
      orderBy: { createdAt: 'desc' },
      take: 6,
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
    prisma.department.findMany({
      include: { _count: { select: { users: true } } },
      orderBy: { name: 'asc' },
    }),
    Promise.all(statuses.map((status) => prisma.user.findMany({
      where: { status },
      include: { department: true },
      orderBy: { name: 'asc' },
    }))),
  ]);

  const statusCards = [
    { key: 'active', label: 'Active', count: activeUsers, users: statusMembers[0], tone: 'accent-green' },
    { key: 'inactive', label: 'Inactive', count: inactiveUsers, users: statusMembers[1], tone: 'accent-soft' },
    { key: 'invited', label: 'Invited', count: invitedUsers, users: statusMembers[2], tone: 'accent-yellow' },
    { key: 'suspended', label: 'Suspended', count: suspendedUsers, users: statusMembers[3], tone: 'accent-dark' },
  ];

  res.render('dashboard/index', {
    title: 'ダッシュボード',
    stats: {
      totalUsers,
      adminUsers,
      departments,
      activeUsers,
      inactiveUsers,
      invitedUsers,
      suspendedUsers,
    },
    statusCards,
    recentUsers,
    recentLogs,
    departmentCards,
  });
}

module.exports = {
  index,
};
