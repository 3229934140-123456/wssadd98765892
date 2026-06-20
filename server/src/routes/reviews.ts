import { Router } from 'express';
import prisma from '../prisma';
import { authenticate, AuthRequest, requireRoles } from '../middleware/auth';
import { serializeReviewRecord, stringifyArr } from '../utils/serialize';

const router = Router();

router.post('/', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    const {
      issueId, overallResult, coverCheck, synopsisCheck, trialPagesCheck,
      statementCheck, ageRatingCheck, tagsCheck, warningsCheck,
      selectedReasons = [], reviewNote, suggestionToAuthor, newStatus,
    } = req.body;

    if (!issueId) return res.status(400).json({ error: '缺少刊物ID' });
    const issue = await prisma.issue.findUnique({ where: { id: issueId } });
    if (!issue) return res.status(404).json({ error: '刊物不存在' });

    const review = await prisma.$transaction(async (tx) => {
      const newReview = await tx.reviewRecord.create({
        data: {
          issueId, reviewerId: userId,
          overallResult: overallResult || 'PENDING',
          coverCheck: coverCheck || 'PENDING',
          synopsisCheck: synopsisCheck || 'PENDING',
          trialPagesCheck: trialPagesCheck || 'PENDING',
          statementCheck: statementCheck || 'PENDING',
          ageRatingCheck: ageRatingCheck || 'PENDING',
          tagsCheck: tagsCheck || 'PENDING',
          warningsCheck: warningsCheck || 'PENDING',
          selectedReasons: stringifyArr(selectedReasons),
          reviewNote: reviewNote || '',
          suggestionToAuthor: suggestionToAuthor || '',
        },
        include: { reviewer: { select: { id: true, displayName: true } } },
      });

      let finalStatus = issue.status;
      if (newStatus) finalStatus = newStatus;
      else if (overallResult === 'PASS') finalStatus = 'APPROVED';
      else if (overallResult === 'FAIL') finalStatus = 'NEEDS_REVISION';

      if (finalStatus !== issue.status) {
        await tx.issue.update({ where: { id: issueId }, data: { status: finalStatus } });
      }
      return { ...serializeReviewRecord(newReview), newStatus: finalStatus };
    });

    res.json(review);
  } catch (error: any) {
    res.status(500).json({ error: '提交审核失败: ' + error.message });
  }
});

router.get('/issue/:issueId', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req, res) => {
  try {
    const issueId = parseInt(req.params.issueId, 10);
    const raw = await prisma.reviewRecord.findMany({
      where: { issueId },
      include: { reviewer: { select: { id: true, displayName: true, username: true } } },
      orderBy: { reviewedAt: 'desc' },
    });
    res.json(raw.map(serializeReviewRecord));
  } catch (error: any) {
    res.status(500).json({ error: '获取审核记录失败: ' + error.message });
  }
});

export default router;
