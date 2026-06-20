import { Router } from 'express';
import prisma from '../prisma';
import { authenticate, AuthRequest, requireRoles } from '../middleware/auth';
import { serializeAppeal, serializeIssue, serializeVersion, serializeReviewRecord, serializeAppealMessage, stringifyArr } from '../utils/serialize';

const router = Router();

const STATUS_LABELS: Record<string, string> = {
  PENDING: '待处理',
  UNDER_REVIEW: '处理中',
  APPROVED: '已通过',
  REJECTED: '已驳回',
  CLOSED: '已关闭',
};

const createSystemMessage = async (appealId: number, senderId: number, content: string) => {
  return await prisma.appealMessage.create({
    data: {
      appealId,
      senderId,
      content,
      isInternal: false,
      messageType: 'SYSTEM',
    },
    include: { sender: { select: { id: true, displayName: true, role: true } } },
  });
};

router.get('/', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req, res) => {
  try {
    const { status, page = '1', pageSize = '10', search, assigneeId } = req.query;
    const where: any = {};
    if (status && status !== 'ALL') {
      if (status === 'COMPLETED') {
        where.status = { in: ['APPROVED', 'REJECTED', 'CLOSED'] };
      } else {
        where.status = status as string;
      }
    }
    if (assigneeId && assigneeId !== 'ALL') {
      if (assigneeId === 'UNASSIGNED') where.assigneeId = null;
      else where.assigneeId = parseInt(assigneeId as string, 10);
    }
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
          assignee: { select: { id: true, displayName: true, role: true } },
          messages: {
            include: { sender: { select: { id: true, displayName: true, role: true } } },
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
          _count: { select: { messages: true } },
        },
        orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
        skip, take: size,
      }),
      prisma.appeal.count({ where }),
    ]);

    const items = rawItems.map((a: any) => {
      const appeal = serializeAppeal(a);
      appeal.issue = serializeIssue(a.issue);
      appeal.lastMessage = a.messages && a.messages.length > 0 ? serializeAppealMessage(a.messages[0]) : null;
      appeal.messageCount = a._count?.messages || 0;
      return appeal;
    });

    const statusCounts: Record<string, number> = {};
    for (const s of ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'CLOSED']) {
      statusCounts[s] = await prisma.appeal.count({ where: { status: s } });
    }
    statusCounts.COMPLETED = (statusCounts.APPROVED || 0) + (statusCounts.REJECTED || 0) + (statusCounts.CLOSED || 0);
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
        assignee: { select: { id: true, displayName: true, role: true } },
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
    appeal.messages = (raw.messages || []).map(serializeAppealMessage);

    let linkedReview: any = null;
    try {
      if (appeal.linkedReviewId) {
        const review = await prisma.reviewRecord.findUnique({
          where: { id: appeal.linkedReviewId },
          include: { reviewer: { select: { id: true, displayName: true } } },
        });
        if (review) linkedReview = serializeReviewRecord(review);
      }
      if (!linkedReview && appeal.versionBefore) {
        const reviews = await prisma.reviewRecord.findMany({
          where: { issueId: appeal.issueId },
          include: { reviewer: { select: { id: true, displayName: true } } },
          orderBy: { reviewedAt: 'desc' },
          take: 5,
        });
        if (reviews.length > 0) linkedReview = serializeReviewRecord(reviews[0]);
      }
    } catch (e) {
      console.warn('获取关联审核记录失败:', e);
      linkedReview = null;
    }

    let versionBefore: any = null;
    let versionAfter: any = null;

    try {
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
    } catch (e) {
      console.warn('获取版本信息失败:', e);
    }

    const timeline: any[] = [];
    timeline.push({
      id: `submit-${appeal.id}`,
      type: 'SYSTEM',
      timestamp: appeal.createdAt,
      content: `申诉于 ${new Date(appeal.createdAt).toLocaleString('zh-CN')} 提交`,
      sender: appeal.appellant || { displayName: '创作者' },
      isSystem: true,
      initialStatus: 'PENDING',
    });

    const statusChanges: any[] = [];
    let lastStatus = 'PENDING';
    for (const msg of appeal.messages) {
      if (msg.messageType === 'SYSTEM') {
        const statusMatch = msg.content?.match(/状态变为：(.+?)$/m);
        const assignMatch = msg.content?.match(/已分配给：(.+?)$/m);
        const noteMatch = msg.content?.match(/备注：(.+?)$/m);
        const timelineItem: any = {
          id: `msg-${msg.id}`,
          type: msg.messageType,
          timestamp: msg.createdAt,
          content: msg.content,
          sender: msg.sender,
          isSystem: true,
        };
        if (statusMatch) {
          timelineItem.statusChange = statusMatch[1].split('\n')[0].trim();
        }
        if (assignMatch) {
          timelineItem.assigneeName = assignMatch[1];
        }
        if (noteMatch) {
          timelineItem.note = noteMatch[1];
        }
        timeline.push(timelineItem);
        if (statusMatch) lastStatus = statusMatch[1].split('\n')[0].trim();
      } else if (msg.messageType === 'INTERNAL_NOTE' || msg.isInternal) {
        timeline.push({
          id: `msg-${msg.id}`,
          type: 'INTERNAL_NOTE',
          timestamp: msg.createdAt,
          content: msg.content,
          sender: msg.sender,
          isInternal: true,
        });
      } else {
        timeline.push({
          id: `msg-${msg.id}`,
          type: 'REPLY',
          timestamp: msg.createdAt,
          content: msg.content,
          sender: msg.sender,
          isInternal: false,
        });
      }
    }

    timeline.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    res.json({
      ...appeal,
      versionBefore,
      versionAfter,
      linkedReview,
      timeline,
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
    const userId = req.user!.id;
    const { status, note = '' } = req.body;
    const valid = ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'CLOSED'];
    if (!status || !valid.includes(status)) return res.status(400).json({ error: '无效的申诉状态' });

    const appeal = await prisma.appeal.findUnique({ where: { id } });
    if (!appeal) return res.status(404).json({ error: '申诉不存在' });

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.appeal.update({
        where: { id },
        data: { status, updatedAt: new Date() },
        include: { assignee: { select: { id: true, displayName: true, role: true } } },
      });

      let content = `状态变为：${STATUS_LABELS[status] || status}`;
      if (note) content += `\n备注：${note}`;

      const sysMsg = await tx.appealMessage.create({
        data: {
          appealId: id,
          senderId: userId,
          content,
          isInternal: false,
          messageType: 'SYSTEM',
        },
        include: { sender: { select: { id: true, displayName: true, role: true } } },
      });

      return { appeal: serializeAppeal(updated), systemMessage: serializeAppealMessage(sysMsg) };
    });

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: '更新申诉状态失败: ' + error.message });
  }
});

router.put('/:id/assign', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const userId = req.user!.id;
    const { assigneeId } = req.body;

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.appeal.update({
        where: { id },
        data: { assigneeId: assigneeId || null, updatedAt: new Date() },
        include: { assignee: { select: { id: true, displayName: true, role: true } } },
      });

      const assigneeName = updated.assignee?.displayName || '未分配';
      const sysMsg = await tx.appealMessage.create({
        data: {
          appealId: id,
          senderId: userId,
          content: `申诉已分配给：${assigneeName}`,
          isInternal: false,
          messageType: 'SYSTEM',
        },
        include: { sender: { select: { id: true, displayName: true, role: true } } },
      });

      return { appeal: serializeAppeal(updated), systemMessage: serializeAppealMessage(sysMsg) };
    });

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: '分配申诉失败: ' + error.message });
  }
});

router.post('/batch/assign', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    const { appealIds, assigneeId } = req.body;
    if (!appealIds || !Array.isArray(appealIds) || appealIds.length === 0) {
      return res.status(400).json({ error: '请选择要分配的申诉' });
    }

    const result = await prisma.$transaction(async (tx) => {
      const updates = appealIds.map((id: number) =>
        tx.appeal.update({
          where: { id },
          data: { assigneeId: assigneeId || null, updatedAt: new Date() },
          include: { assignee: { select: { id: true, displayName: true, role: true } } },
        })
      );
      const updated = await Promise.all(updates);

      const assigneeName = updated[0]?.assignee?.displayName || '未分配';
      const messages = appealIds.map((id: number) =>
        tx.appealMessage.create({
          data: {
            appealId: id,
            senderId: userId,
            content: `申诉已批量分配给：${assigneeName}`,
            isInternal: false,
            messageType: 'SYSTEM',
          },
        })
      );
      await Promise.all(messages);

      return updated.map(serializeAppeal);
    });

    res.json({ updated: result, count: result.length });
  } catch (error: any) {
    res.status(500).json({ error: '批量分配失败: ' + error.message });
  }
});

router.post('/:id/messages', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req: AuthRequest, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { content, isInternal = false } = req.body;
    const userId = req.user!.id;
    if (!content || !content.trim()) return res.status(400).json({ error: '消息内容不能为空' });

    const messageType = isInternal ? 'INTERNAL_NOTE' : 'REPLY';

    const msg = await prisma.appealMessage.create({
      data: {
        appealId: id,
        senderId: userId,
        content: content.trim(),
        isInternal,
        messageType,
      },
      include: { sender: { select: { id: true, displayName: true, role: true } } },
    });
    await prisma.appeal.update({ where: { id }, data: { updatedAt: new Date() } });
    res.json(serializeAppealMessage(msg));
  } catch (error: any) {
    res.status(500).json({ error: '发送消息失败: ' + error.message });
  }
});

export default router;
