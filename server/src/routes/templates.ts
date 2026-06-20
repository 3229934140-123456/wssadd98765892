import { Router } from 'express';
import prisma from '../prisma';
import { authenticate, requireRoles } from '../middleware/auth';

const router = Router();

router.get('/reasons', async (req, res) => {
  try {
    const { category, includeInactive } = req.query;
    const where: any = {};
    if (!includeInactive || includeInactive === 'false') where.isActive = true;
    if (category) where.category = category as string;

    const templates = await prisma.reviewReasonTemplate.findMany({
      where, orderBy: [{ category: 'asc' }, { id: 'asc' }],
    });
    const grouped: Record<string, typeof templates> = {};
    for (const tpl of templates) {
      if (!grouped[tpl.category]) grouped[tpl.category] = [];
      grouped[tpl.category].push(tpl);
    }
    res.json({ grouped, list: templates });
  } catch (error: any) {
    res.status(500).json({ error: '获取预设原因失败: ' + error.message });
  }
});

router.post('/reasons', authenticate, requireRoles('ADMIN' as any), async (req, res) => {
  try {
    const { category, reason } = req.body;
    if (!category || !reason) return res.status(400).json({ error: '分类和原因为必填' });
    const template = await prisma.reviewReasonTemplate.create({ data: { category, reason } });
    res.json(template);
  } catch (error: any) {
    res.status(500).json({ error: '创建模板失败: ' + error.message });
  }
});

router.put('/reasons/:id', authenticate, requireRoles('ADMIN' as any), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { category, reason, isActive } = req.body;
    const template = await prisma.reviewReasonTemplate.update({
      where: { id },
      data: {
        ...(category !== undefined && { category }),
        ...(reason !== undefined && { reason }),
        ...(isActive !== undefined && { isActive }),
      },
    });
    res.json(template);
  } catch (error: any) {
    res.status(500).json({ error: '更新模板失败: ' + error.message });
  }
});

export default router;
