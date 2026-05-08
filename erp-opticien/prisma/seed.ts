import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

function generateBarcode(prefix: string = 'CUST'): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
}

async function main() {
  console.log('🌱 Démarrage du seed...');

  const superAdminPassword = await hashPassword('SuperAdmin2024!');
  
  const superAdmin = await prisma.user.upsert({
    where: { email: 'superadmin@erp-opticien.com' },
    update: {},
    create: {
      email: 'superadmin@erp-opticien.com',
      password: superAdminPassword,
      firstName: 'Super',
      lastName: 'Admin',
      phone: '0600000000',
    },
  });

  console.log('✅ Super Admin créé:', superAdmin.email);

  const demoStore = await prisma.store.upsert({
    where: { code: 'DEMO001' },
    update: {},
    create: {
      name: 'Optique Démo Centre',
      code: 'DEMO001',
      address: '123 Avenue Mohammed V, Casablanca',
      phone: '0522222222',
      email: 'demo@opticien.ma',
      iceNumber: '001234567890123',
      rcNumber: '123456',
      cnssNumber: '987654321',
      tpNumber: 'TP123456',
      legalName: 'Optique Démo SARL',
      legalAddress: '123 Avenue Mohammed V, Casablanca',
      defaultVatRate: 20,
    },
  });

  console.log('✅ Magasin démo créé:', demoStore.name);

  await prisma.storeUser.upsert({
    where: {
      userId_storeId: {
        userId: superAdmin.id,
        storeId: demoStore.id,
      },
    },
    update: {},
    create: {
      userId: superAdmin.id,
      storeId: demoStore.id,
      role: 'SUPER_ADMIN',
    },
  });

  console.log('✅ Super Admin associé au magasin');
  
  // Création d'un client test
  const testCustomer = await prisma.customer.upsert({
    where: { barcode: generateBarcode('CUST') },
    update: {},
    create: {
      barcode: generateBarcode('CUST'),
      firstName: 'Ahmed',
      lastName: 'Benali',
      phone: '0612345678',
      email: 'ahmed@email.com',
      address: '45 Rue des Orangers, Casablanca',
      insuranceCompany: 'CNOPS',
      insuranceNumber: 'INS123456',
      insuranceRate: 70,
      storeId: demoStore.id,
    },
  });
  
  console.log('✅ Client test créé:', testCustomer.firstName, testCustomer.lastName);
  
  console.log('\n📝 Identifiants de connexion:');
  console.log('Email: superadmin@erp-opticien.com');
  console.log('Mot de passe: SuperAdmin2024!');
  console.log('ID du magasin:', demoStore.id);
}

main()
  .catch((e) => {
    console.error('❌ Erreur du seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });