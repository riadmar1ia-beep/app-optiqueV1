// src/routes/purchase-order.routes.ts
import { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma';
import { verifyToken } from '../middleware/auth';

export async function purchaseOrderRoutes(app: FastifyInstance) {
  
  app.post('/api/purchase-orders', { preHandler: verifyToken }, async (request, reply) => {
    const storeId = request.headers['x-store-id'] as string;
    const data = request.body as any;
    
    const orderNumber = `PO-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    
    // 1. Créer ou récupérer les produits et préparer les items
    const itemsForOrder = [];
    for (const item of data.items) {
      let productId = item.productId;
      
      if (!productId) {
        // Créer un nouveau produit
        const sellingPriceHT = item.unitPriceHT * (1 + (item.marginPercent || 30) / 100);
        const sellingPriceTTC = sellingPriceHT * (1 + item.vatRate / 100);
        const barcode = `PRD-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
        
        const newProduct = await prisma.product.create({
          data: {
            name: item.productName,
            barcode,
            category: item.category || 'MONTURE',
            brand: item.brand || '',
            priceHT: sellingPriceHT,
            vatRate: item.vatRate,
            priceTTC: sellingPriceTTC,
            quantity: item.quantity, // le stock sera incrémenté plus tard
            storeId
          }
        });
        productId = newProduct.id;
      } else {
        // Mettre à jour le stock du produit existant
        await prisma.product.update({
          where: { id: productId },
          data: { quantity: { increment: item.quantity } }
        });
      }
      
      itemsForOrder.push({
        productId,
        quantity: item.quantity,
        unitPriceHT: item.unitPriceHT,
        vatRate: item.vatRate,
        totalHT: item.unitPriceHT * item.quantity,
        totalTTC: item.unitPriceHT * item.quantity * (1 + item.vatRate / 100),
        marginPercent: item.marginPercent || 30
      });
    }
    
    // 2. Créer la commande avec ses items
    const purchaseOrder = await prisma.purchaseOrder.create({
      data: {
        orderNumber,
        supplierId: data.supplierId,
        invoiceNumber: data.invoiceNumber,
        invoiceDate: data.invoiceDate ? new Date(data.invoiceDate) : null,
        totalHT: data.totalHT,
        totalVAT: data.totalVAT,
        totalTTC: data.totalTTC,
        status: 'RECEIVED',
        storeId,
        items: {
          create: itemsForOrder
        }
      },
      include: { items: { include: { product: true } } }
    });
    
    // 3. Mettre à jour les prix de vente pour les produits existants (optionnel)
    // (déjà fait lors de la création ou via la mise à jour du stock)
    
    return reply.status(201).send({ success: true, data: purchaseOrder });
  });

  // ... autres routes (GET, etc.)
}