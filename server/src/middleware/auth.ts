import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../prisma';

export type UserRole = 'ADMIN' | 'REVIEWER' | 'AUTHOR';

export const JWT_SECRET = process.env.JWT_SECRET || 'doujin-review-platform-secret-key-2026';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    username: string;
    role: UserRole;
    displayName: string;
  };
}

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: '未提供认证令牌' });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, JWT_SECRET) as any;

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, username: true, role: true, displayName: true },
    });

    if (!user) {
      return res.status(401).json({ error: '用户不存在或令牌无效' });
    }

    req.user = {
      id: user.id,
      username: user.username,
      role: user.role as UserRole,
      displayName: user.displayName,
    };
    next();
  } catch (error) {
    return res.status(401).json({ error: '认证令牌无效或已过期' });
  }
};

export const requireRoles = (...roles: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: '未认证' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: '无权限执行此操作' });
    }
    next();
  };
};

export const generateToken = (userId: number) => {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
};
