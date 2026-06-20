import { Router } from 'express';
import { Prisma } from '@prisma/client';
import prisma from '../prisma';
import { authenticate, AuthRequest, requireRoles } from '../middleware/auth';
import { serializeIssue, serializeReviewRecord, serializeVersion } from '../utils/serialize';

const router = Router();

const ALL_STATUSES = ['PENDING', 'UNDER_REVIEW', 'NEEDS_REVISION', 'REPORTED', 'RESUBMITTED'];
const ALL_TYPES = ['NEW_SUBMISSION', 'RESUBMISSION', 'REPORT'];

router.get('/', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req: AuthRequest, res) => {
  try {
    const { status, reviewType, page = '1', pageSize = '10', search } = req.query;
    const where: Prisma.IssueWhereInput = {};

    if (status && status !== 'ALL') where.status = status as string;
    if (reviewType && reviewType !== 'ALL') where.reviewType = reviewType as string;
    if (search) {
      where.OR = [
        { title: { contains: search as string } },
        { author: { displayName: { contains: search as string } } },
      ];
    }

    const pageNum = parseInt(page as string, 10);
    const size = parseInt(pageSize as string, 10);
    const skip = (pageNum - 1) * size;

    const [rawIssues, total] = await Promise.all([
      prisma.issue.findMany({
        where,
        include: {
          author: { select: { id: true, displayName: true, username: true } },
          reviewRecords: { take: 1, orderBy: { reviewedAt: 'desc' } },
        },
        orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
        skip, take: size,
      }),
      prisma.issue.count({ where }),
    ]);

    const statusCounts: Record<string, number> = {};
    for (const s of ALL_STATUSES) statusCounts[s] = await prisma.issue.count({ where: { status: s } });
    statusCounts.ALL = total;

    const typeCounts: Record<string, number> = {};
    for (const t of ALL_TYPES) typeCounts[t] = await prisma.issue.count({ where: { reviewType: t, status: { in: ALL_STATUSES } } });

    const items = rawIssues.map((i: any) => ({
      ...serializeIssue(i),
      reviewRecords: (i.reviewRecords || []).map(serializeReviewRecord),
    }));

    res.json({ items, total, page: pageNum, pageSize: size, totalPages: Math.ceil(total / size), statusCounts, typeCounts });
  } catch (error: any) {
    res.status(500).json({ error: '获取列表失败: ' + error.message });
  }
});

router.get('/stats', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (_req, res) => {
  try {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const [pending, todayReviewed, weeklyReviewed, reported, needsRevision] = await Promise.all([
      prisma.issue.count({ where: { status: { in: ['PENDING', 'UNDER_REVIEW', 'RESUBMITTED'] } } }),
      prisma.reviewRecord.count({ where: { reviewedAt: { gte: today } } }),
      prisma.reviewRecord.count({ where: { reviewedAt: { gte: weekAgo } } }),
      prisma.issue.count({ where: { status: 'REPORTED' } }),
      prisma.issue.count({ where: { status: 'NEEDS_REVISION' } }),
    ]);
    res.json({ pending, todayReviewed, weeklyReviewed, reported, needsRevision });
  } catch (error: any) {
    res.status(500).json({ error: '获取统计失败: ' + error.message });
  }
});

router.get('/:id', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const raw = await prisma.issue.findUnique({
      where: { id },
      include: {
        author: { select: { id: true, displayName: true, username: true } },
        reviewRecords: { include: { reviewer: { select: { id: true, displayName: true } } }, orderBy: { reviewedAt: 'desc' } },
        versions: { orderBy: { version: 'asc' } },
        appeals: { include: { messages: true }, orderBy: { createdAt: 'desc' } },
        reports: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!raw) return res.status(404).json({ error: '刊物不存在' });
    const issue = serializeIssue(raw);
    issue.reviewRecords = (raw.reviewRecords || []).map(serializeReviewRecord);
    issue.versions = (raw.versions || []).map(serializeVersion);
    issue.appeals = raw.appeals;
    issue.reports = raw.reports;
    res.json(issue);
  } catch (error: any) {
    res.status(500).json({ error: '获取详情失败: ' + error.message });
  }
});

router.put('/:id/status', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { status } = req.body;
    if (!status) return res.status(400).json({ error: '无效的状态值' });
    const raw = await prisma.issue.update({ where: { id }, data: { status } });
    res.json(serializeIssue(raw));
  } catch (error: any) {
    res.status(500).json({ error: '更新状态失败: ' + error.message });
  }
});

export default router;
