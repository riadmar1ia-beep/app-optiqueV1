import { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma';
import { verifyToken } from '../middleware/auth';
import { generateBarcode } from '../utils/hash';

export async function customerRoutes(app: FastifyInstance) {
  // Get all customers
  app.get('/api/customers', { preHandler: verifyToken }, async (request, reply) => {
    const storeId = request.headers['x-store-id'] as string;
    const { search, page = 1, limit = 50 } = request.query as any;
    
    const where: any = { storeId };
    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } }
      ];
    }
    
    const customers = await prisma.customer.findMany({
      where,
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      orderBy: { createdAt: 'desc' }
    });
    
    return reply.send({ success: true, data: customers });
  });

  // Create customer
  app.post('/api/customers', { preHandler: verifyToken }, async (request, reply) => {
    const storeId = request.headers['x-store-id'] as string;
    const data = request.body as any;
    
    const customer = await prisma.customer.create({
      data: {
        barcode: generateBarcode('CUST'),
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        email: data.email,
        address: data.address,
        insuranceCompany: data.insuranceCompany,
        insuranceNumber: data.insuranceNumber,
        insuranceRate: data.insuranceRate,
        storeId
      }
    });
    
    return reply.status(201).send({ success: true, data: customer });
  });
}
