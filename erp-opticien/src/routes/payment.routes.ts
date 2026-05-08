import { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma';
import { verifyToken } from '../middleware/auth';

export async function paymentRoutes(app: FastifyInstance) {
  
  // Enregistrer un paiement
  app.post('/api/payments', { preHandler: verifyToken }, async (request, reply) => {
    const storeId = request.headers['x-store-id'] as string;
    const userId = (request as any).user?.id;
    const { saleId, amount, method, reference, installments } = request.body as any;
    
    const sale = await prisma.sale.findUnique({
      where: { id: saleId, storeId }
    });
    
    if (!sale) {
      return reply.status(404).send({ success: false, message: 'Sale not found' });
    }
    
    if (sale.status !== 'COMPLETED') {
      return reply.status(400).send({ success: false, message: 'Sale must be validated first' });
    }
    
    let remainingAmount = sale.remainingAmount - amount;
    let status = remainingAmount <= 0 ? 'COMPLETED' : 'PENDING';
    
    const paymentData: any = {
      amount,
      method,
      status,
      reference,
      saleId,
      userId,
      remainingAmount: remainingAmount > 0 ? remainingAmount : null
    };
    
    // Gérer paiement échelonné
    if (method === 'SPLIT' && installments) {
      paymentData.installments = installments;
      paymentData.currentInstallment = 1;
      paymentData.nextPaymentDate = new Date();
      paymentData.nextPaymentDate.setMonth(paymentData.nextPaymentDate.getMonth() + 1);
    }
    
    const payment = await prisma.payment.create({
      data: paymentData,
      include: { sale: { include: { customer: true } } }
    });
    
    // Mettre à jour le solde restant de la vente
    await prisma.sale.update({
      where: { id: saleId },
      data: { 
        remainingAmount: remainingAmount > 0 ? remainingAmount : 0,
        status: sale.status
      }
    });
    
    // Mettre à jour la dette du client
    if (sale.customerId && remainingAmount > 0) {
      await prisma.customer.update({
        where: { id: sale.customerId },
        data: { totalDebt: { increment: amount } }
      });
    }
    
    return reply.status(201).send({ success: true, data: payment });
  });
  
  // Remboursement mutuelle
  app.post('/api/payments/insurance', { preHandler: verifyToken }, async (request, reply) => {
    const storeId = request.headers['x-store-id'] as string;
    const userId = (request as any).user?.id;
    const { saleId, insuranceCompany, insuranceNumber, amount } = request.body as any;
    
    const sale = await prisma.sale.findUnique({
      where: { id: saleId, storeId }
    });
    
    if (!sale) {
      return reply.status(404).send({ success: false, message: 'Sale not found' });
    }
    
    const payment = await prisma.payment.create({
      data: {
        amount,
        method: 'INSURANCE',
        status: 'COMPLETED',
        insuranceCompany,
        insuranceNumber,
        saleId,
        userId
      }
    });
    
    return reply.status(201).send({ success: true, data: payment });
  });
  
  // Récupérer les paiements d'une vente
  app.get('/api/sales/:saleId/payments', { preHandler: verifyToken }, async (request, reply) => {
    const { saleId } = request.params as { saleId: string };
    const storeId = request.headers['x-store-id'] as string;
    
    const payments = await prisma.payment.findMany({
      where: {
        saleId,
        sale: { storeId }
      },
      include: { user: { select: { firstName: true, lastName: true } } },
      orderBy: { paymentDate: 'desc' }
    });
    
    return reply.send({ success: true, data: payments });
  });
}
