import { Router } from 'express';
import prisma from '../prisma';
import { authenticate, requireRoles } from '../middleware/auth';

const router = Router();

router.get('/reviewers', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (_req, res) => {
  try {
    const reviewers = await prisma.user.findMany({
      where: {
        role: { in: ['ADMIN', 'REVIEWER'] },
      },
      select: { id: true, username: true, displayName: true, role: true },
      orderBy: [{ role: 'asc' }, { displayName: 'asc' }],
    });
    res.json(reviewers);
  } catch (error: any) {
    res.status(500).json({ error: '获取审核员列表失败: ' + error.message });
  }
});

router.get('/all', authenticate, requireRoles('ADMIN' as any), async (_req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, username: true, displayName: true, role: true, createdAt: true },
      orderBy: [{ role: 'asc' }, { displayName: 'asc' }],
    });
    res.json(users);
  } catch (error: any) {
    res.status(500).json({ error: '获取用户列表失败: ' + error.message });
  }
});

export default router;
