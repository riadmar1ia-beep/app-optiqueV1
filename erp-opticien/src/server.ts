import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';
import { authRoutes } from './routes/auth.routes';
import { storeRoutes } from './routes/store.routes';
import { customerRoutes } from './routes/customer.routes';
import { productRoutes } from './routes/product.routes';
import { saleRoutes } from './routes/sale.routes';
import { paymentRoutes } from './routes/payment.routes';
import { supplierRoutes } from './routes/supplier.routes';
import { purchaseOrderRoutes } from './routes/purchase-order.routes';

const prisma = new PrismaClient();
const app = Fastify({ logger: true });

// CORS
app.register(fastifyCors, { origin: true });

// Routes
app.register(authRoutes);
app.register(storeRoutes);
app.register(customerRoutes);
app.register(productRoutes);
app.register(saleRoutes);
app.register(paymentRoutes);
app.register(supplierRoutes);
app.register(purchaseOrderRoutes);

// Health check
app.get('/health', async () => {
  await prisma.$queryRaw`SELECT 1`;
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// Root
app.get('/', async () => ({
  name: 'ERP Opticien API',
  version: '1.0.0',
  status: 'running',
  endpoints: {
    health: '/health',
    auth: '/api/auth',
    stores: '/api/stores',
    customers: '/api/customers',
    products: '/api/products',
    sales: '/api/sales',
    payments: '/api/payments',
    suppliers: '/api/suppliers',
    purchaseOrders: '/api/purchase-orders'
  }
}));

// Start server
const start = async () => {
  try {
    await prisma.$connect();
    console.log('✅ Database connected');
    
    const port = Number(process.env.PORT) || 3000;
    await app.listen({ port, host: '0.0.0.0' });
    console.log(`🚀 Server running on http://localhost:${port}`);
    console.log(`📊 API endpoints available`);
  } catch (err) {
    console.error('❌ Error starting server:', err);
    process.exit(1);
  }
};

start();
