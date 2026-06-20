import { Router } from 'express';
import { Prisma } from '@prisma/client';
import prisma from '../prisma';
import { authenticate, AuthRequest, requireRoles } from '../middleware/auth';
import { serializeIssue, serializeReviewRecord, serializeVersion } from '../utils/serialize';

const router = Router();

const ALL_STATUSES = ['PENDING', 'UNDER_REVIEW', 'NEEDS_REVISION', 'REPORTED', 'RESUBMITTED'];
const ALL_TYPES = ['NEW_SUBMISSION', 'RESUBMISSION', 'REPORT'];
const ALL_PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'];

router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const user = req.user!;
    const { status, reviewType, priority, assigneeId, page = '1', pageSize = '10', search } = req.query;
    const where: Prisma.IssueWhereInput = {};

    // 创作者只能看到自己的刊物
    if (user.role === 'AUTHOR') {
      where.authorId = user.id;
    } else {
      // 审核员/管理员可以按负责人筛选
      if (assigneeId && assigneeId !== 'ALL') {
        if (assigneeId === 'UNASSIGNED') {
          where.assigneeId = null;
        } else {
          where.assigneeId = parseInt(assigneeId as string, 10);
        }
      }
    }

    if (status && status !== 'ALL') where.status = status as string;
    if (reviewType && reviewType !== 'ALL') where.reviewType = reviewType as string;
    if (priority && priority !== 'ALL') where.priority = priority as string;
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
          assignee: { select: { id: true, displayName: true, username: true } },
          reviewRecords: { take: 1, orderBy: { reviewedAt: 'desc' } },
        },
        orderBy: [
          { priority: 'desc' },
          { status: 'asc' },
          { updatedAt: 'desc' },
        ],
        skip, take: size,
      }),
      prisma.issue.count({ where }),
    ]);

    const statusCounts: Record<string, number> = {};
    for (const s of ALL_STATUSES) statusCounts[s] = await prisma.issue.count({ where: { ...where, status: s } });
    statusCounts.ALL = total;

    const typeCounts: Record<string, number> = {};
    for (const t of ALL_TYPES) typeCounts[t] = await prisma.issue.count({ where: { ...where, reviewType: t, status: { in: ALL_STATUSES } } });

    const priorityCounts: Record<string, number> = {};
    for (const p of ALL_PRIORITIES) priorityCounts[p] = await prisma.issue.count({ where: { ...where, priority: p } });

    const items = rawIssues.map((i: any) => ({
      ...serializeIssue(i),
      reviewRecords: (i.reviewRecords || []).map(serializeReviewRecord),
    }));

    res.json({ items, total, page: pageNum, pageSize: size, totalPages: Math.ceil(total / size), statusCounts, typeCounts, priorityCounts });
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

router.get('/my', authenticate, requireRoles('AUTHOR' as any), async (req: AuthRequest, res) => {
  try {
    const authorId = req.user!.id;
    const { status, page = '1', pageSize = '10' } = req.query;
    const where: Prisma.IssueWhereInput = { authorId };
    if (status && status !== 'ALL') where.status = status as string;

    const pageNum = parseInt(page as string, 10);
    const size = parseInt(pageSize as string, 10);
    const skip = (pageNum - 1) * size;

    const [rawIssues, total] = await Promise.all([
      prisma.issue.findMany({
        where,
        include: {
          assignee: { select: { id: true, displayName: true } },
          reviewRecords: { take: 3, orderBy: { reviewedAt: 'desc' }, include: { reviewer: { select: { displayName: true } } } },
          appeals: { take: 3, orderBy: { updatedAt: 'desc' } },
        },
        orderBy: [{ updatedAt: 'desc' }],
        skip, take: size,
      }),
      prisma.issue.count({ where }),
    ]);

    const items = rawIssues.map((i: any) => ({
      ...serializeIssue(i),
      reviewRecords: (i.reviewRecords || []).map(serializeReviewRecord),
    }));

    const statusCounts: Record<string, number> = {};
    const allStatuses = ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'NEEDS_REVISION', 'REJECTED', 'RESUBMITTED', 'REPORTED'];
    for (const s of allStatuses) statusCounts[s] = await prisma.issue.count({ where: { authorId, status: s } });
    statusCounts.ALL = total;

    res.json({ items, total, page: pageNum, pageSize: size, totalPages: Math.ceil(total / size), statusCounts });
  } catch (error: any) {
    res.status(500).json({ error: '获取我的刊物失败: ' + error.message });
  }
});

router.get('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const user = req.user!;
    const id = parseInt(req.params.id, 10);
    const raw = await prisma.issue.findUnique({
      where: { id },
      include: {
        author: { select: { id: true, displayName: true, username: true } },
        assignee: { select: { id: true, displayName: true, username: true } },
        reviewRecords: { include: { reviewer: { select: { id: true, displayName: true } } }, orderBy: { reviewedAt: 'desc' } },
        versions: { orderBy: { version: 'asc' } },
        appeals: { include: { messages: true }, orderBy: { createdAt: 'desc' } },
        reports: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!raw) return res.status(404).json({ error: '刊物不存在' });

    // 权限校验：创作者只能看自己的
    if (user.role === 'AUTHOR' && raw.authorId !== user.id) {
      return res.status(403).json({ error: '无权限查看该刊物' });
    }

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

router.put('/:id/assign', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { assigneeId } = req.body;
    const data: any = {};
    if (assigneeId === null || assigneeId === undefined) {
      data.assignee = { disconnect: true };
    } else {
      // 校验被指派人必须是审核员或管理员
      const assignee = await prisma.user.findUnique({ where: { id: assigneeId } });
      if (!assignee || (assignee.role !== 'ADMIN' && assignee.role !== 'REVIEWER')) {
        return res.status(400).json({ error: '被指派人必须是审核员或管理员' });
      }
      data.assigneeId = assigneeId;
    }
    const raw = await prisma.issue.update({ where: { id }, data, include: { assignee: { select: { id: true, displayName: true } } } });
    res.json(serializeIssue(raw));
  } catch (error: any) {
    res.status(500).json({ error: '分派失败: ' + error.message });
  }
});

router.put('/:id/priority', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { priority } = req.body;
    if (!ALL_PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: '无效的优先级' });
    }
    const raw = await prisma.issue.update({ where: { id }, data: { priority } });
    res.json(serializeIssue(raw));
  } catch (error: any) {
    res.status(500).json({ error: '更新优先级失败: ' + error.message });
  }
});

router.post('/batch/assign', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req: AuthRequest, res) => {
  try {
    const { issueIds, assigneeId, priority } = req.body;
    if (!Array.isArray(issueIds) || issueIds.length === 0) {
      return res.status(400).json({ error: '请选择要分派的刊物' });
    }

    const data: any = {};
    if (assigneeId !== undefined) {
      if (assigneeId === null) {
        data.assignee = { disconnect: true };
      } else {
        const assignee = await prisma.user.findUnique({ where: { id: assigneeId } });
        if (!assignee || (assignee.role !== 'ADMIN' && assignee.role !== 'REVIEWER')) {
          return res.status(400).json({ error: '被指派人必须是审核员或管理员' });
        }
        data.assigneeId = assigneeId;
      }
    }
    if (priority !== undefined && ALL_PRIORITIES.includes(priority)) {
      data.priority = priority;
    }

    const result = await prisma.issue.updateMany({
      where: { id: { in: issueIds } },
      data,
    });

    res.json({ updated: result.count, issueIds });
  } catch (error: any) {
    res.status(500).json({ error: '批量操作失败: ' + error.message });
  }
});

export default router;
