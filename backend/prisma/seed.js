const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  const adminPassword = await bcrypt.hash('Admin@123', 12);
  const userPassword = await bcrypt.hash('User@123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      name: 'Admin User',
      email: 'admin@example.com',
      password: adminPassword,
      role: 'ADMIN',
    },
  });

  const user = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      name: 'Test User',
      email: 'user@example.com',
      password: userPassword,
      role: 'USER',
    },
  });

  await prisma.task.createMany({
    data: [
      { title: 'Setup project repo', status: 'DONE', priority: 'HIGH', userId: user.id },
      { title: 'Implement auth endpoints', status: 'IN_PROGRESS', priority: 'HIGH', userId: user.id },
      { title: 'Write API tests', status: 'TODO', priority: 'MEDIUM', userId: user.id },
    ],
  });

  console.log('✅ Seeded admin:', admin.email);
  console.log('✅ Seeded user:', user.email);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
