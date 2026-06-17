const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('admin1234', 12);

  const department = await prisma.department.upsert({
    where: { name: '管理部' },
    update: {},
    create: { name: '管理部' },
  });

  await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      name: '管理者',
      email: 'admin@example.com',
      passwordHash,
      role: 'admin',
      departmentId: department.id,
      bio: '初期管理者ユーザーです。',
      favoriteColor: '#0d6efd',
    },
  });

  console.log('Seed completed. admin@example.com / admin1234');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
