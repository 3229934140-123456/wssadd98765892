import { Router } from 'express';
import prisma from '../prisma';
import { authenticate, requireRoles } from '../middleware/auth';

const router = Router();

router.get('/issue/:issueId', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req, res) => {
  try {
    const issueId = parseInt(req.params.issueId, 10);
    const reports = await prisma.readerReport.findMany({
      where: { issueId },
      orderBy: { createdAt: 'desc' },
    });
    res.json(reports);
  } catch (error: any) {
    res.status(500).json({ error: '获取举报列表失败: ' + error.message });
  }
});

router.put('/:id/status', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { status } = req.body;
    const report = await prisma.readerReport.update({
      where: { id },
      data: { status },
    });
    res.json(report);
  } catch (error: any) {
    res.status(500).json({ error: '更新举报状态失败: ' + error.message });
  }
});

export default router;
