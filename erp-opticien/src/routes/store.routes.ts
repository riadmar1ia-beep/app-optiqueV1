import { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma';
import { verifyToken, requireRole } from '../middleware/auth';

export async function storeRoutes(app: FastifyInstance) {
  // Get all stores
  app.get('/api/stores', { preHandler: [verifyToken, requireRole(['SUPER_ADMIN'])] }, async (request, reply) => {
    const stores = await prisma.store.findMany({
      include: {
        users: {
          include: { user: true }
        }
      }
    });
    return reply.send({ success: true, data: stores });
  });

  // Get single store
  app.get('/api/stores/:id', { preHandler: verifyToken }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const store = await prisma.store.findUnique({
      where: { id },
      include: {
        users: { include: { user: true } }
      }
    });
    return reply.send({ success: true, data: store });
  });
}
