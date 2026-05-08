import { FastifyInstance } from 'fastify';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { verifyPassword } from '../utils/hash';
import { AuthRequest, verifyToken } from '../middleware/auth';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';

export async function authRoutes(app: FastifyInstance) {
  // Login
  app.post('/api/auth/login', async (request, reply) => {
    const { email, password } = request.body as { email: string; password: string };

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        stores: {
          include: { store: true }
        }
      }
    });

    if (!user) {
      return reply.status(401).send({ success: false, message: 'Invalid credentials' });
    }

    const isValid = await verifyPassword(password, user.password);
    if (!isValid) {
      return reply.status(401).send({ success: false, message: 'Invalid credentials' });
    }

    // TODO: support multi-store role selection (e.g. via X-Store-Id at login)
    const primaryRole = user.stores.length > 0 ? user.stores[0].role : 'VENDOR';

    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        role: primaryRole,
        firstName: user.firstName,
        lastName: user.lastName
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    return reply.send({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: primaryRole,
          stores: user.stores
        }
      }
    });
  });

  // Get current user
  app.get('/api/auth/me', { preHandler: verifyToken }, async (request: AuthRequest, reply) => {
    const user = await prisma.user.findUnique({
      where: { id: request.user?.id },
      include: {
        stores: {
          include: { store: true }
        }
      }
    });

    return reply.send({ success: true, data: user });
  });
}
