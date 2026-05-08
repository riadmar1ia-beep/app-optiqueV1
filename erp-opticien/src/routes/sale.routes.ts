import { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma';
import { verifyToken } from '../middleware/auth';
import { generateInvoiceNumber } from '../utils/hash';

export async function saleRoutes(app: FastifyInstance) {
  
  // Créer une nouvelle vente (brouillon)
  app.post('/api/sales', { preHandler: verifyToken }, async (request, reply) => {
    const storeId = request.headers['x-store-id'] as string;
    const userId = (request as any).user?.id;
    const { customerId, items, discount = 0, discountType = 'PERCENTAGE' } = request.body as any;
    
    let subtotalHT = 0;
    const saleItems = [];
    
    // Calculer les totaux
    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId, storeId }
      });
      
      if (!product) {
        return reply.status(404).send({ success: false, message: `Product ${item.productId} not found` });
      }
      
      if (product.quantity < item.quantity) {
        return reply.status(400).send({ success: false, message: `Insufficient stock for ${product.name}` });
      }
      
      const totalHT = product.priceHT * item.quantity;
      const totalTTC = product.priceTTC * item.quantity;
      
      subtotalHT += totalHT;
      
      saleItems.push({
        productId: product.id,
        quantity: item.quantity,
        unitPriceHT: product.priceHT,
        vatRate: product.vatRate,
        unitPriceTTC: product.priceTTC,
        totalHT,
        totalTTC
      });
    }
    
    // Appliquer la remise
    let discountAmount = 0;
    if (discount > 0) {
      if (discountType === 'PERCENTAGE') {
        discountAmount = subtotalHT * (discount / 100);
      } else {
        discountAmount = discount;
      }
    }
    
    const totalHT = subtotalHT - discountAmount;
    
    // Calculer TVA par taux
    const vatByRate: Record<number, number> = {};
    for (const item of saleItems) {
      const vatAmount = item.totalHT * (item.vatRate / 100);
      vatByRate[item.vatRate] = (vatByRate[item.vatRate] || 0) + vatAmount;
    }
    const totalVAT = Object.values(vatByRate).reduce((a, b) => a + b, 0);
    const totalTTC = totalHT + totalVAT;
    
    // Gérer remboursement mutuelle
    let insuranceAmount = 0;
    let customerPayment = totalTTC;
    
    if (customerId) {
      const customer = await prisma.customer.findUnique({
        where: { id: customerId, storeId }
      });
      
      if (customer?.insuranceRate && customer.insuranceRate > 0) {
        insuranceAmount = totalTTC * (customer.insuranceRate / 100);
        customerPayment = totalTTC - insuranceAmount;
      }
    }
    
    // Créer la vente
    const invoiceNumber = generateInvoiceNumber(storeId.substring(0, 6));
    
    const sale = await prisma.sale.create({
      data: {
        invoiceNumber,
        customerId,
        storeId,
        userId,
        subtotalHT,
        discount,
        discountType,
        totalHT,
        totalVAT,
        totalTTC,
        insuranceAmount,
        customerPayment,
        remainingAmount: customerPayment,
        status: 'DRAFT',
        saleItems: {
          create: saleItems
        }
      },
      include: {
        saleItems: {
          include: { product: true }
        },
        customer: true
      }
    });
    
    return reply.status(201).send({ success: true, data: sale });
  });
  
  // Valider une vente (finaliser)
  app.post('/api/sales/:id/validate', { preHandler: verifyToken }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const storeId = request.headers['x-store-id'] as string;
    
    const sale = await prisma.sale.findUnique({
      where: { id, storeId },
      include: { saleItems: true }
    });
    
    if (!sale) {
      return reply.status(404).send({ success: false, message: 'Sale not found' });
    }
    
    if (sale.status !== 'DRAFT') {
      return reply.status(400).send({ success: false, message: 'Sale already validated' });
    }
    
    // Mettre à jour les stocks
    for (const item of sale.saleItems) {
      await prisma.product.update({
        where: { id: item.productId },
        data: { quantity: { decrement: item.quantity } }
      });
    }
    
    // Valider la vente
    const validatedSale = await prisma.sale.update({
      where: { id },
      data: { status: 'COMPLETED' },
      include: {
        saleItems: { include: { product: true } },
        customer: true
      }
    });
    
    return reply.send({ success: true, data: validatedSale });
  });
  
  // Annuler une vente
  app.post('/api/sales/:id/cancel', { preHandler: verifyToken }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const storeId = request.headers['x-store-id'] as string;
    
    const sale = await prisma.sale.update({
      where: { id, storeId },
      data: { status: 'CANCELLED' }
    });
    
    return reply.send({ success: true, data: sale });
  });
  
  // Récupérer les ventes
  app.get('/api/sales', { preHandler: verifyToken }, async (request, reply) => {
    const storeId = request.headers['x-store-id'] as string;
    const { startDate, endDate, status, page = 1, limit = 50 } = request.query as any;
    
    const where: any = { storeId };
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }
    if (status) where.status = status;
    
    const sales = await prisma.sale.findMany({
      where,
      include: {
        customer: true,
        saleItems: { include: { product: true } },
        payments: true,
        user: { select: { firstName: true, lastName: true } }
      },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      orderBy: { date: 'desc' }
    });
    
    const total = await prisma.sale.count({ where });
    
    return reply.send({
      success: true,
      data: sales,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  });
  
  // Récupérer une vente par ID
  app.get('/api/sales/:id', { preHandler: verifyToken }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const storeId = request.headers['x-store-id'] as string;
    
    const sale = await prisma.sale.findUnique({
      where: { id, storeId },
      include: {
        customer: true,
        saleItems: { include: { product: true } },
        payments: true,
        user: { select: { firstName: true, lastName: true } }
      }
    });
    
    if (!sale) {
      return reply.status(404).send({ success: false, message: 'Sale not found' });
    }
    
    return reply.send({ success: true, data: sale });
  });
  
  // Statistiques ventes (dashboard)
  app.get('/api/sales/stats/dashboard', { preHandler: verifyToken }, async (request, reply) => {
    const storeId = request.headers['x-store-id'] as string;
    const { period = 'day' } = request.query as any;
    
    const now = new Date();
    let startDate = new Date();
    
    switch (period) {
      case 'day':
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case 'year':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
    }
    
    // Ventes de la période
    const salesPeriod = await prisma.sale.aggregate({
      where: {
        storeId,
        status: 'COMPLETED',
        date: { gte: startDate }
      },
      _sum: { totalTTC: true, totalVAT: true }
    });
    
    // Ventes par vendeur
    const salesByVendor = await prisma.sale.groupBy({
      by: ['userId'],
      where: {
        storeId,
        status: 'COMPLETED',
        date: { gte: startDate }
      },
      _sum: { totalTTC: true },
      _count: true
    });
    
    // Top produits
    const topProducts = await prisma.saleItem.groupBy({
      by: ['productId'],
      where: {
        sale: {
          storeId,
          status: 'COMPLETED',
          date: { gte: startDate }
        }
      },
      _sum: { quantity: true, totalTTC: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 10
    });
    
    // Ajouter les détails des produits
    const productIds = topProducts.map(p => p.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, brand: true }
    });
    
    const topProductsWithDetails = topProducts.map(p => ({
      ...p,
      product: products.find(prod => prod.id === p.productId)
    }));
    
    // Alertes stock faible
    const allProducts = await prisma.product.findMany({
      where: { storeId, isActive: true }
    });
    const lowStockProducts = allProducts
      .filter(p => p.quantity <= p.minStockAlert)
      .slice(0, 10);
    
    // Paiements en attente
    const pendingPayments = await prisma.payment.findMany({
      where: {
        sale: { storeId },
        status: 'PENDING'
      },
      include: {
        sale: {
          include: { customer: true }
        }
      },
      take: 10
    });
    
    return reply.send({
      success: true,
      data: {
        period,
        revenue: salesPeriod._sum.totalTTC || 0,
        vat: salesPeriod._sum.totalVAT || 0,
        salesByVendor,
        topProducts: topProductsWithDetails,
        lowStockProducts,
        pendingPayments
      }
    });
  });
}
