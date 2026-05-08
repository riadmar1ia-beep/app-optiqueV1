import { FastifyRequest, FastifyReply } from 'fastify';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';

export interface AuthRequest extends FastifyRequest {
  user?: {
    id: string;
    email: string;
    role: string;
    storeId?: string;
  };
}

export async function verifyToken(request: AuthRequest, reply: FastifyReply) {
  try {
    const authHeader = request.headers.authorization;
    if (!authHeader) {
      return reply.status(401).send({ success: false, message: 'No token provided' });
    }

    const token = authHeader.replace('Bearer ', '');
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    request.user = decoded;
  } catch (error) {
    return reply.status(401).send({ success: false, message: 'Invalid token' });
  }
}

export function requireRole(roles: string[]) {
  return async (request: AuthRequest, reply: FastifyReply) => {
    if (!request.user) {
      return reply.status(401).send({ success: false, message: 'Unauthorized' });
    }
    if (!roles.includes(request.user.role)) {
      return reply.status(403).send({ success: false, message: 'Insufficient permissions' });
    }
  };
}
