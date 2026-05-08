import { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma';
import { verifyToken } from '../middleware/auth';

export async function supplierRoutes(app: FastifyInstance) {
  
  // GET /api/suppliers - Liste des fournisseurs
  app.get('/api/suppliers', { preHandler: verifyToken }, async (request, reply) => {
    const storeId = request.headers['x-store-id'] as string;
    const suppliers = await prisma.supplier.findMany({
      where: { storeId, isActive: true },
      orderBy: { name: 'asc' }
    });
    return reply.send({ success: true, data: suppliers });
  });

  // POST /api/suppliers - Créer un fournisseur
  app.post('/api/suppliers', { preHandler: verifyToken }, async (request, reply) => {
    const storeId = request.headers['x-store-id'] as string;
    const data = request.body as any;
    
    const supplier = await prisma.supplier.create({
      data: {
        name: data.name,
        code: data.code,
        contact: data.contact,
        phone: data.phone,
        email: data.email,
        address: data.address,
        siret: data.siret,
        ice: data.ice,
        storeId
      }
    });
    return reply.status(201).send({ success: true, data: supplier });
  });

  // GET /api/suppliers/:id - Détail fournisseur
  app.get('/api/suppliers/:id', { preHandler: verifyToken }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const supplier = await prisma.supplier.findUnique({
      where: { id },
      include: { purchaseOrders: true }
    });
    return reply.send({ success: true, data: supplier });
  });

  // PUT /api/suppliers/:id - Modifier fournisseur
  app.put('/api/suppliers/:id', { preHandler: verifyToken }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const data = request.body as any;
    const supplier = await prisma.supplier.update({
      where: { id },
      data
    });
    return reply.send({ success: true, data: supplier });
  });

  // DELETE /api/suppliers/:id - Désactiver fournisseur
  app.delete('/api/suppliers/:id', { preHandler: verifyToken }, async (request, reply) => {
    const { id } = request.params as { id: string };
    await prisma.supplier.update({
      where: { id },
      data: { isActive: false }
    });
    return reply.send({ success: true, message: 'Fournisseur désactivé' });
  });
}
