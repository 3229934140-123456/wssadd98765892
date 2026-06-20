import { Router } from 'express';
import prisma from '../prisma';
import { authenticate, AuthRequest, requireRoles } from '../middleware/auth';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const { type, page = '1', pageSize = '10', includeInactive } = req.query;
    const where: any = {};
    if (!includeInactive || includeInactive === 'false') where.isActive = true;
    if (type && type !== 'ALL') where.type = type as string;

    const pageNum = parseInt(page as string, 10);
    const size = parseInt(pageSize as string, 10);
    const skip = (pageNum - 1) * size;

    const [items, total] = await Promise.all([
      prisma.announcement.findMany({
        where, include: { author: { select: { id: true, displayName: true } } },
        orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
        skip, take: size,
      }),
      prisma.announcement.count({ where }),
    ]);

    const typeCounts: Record<string, number> = {};
    for (const t of ['PLATFORM_RULES', 'PROHIBITED_CONTENT', 'REVIEW_SCHEDULE', 'GENERAL']) {
      typeCounts[t] = await prisma.announcement.count({ where: { ...where, type: t } });
    }
    typeCounts.ALL = total;

    res.json({ items, total, page: pageNum, pageSize: size, totalPages: Math.ceil(total / size), typeCounts });
  } catch (error: any) {
    res.status(500).json({ error: '获取公告列表失败: ' + error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const announcement = await prisma.announcement.findUnique({
      where: { id }, include: { author: { select: { id: true, displayName: true } } },
    });
    if (!announcement) return res.status(404).json({ error: '公告不存在' });
    res.json(announcement);
  } catch (error: any) {
    res.status(500).json({ error: '获取公告失败: ' + error.message });
  }
});

router.post('/', authenticate, requireRoles('ADMIN' as any), async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    const { title, content, type, isPinned, isActive, validFrom, validTo } = req.body;
    if (!title || !content || !type) return res.status(400).json({ error: '标题、内容和类型为必填项' });
    const announcement = await prisma.announcement.create({
      data: {
        title, content, type,
        isPinned: isPinned || false,
        isActive: isActive !== undefined ? isActive : true,
        authorId: userId,
        validFrom: validFrom ? new Date(validFrom) : null,
        validTo: validTo ? new Date(validTo) : null,
      },
      include: { author: { select: { id: true, displayName: true } } },
    });
    res.json(announcement);
  } catch (error: any) {
    res.status(500).json({ error: '创建公告失败: ' + error.message });
  }
});

router.put('/:id', authenticate, requireRoles('ADMIN' as any), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { title, content, type, isPinned, isActive, validFrom, validTo } = req.body;
    const announcement = await prisma.announcement.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(content !== undefined && { content }),
        ...(type !== undefined && { type }),
        ...(isPinned !== undefined && { isPinned }),
        ...(isActive !== undefined && { isActive }),
        ...(validFrom !== undefined && { validFrom: validFrom ? new Date(validFrom) : null }),
        ...(validTo !== undefined && { validTo: validTo ? new Date(validTo) : null }),
      },
      include: { author: { select: { id: true, displayName: true } } },
    });
    res.json(announcement);
  } catch (error: any) {
    res.status(500).json({ error: '更新公告失败: ' + error.message });
  }
});

router.delete('/:id', authenticate, requireRoles('ADMIN' as any), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await prisma.announcement.delete({ where: { id } });
    res.json({ message: '公告已删除' });
  } catch (error: any) {
    res.status(500).json({ error: '删除公告失败: ' + error.message });
  }
});

export default router;
