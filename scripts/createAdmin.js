require('dotenv').config();

const bcrypt = require('bcrypt');
const prisma = require('../lib/prisma');

async function main() {
  const [, , name, email, password] = process.argv;

  if (!name || !email || !password) {
    console.log('Usage: npm run create-admin -- "管理者名" admin@example.com password123');
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      name,
      passwordHash,
      role: 'admin',
    },
    create: {
      name,
      email,
      passwordHash,
      role: 'admin',
    },
  });

  console.log(`Admin user is ready: ${user.email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
