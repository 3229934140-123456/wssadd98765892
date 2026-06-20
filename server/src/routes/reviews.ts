import { Router } from 'express';
import prisma from '../prisma';
import { authenticate, AuthRequest, requireRoles } from '../middleware/auth';
import { serializeReviewRecord, stringifyArr, stringifyObj } from '../utils/serialize';

const router = Router();

const CHECK_FIELDS = [
  'coverCheck', 'synopsisCheck', 'trialPagesCheck', 'statementCheck',
  'ageRatingCheck', 'tagsCheck', 'warningsCheck',
];

router.post('/', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req: AuthRequest, res) => {
  try {
    const userId = req.user!.id;
    const {
      issueId, overallResult, coverCheck, synopsisCheck, trialPagesCheck,
      statementCheck, ageRatingCheck, tagsCheck, warningsCheck,
      selectedReasons = [], reasonMappings = {}, reviewNote, suggestionToAuthor, newStatus,
    } = req.body;

    if (!issueId) return res.status(400).json({ error: '缺少刊物ID' });

    const checks = { coverCheck, synopsisCheck, trialPagesCheck, statementCheck, ageRatingCheck, tagsCheck, warningsCheck };

    // 校验1：7项必须全部处理，不能有PENDING
    const pendingFields = Object.entries(checks).filter(([_, v]) => !v || v === 'PENDING').map(([k]) => k);
    if (pendingFields.length > 0) {
      return res.status(400).json({
        error: '请先完成所有检查项',
        pendingFields,
        message: `还有 ${pendingFields.length} 项未完成检查：${pendingFields.join('、')}`,
      });
    }

    // 校验2：overallResult=PASS 时，所有项必须都是PASS
    if (overallResult === 'PASS') {
      const failFields = Object.entries(checks).filter(([_, v]) => v !== 'PASS').map(([k]) => k);
      if (failFields.length > 0) {
        return res.status(400).json({
          error: '整体通过时所有检查项必须为通过',
          failFields,
          message: `以下检查项未通过：${failFields.join('、')}，请修正或调整整体结论为退回修改`,
        });
      }
    }

    // 校验3：overallResult=FAIL 时，至少有一项是FAIL
    if (overallResult === 'FAIL') {
      const hasFail = Object.values(checks).some((v) => v === 'FAIL');
      if (!hasFail) {
        return res.status(400).json({
          error: '退回修改时至少需要标记一项为不通过',
          message: '请将存在问题的检查项标记为不通过，并选择对应的问题原因',
        });
      }
      // 校验4：退回时，每个FAIL项必须对应至少一个原因（如果有reasonMappings）
      if (reasonMappings && Object.keys(reasonMappings).length > 0) {
        const failFields = Object.entries(checks).filter(([_, v]) => v === 'FAIL').map(([k]) => k);
        const missingReasons = failFields.filter((f) => !reasonMappings[f] || reasonMappings[f].length === 0);
        if (missingReasons.length > 0) {
          return res.status(400).json({
            error: '不通过项需要关联问题原因',
            missingReasons,
            message: `以下不通过项未选择原因：${missingReasons.join('、')}`,
          });
        }
      }
    }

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
          reasonMappings: stringifyObj(reasonMappings),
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

router.get('/:id', authenticate, requireRoles('ADMIN' as any, 'REVIEWER' as any), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const raw = await prisma.reviewRecord.findUnique({
      where: { id },
      include: {
        reviewer: { select: { id: true, displayName: true, username: true } },
        issue: { select: { id: true, title: true } },
      },
    });
    if (!raw) return res.status(404).json({ error: '审核记录不存在' });
    res.json(serializeReviewRecord(raw));
  } catch (error: any) {
    res.status(500).json({ error: '获取审核记录失败: ' + error.message });
  }
});

export default router;
