import { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma';
import { verifyToken } from '../middleware/auth';
import { generateBarcode } from '../utils/hash';

export async function productRoutes(app: FastifyInstance) {
  // Get all products
  app.get('/api/products', { preHandler: verifyToken }, async (request, reply) => {
    const storeId = request.headers['x-store-id'] as string;
    const { category, search, page = 1, limit = 50 } = request.query as any;
    
    const where: any = { storeId, isActive: true };
    if (category) where.category = category;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { brand: { contains: search, mode: 'insensitive' } }
      ];
    }
    
    const products = await prisma.product.findMany({
      where,
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      orderBy: { createdAt: 'desc' }
    });
    
    return reply.send({ success: true, data: products });
  });

  // Create product
  app.post('/api/products', { preHandler: verifyToken }, async (request, reply) => {
    const storeId = request.headers['x-store-id'] as string;
    const data = request.body as any;
    
    const priceTTC = data.priceHT * (1 + data.vatRate / 100);
    
    const product = await prisma.product.create({
      data: {
        barcode: generateBarcode('PRD'),
        name: data.name,
        category: data.category,
        brand: data.brand,
        priceHT: data.priceHT,
        vatRate: data.vatRate,
        priceTTC,
        quantity: data.quantity || 0,
        storeId
      }
    });
    
    return reply.status(201).send({ success: true, data: product });
  });
}
