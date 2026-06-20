import { Router } from 'express';
import prisma from '../prisma';
import { authenticate, AuthRequest, requireRoles } from '../middleware/auth';
import { serializeAppeal, serializeIssue, serializeVersion, stringifyArr } from '../utils/serialize';

const router = Router();

router.get('/', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req, res) => {
  try {
    const { status, page = '1', pageSize = '10', search } = req.query;
    const where: any = {};
    if (status && status !== 'ALL') where.status = status;
    if (search) {
      where.OR = [
        { title: { contains: search as string } },
        { issue: { title: { contains: search as string } } },
      ];
    }

    const pageNum = parseInt(page as string, 10);
    const size = parseInt(pageSize as string, 10);
    const skip = (pageNum - 1) * size;

    const [rawItems, total] = await Promise.all([
      prisma.appeal.findMany({
        where,
        include: {
          issue: { select: { id: true, title: true, coverImage: true } },
          appellant: { select: { id: true, displayName: true } },
          _count: { select: { messages: true } },
        },
        orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
        skip, take: size,
      }),
      prisma.appeal.count({ where }),
    ]);

    const items = rawItems.map((a: any) => ({
      ...serializeAppeal(a),
      issue: serializeIssue(a.issue),
    }));

    const statusCounts: Record<string, number> = {};
    for (const s of ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'CLOSED']) {
      statusCounts[s] = await prisma.appeal.count({ where: { status: s } });
    }
    statusCounts.ALL = total;

    res.json({ items, total, page: pageNum, pageSize: size, totalPages: Math.ceil(total / size), statusCounts });
  } catch (error: any) {
    res.status(500).json({ error: '获取申诉列表失败: ' + error.message });
  }
});

router.get('/:id', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const raw: any = await prisma.appeal.findUnique({
      where: { id },
      include: {
        issue: {
          include: {
            author: { select: { id: true, displayName: true } },
            versions: { orderBy: { version: 'asc' } },
          },
        },
        appellant: { select: { id: true, displayName: true, username: true } },
        messages: {
          include: { sender: { select: { id: true, displayName: true, role: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!raw) return res.status(404).json({ error: '申诉不存在' });

    const appeal = serializeAppeal(raw);
    appeal.issue = serializeIssue(raw.issue);
    appeal.issue.versions = (raw.issue.versions || []).map(serializeVersion);
    appeal.messages = raw.messages;

    // 查找关联的审核记录
    let linkedReview: any = null;
    if (appeal.linkedReviewId) {
      const review = await prisma.reviewRecord.findUnique({
        where: { id: appeal.linkedReviewId },
        include: { reviewer: { select: { id: true, displayName: true } } },
      });
      if (review) linkedReview = serializeReviewRecord(review);
    }
    // 如果没有指定关联记录，尝试找版本前最近的审核记录
    if (!linkedReview && appeal.versionBefore) {
      const reviews = await prisma.reviewRecord.findMany({
        where: { issueId: appeal.issueId },
        include: { reviewer: { select: { id: true, displayName: true } } },
        orderBy: { reviewedAt: 'desc' },
        take: 5,
      });
      if (reviews.length > 0) linkedReview = serializeReviewRecord(reviews[0]);
    }

    let versionBefore: any = null;
    let versionAfter: any = null;

    if (appeal.versionBefore) {
      const rawBefore = await prisma.issueVersion.findFirst({ where: { issueId: appeal.issueId, version: appeal.versionBefore } });
      versionBefore = rawBefore ? serializeVersion(rawBefore) : null;
    }
    if (appeal.versionAfter) {
      const rawAfter = await prisma.issueVersion.findFirst({ where: { issueId: appeal.issueId, version: appeal.versionAfter } });
      versionAfter = rawAfter ? serializeVersion(rawAfter) : null;
    } else if (appeal.issue.versions.length > 0) {
      const latest = appeal.issue.versions[appeal.issue.versions.length - 1];
      if (latest.version !== appeal.versionBefore) versionAfter = latest;
    }
    if (!versionAfter) {
      versionAfter = {
        id: 0, issueId: appeal.issueId, version: appeal.issue.version,
        title: appeal.issue.title, coverImage: appeal.issue.coverImage,
        synopsis: appeal.issue.synopsis, trialPages: appeal.issue.trialPages,
        authorStatement: appeal.issue.authorStatement, ageRating: appeal.issue.ageRating,
        originalWorkTags: appeal.issue.originalWorkTags, contentWarnings: appeal.issue.contentWarnings,
        fileUrl: appeal.issue.fileUrl, snapshotAt: appeal.issue.updatedAt, changeSummary: '当前版本',
      };
    }

    res.json({
      ...appeal,
      versionBefore,
      versionAfter,
      linkedReview,
      versionInfo: {
        before: versionBefore ? `v${versionBefore.version}` : '未知版本',
        after: versionAfter ? `v${versionAfter.version}` : '未知版本',
        range: versionBefore && versionAfter ? `v${versionBefore.version} → v${versionAfter.version}` : '版本对比',
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: '获取申诉详情失败: ' + error.message });
  }
});

router.put('/:id/status', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { status } = req.body;
    const valid = ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'CLOSED'];
    if (!status || !valid.includes(status)) return res.status(400).json({ error: '无效的申诉状态' });
    const raw = await prisma.appeal.update({ where: { id }, data: { status } });
    res.json(serializeAppeal(raw));
  } catch (error: any) {
    res.status(500).json({ error: '更新申诉状态失败: ' + error.message });
  }
});

router.post('/:id/messages', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { content, isInternal = false } = req.body;
    const userId = req.user!.id;
    if (!content || !content.trim()) return res.status(400).json({ error: '消息内容不能为空' });
    const msg = await prisma.appealMessage.create({
      data: { appealId: id, senderId: userId, content: content.trim(), isInternal },
      include: { sender: { select: { id: true, displayName: true, role: true } } },
    });
    await prisma.appeal.update({ where: { id }, data: { updatedAt: new Date() } });
    res.json(msg);
  } catch (error: any) {
    res.status(500).json({ error: '发送消息失败: ' + error.message });
  }
});

export default router;
