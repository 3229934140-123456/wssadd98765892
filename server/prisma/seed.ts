import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const toJSON = (arr: any[]) => JSON.stringify(arr || []);
const toJSONObj = (o: any) => JSON.stringify(o || {});

async function main() {
  console.log('开始清理现有数据...');
  await prisma.appealMessage.deleteMany({});
  await prisma.appeal.deleteMany({});
  await prisma.readerReport.deleteMany({});
  await prisma.reviewRecord.deleteMany({});
  await prisma.issueVersion.deleteMany({});
  await prisma.issue.deleteMany({});
  await prisma.announcement.deleteMany({});
  await prisma.reviewReasonTemplate.deleteMany({});
  await prisma.user.deleteMany({});
  console.log('现有数据清理完成');

  console.log('开始初始化数据库...');

  const hashPassword = (pw: string) => bcrypt.hashSync(pw, 10);

  const admin = await prisma.user.create({
    data: {
      username: 'admin',
      passwordHash: hashPassword('admin123'),
      displayName: '平台管理员',
      role: 'ADMIN',
    },
  });

  const reviewer1 = await prisma.user.create({
    data: {
      username: 'reviewer01',
      passwordHash: hashPassword('reviewer123'),
      displayName: '审核员小林',
      role: 'REVIEWER',
    },
  });

  const reviewer2 = await prisma.user.create({
    data: {
      username: 'reviewer02',
      passwordHash: hashPassword('reviewer456'),
      displayName: '审核员老王',
      role: 'REVIEWER',
    },
  });

  const author1 = await prisma.user.create({
    data: {
      username: 'author_creative',
      passwordHash: hashPassword('creative123'),
      displayName: '星野创作社',
      role: 'AUTHOR',
    },
  });

  const author2 = await prisma.user.create({
    data: {
      username: 'author_moon',
      passwordHash: hashPassword('moon123'),
      displayName: '月光本铺',
      role: 'AUTHOR',
    },
  });

  console.log('用户创建完成');

  const reasonTemplates = [
    { category: '分级相关', reason: '年龄分级与内容不符，需调整分级' },
    { category: '分级相关', reason: '分级提示不足，缺少必要的内容警告' },
    { category: '分级相关', reason: '敏感内容未添加内容警告标签' },
    { category: '试读页', reason: '试读页含剧透未说明' },
    { category: '试读页', reason: '试读页数量超出平台限制' },
    { category: '试读页', reason: '试读页图片质量不符合要求' },
    { category: '文件问题', reason: '文件打不开或格式错误' },
    { category: '文件问题', reason: '文件体积过大，需压缩' },
    { category: '文件问题', reason: '文件加密或存在权限问题' },
    { category: '封面', reason: '封面图片模糊或尺寸不符合要求' },
    { category: '封面', reason: '封面含违规或敏感元素' },
    { category: '简介', reason: '简介内容与刊物实际内容不符' },
    { category: '简介', reason: '简介含有广告或外链' },
    { category: '标签', reason: '原作标签缺失或错误' },
    { category: '标签', reason: '标签数量过多或存在无关标签' },
    { category: '作者声明', reason: '缺少必要的作者声明（版权/同人免责等）' },
    { category: '合规', reason: '内容违反平台发行规范' },
    { category: '合规', reason: '涉嫌抄袭或版权问题' },
    { category: '其他', reason: '排版格式需调整' },
    { category: '其他', reason: '其他问题（请在修改建议中说明）' },
  ];

  const tplList = [];
  for (const tpl of reasonTemplates) {
    const created = await prisma.reviewReasonTemplate.create({ data: tpl });
    tplList.push(created);
  }
  console.log('预设审核原因创建完成');

  const trial1 = [
    'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&h=800&fit=crop',
    'https://images.unsplash.com/photo-1519682337058-a94d519337bc?w=600&h=800&fit=crop',
    'https://images.unsplash.com/photo-1492112007959-c35ae067c37b?w=600&h=800&fit=crop',
  ];
  const trial2 = [
    'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=600&h=800&fit=crop',
    'https://images.unsplash.com/photo-1535905557558-afc4877a26fc?w=600&h=800&fit=crop',
  ];
  const trial3 = [
    'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=600&h=800&fit=crop',
    'https://images.unsplash.com/photo-1470115636492-6d2b56f9146d?w=600&h=800&fit=crop',
    'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=600&h=800&fit=crop',
    'https://images.unsplash.com/photo-1502810365585-3fc28957b90b?w=600&h=800&fit=crop',
  ];
  const trial4 = ['https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=600&h=800&fit=crop'];
  const trial5 = [
    'https://images.unsplash.com/photo-1513001900722-370f803f498d?w=600&h=800&fit=crop',
    'https://images.unsplash.com/photo-1476275466078-4007374efbbe?w=600&h=800&fit=crop',
  ];

  const issue1 = await prisma.issue.create({
    data: {
      title: '夏夜星河 · 原作衍生短篇集',
      coverImage: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=600&h=800&fit=crop',
      synopsis: '这是一部基于知名原作的同人短篇集，收录了作者在过去一年中创作的五个独立故事。故事围绕原作角色的成长、羁绊与未被讲述的日常展开，既有温馨治愈的片段，也有令人心碎的分别。适合喜欢原作、希望看到更多角色互动的读者。',
      trialPages: toJSON(trial1),
      authorStatement: '本作品为同人创作，所有角色版权归原作者所有。本作不含任何商业用途，仅作同好交流使用。内容纯属虚构，请勿代入现实。',
      ageRating: 'TEENS',
      originalWorkTags: toJSON(['夏夜星河', '原作A', '星河系列']),
      contentWarnings: toJSON(['轻微暴力描写', '情感描写']),
      fileUrl: 'https://example.com/files/issue1_v1.pdf',
      status: 'PENDING',
      reviewType: 'NEW_SUBMISSION',
      priority: 'URGENT',
      authorId: author1.id,
      assigneeId: reviewer1.id,
      version: 1,
    },
  });

  const issue2 = await prisma.issue.create({
    data: {
      title: '月影往事 · 前传漫画',
      coverImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&h=800&fit=crop',
      synopsis: '讲述正传十年前的故事，揭秘主角背后不为人知的过去。共8话，含大量主线伏笔补完。',
      trialPages: toJSON(trial2),
      authorStatement: '同人作品，非官方。版权声明见内页。',
      ageRating: 'MATURE',
      originalWorkTags: toJSON(['月影往事']),
      contentWarnings: toJSON([]),
      fileUrl: 'https://example.com/files/issue2_v1.pdf',
      status: 'PENDING',
      reviewType: 'RESUBMISSION',
      priority: 'HIGH',
      authorId: author2.id,
      assigneeId: reviewer2.id,
      version: 2,
    },
  });

  const issue3 = await prisma.issue.create({
    data: {
      title: '黎明之诗 · A5全彩插图本',
      coverImage: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=600&h=800&fit=crop',
      synopsis: '收录20张全新绘制的全彩插图，附作者创作手记和短篇文字。',
      trialPages: toJSON(trial3),
      authorStatement: '本作品为个人同人创作，所有角色归属原公司。',
      ageRating: 'GENERAL',
      originalWorkTags: toJSON(['黎明之诗', '游戏衍生']),
      contentWarnings: toJSON(['无']),
      fileUrl: 'https://example.com/files/issue3_v1.pdf',
      status: 'REPORTED',
      reviewType: 'REPORT',
      priority: 'HIGH',
      authorId: author1.id,
      assigneeId: reviewer1.id,
      reportReason: '多名读者反映试读页含重大剧情剧透，但未标注剧透警告',
      reportCount: 8,
      version: 1,
    },
  });

  const issue4 = await prisma.issue.create({
    data: {
      title: '风之旅人 · 同人志',
      coverImage: 'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=600&h=800&fit=crop',
      synopsis: '风之旅人的世界，两位旅人相遇的故事。全一册，B5开本。',
      trialPages: toJSON(trial4),
      authorStatement: '同人创作，仅供交流。',
      ageRating: 'GENERAL',
      originalWorkTags: toJSON(['风之旅人', '游戏衍生']),
      contentWarnings: toJSON(['无']),
      fileUrl: 'https://example.com/files/issue4_v1.pdf',
      status: 'APPROVED',
      reviewType: 'NEW_SUBMISSION',
      priority: 'NORMAL',
      authorId: author2.id,
      version: 1,
    },
  });

  const issue5 = await prisma.issue.create({
    data: {
      title: '深渊回响 · 暗黑向同人本',
      coverImage: 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=600&h=800&fit=crop',
      synopsis: '暗黑向平行世界设定，含有较多冲突与描写。请谨慎阅读。',
      trialPages: toJSON(trial5),
      authorStatement: '本作含暗黑描写，不适者请勿阅读。同人作品非官方。',
      ageRating: 'ADULT',
      originalWorkTags: toJSON(['深渊系列', '原作B']),
      contentWarnings: toJSON(['暗黑描写', '心理描写']),
      fileUrl: 'https://example.com/files/issue5_v1.pdf',
      status: 'NEEDS_REVISION',
      reviewType: 'NEW_SUBMISSION',
      priority: 'NORMAL',
      authorId: author1.id,
      version: 1,
    },
  });

  console.log('刊物数据创建完成');

  await prisma.issueVersion.createMany({
    data: [
      {
        issueId: issue5.id, version: 1, title: issue5.title, coverImage: issue5.coverImage,
        synopsis: issue5.synopsis, trialPages: issue5.trialPages, authorStatement: issue5.authorStatement,
        ageRating: issue5.ageRating, originalWorkTags: issue5.originalWorkTags,
        contentWarnings: issue5.contentWarnings, fileUrl: issue5.fileUrl,
        changeSummary: '初次提交'
      },
      {
        issueId: issue2.id, version: 1, title: issue2.title, coverImage: issue2.coverImage,
        synopsis: '第一版简介，内容较为简略', trialPages: toJSON(trial2.slice(0, 1)),
        authorStatement: '无声明', ageRating: 'TEENS',
        originalWorkTags: toJSON(['月影']), contentWarnings: toJSON([]), fileUrl: 'https://example.com/files/issue2_v0.pdf',
        changeSummary: '第一版'
      },
      {
        issueId: issue2.id, version: 2, title: issue2.title, coverImage: issue2.coverImage,
        synopsis: issue2.synopsis, trialPages: issue2.trialPages, authorStatement: issue2.authorStatement,
        ageRating: issue2.ageRating, originalWorkTags: issue2.originalWorkTags,
        contentWarnings: issue2.contentWarnings, fileUrl: issue2.fileUrl,
        changeSummary: '根据审核意见调整分级，补充声明和试读页'
      },
    ],
  });

  const review1 = await prisma.reviewRecord.create({
    data: {
      issueId: issue5.id,
      reviewerId: reviewer1.id,
      overallResult: 'FAIL',
      coverCheck: 'PASS',
      synopsisCheck: 'PASS',
      trialPagesCheck: 'PASS',
      statementCheck: 'PASS',
      ageRatingCheck: 'FAIL',
      tagsCheck: 'PASS',
      warningsCheck: 'FAIL',
      selectedReasons: toJSON(['分级提示不足', '敏感内容未添加内容警告标签']),
      reasonMappings: toJSONObj({
        ageRatingCheck: ['分级提示不足'],
        warningsCheck: ['敏感内容未添加内容警告标签'],
      }),
      reviewNote: '整体质量不错，但分级和内容警告需要强化。当前标记为ADULT但警告内容不够具体，建议增加更多说明。',
      suggestionToAuthor: '您好，感谢投稿！本作分级为ADULT，但内容警告仅写了"暗黑描写"和"心理描写"，建议根据实际内容补充更具体的警告项，例如"血腥描写"、"角色死亡描写"等，以便读者做出选择。修改后可重新提交审核。',
    },
  });

  const review2 = await prisma.reviewRecord.create({
    data: {
      issueId: issue2.id,
      reviewerId: reviewer2.id,
      overallResult: 'FAIL',
      coverCheck: 'PASS',
      synopsisCheck: 'FAIL',
      trialPagesCheck: 'PASS',
      statementCheck: 'FAIL',
      ageRatingCheck: 'FAIL',
      tagsCheck: 'FAIL',
      warningsCheck: 'PASS',
      selectedReasons: toJSON(['缺少必要的作者声明（版权/同人免责等）', '原作标签缺失或错误', '年龄分级与内容不符，需调整分级', '简介内容与刊物实际内容不符']),
      reasonMappings: toJSONObj({
        synopsisCheck: ['简介内容与刊物实际内容不符'],
        statementCheck: ['缺少必要的作者声明（版权/同人免责等）'],
        ageRatingCheck: ['年龄分级与内容不符，需调整分级'],
        tagsCheck: ['原作标签缺失或错误'],
      }),
      reviewNote: '多方面需要调整，已逐项标记。',
      suggestionToAuthor: '本版本有多处需修改：1) 原作标签过于简略，请补充完整；2) 根据内页内容建议调整分级为MATURE；3) 请补充完整的版权声明；4) 简介可稍微详细一些。修改后重新提交即可。',
    },
  });

  console.log('审核记录创建完成');

  await prisma.readerReport.createMany({
    data: [
      { issueId: issue3.id, reporterName: '读者A', reason: '试读页剧透', details: '第3、4张试读页直接剧透了正篇的关键结局，但刊物上没有任何剧透警告，影响了阅读体验。', contact: 'reader_a@example.com', status: 'PENDING' },
      { issueId: issue3.id, reporterName: '匿名读者', reason: '试读页剧透', details: '希望平台要求作者标注剧透警告，这样被剧透真的很难受。', status: 'PENDING' },
    ],
  });

  const appeal1 = await prisma.appeal.create({
    data: {
      issueId: issue5.id,
      appellantId: author1.id,
      assigneeId: reviewer1.id,
      linkedReviewId: review1.id,
      status: 'UNDER_REVIEW',
      title: '关于内容警告项的补充说明',
      description: '审核员您好！关于上次审核提出的内容警告问题，我们已在新版中补充了警告项，并调整了部分描写。希望能重新审核，谢谢！',
      supplementaryFiles: toJSON(['https://example.com/files/issue5_supplement.pdf']),
      versionBefore: 1,
      versionAfter: null,
    },
  });

  const appeal2 = await prisma.appeal.create({
    data: {
      issueId: issue2.id,
      appellantId: author2.id,
      assigneeId: reviewer2.id,
      linkedReviewId: review2.id,
      status: 'PENDING',
      title: '分级标注申诉与补充材料',
      description: '您好，关于上次审核提出的分级问题，我们认为当前分级标注是合理的，附上详细的内容分析说明供参考。',
      supplementaryFiles: toJSON(['https://example.com/files/issue2_analysis.pdf']),
      versionBefore: 1,
      versionAfter: 2,
    },
  });

  await prisma.appealMessage.createMany({
    data: [
      {
        appealId: appeal1.id, senderId: author1.id,
        content: '您好，我们根据上次的审核建议补充了具体的内容警告，并对部分描写做了调整。附件是调整说明和修改后的完整警告清单。',
        isInternal: false,
        messageType: 'REPLY',
      },
      {
        appealId: appeal1.id, senderId: reviewer1.id,
        content: '状态变为：处理中',
        isInternal: false,
        messageType: 'SYSTEM',
      },
      {
        appealId: appeal1.id, senderId: reviewer1.id,
        content: '收到申诉，正在查看补充材料和修改说明。请稍候。',
        isInternal: false,
        messageType: 'REPLY',
      },
      {
        appealId: appeal1.id, senderId: reviewer1.id,
        content: '申诉已分配给：审核员小林',
        isInternal: false,
        messageType: 'SYSTEM',
      },
      {
        appealId: appeal1.id, senderId: reviewer1.id,
        content: '内部备注：补充材料齐全，修改较为到位，建议审核通过。',
        isInternal: true,
        messageType: 'INTERNAL_NOTE',
      },
      {
        appealId: appeal2.id, senderId: author2.id,
        content: '您好，附上详细的分级依据和内容分析，请重新审核。',
        isInternal: false,
        messageType: 'REPLY',
      },
    ],
  });

  await prisma.announcement.createMany({
    data: [
      {
        title: '【重要】同人电子刊发行规范 v2.3 修订公告',
        content: `## 一、总则\n\n同人电子刊（以下简称"刊物"）的发行需遵守国家法律法规及平台社区规范，尊重原作品版权，不得用于商业盈利。\n\n## 二、提交要求\n\n1. **封面**：清晰度不低于 72DPI，建议尺寸 1200×1600 像素\n2. **简介**：不少于 50 字，需准确描述刊物内容\n3. **试读页**：不少于 1 页，不超过 5 页；含剧透需标注【剧透注意】\n4. **作者声明**：必须包含版权声明（"同人作品，非官方"等）\n5. **年龄分级**：\n   - G级（全年龄）：无任何敏感内容\n   - T级（青少年）：轻微暴力/情感描写\n   - M级（成熟）：中度暴力/复杂主题\n   - A级（成人）：仅限成人阅读内容\n6. **原作标签**：至少 1 个，不超过 5 个；需准确对应原作\n7. **内容警告**：实际包含对应内容时必须标注\n\n## 三、审核时效\n\n- 工作日：提交后 48 小时内完成首次审核\n- 重审：修改后提交，24 小时内完成\n- 举报处理：收到举报后 72 小时内介入`,
        type: 'PLATFORM_RULES',
        isPinned: true,
        isActive: true,
        authorId: admin.id,
        createdAt: new Date('2026-06-01T10:00:00'),
      },
      {
        title: '【禁止内容】关于严禁发布内容的详细说明',
        content: `以下内容属于平台严禁发布的范围，一经发现将立即驳回并视情况限制投稿权限：\n\n1. **违反法律法规的内容**\n2. **未经授权的真人CP（Real Person Fiction）内容**\n3. **纯色情/淫秽内容**（成人分级仅限文学/艺术描写）\n4. **涉及未成年人的不适内容**\n5. **仇恨言论、歧视性内容**\n6. **宣扬暴力、自残、自杀的内容**\n7. **侵权或抄袭内容**（同人范畴内的二创除外，但需标注原作）\n8. **广告、垃圾信息、外链导流**\n\n如对禁止内容有疑问，请通过平台客服渠道咨询。`,
        type: 'PROHIBITED_CONTENT',
        isPinned: true,
        isActive: true,
        authorId: admin.id,
        createdAt: new Date('2026-06-05T14:30:00'),
      },
      {
        title: '【通知】端午节假期审核时效调整（6.22-6.24）',
        content: `各位创作者好：\n\n2026年端午节假期（6月22日至6月24日）期间，平台审核团队将安排轮流值班，审核时效有所调整：\n\n- **新刊首次审核**：72小时内完成（原48小时）\n- **修改后重审**：48小时内完成（原24小时）\n- **举报处理**：96小时内介入（原72小时）\n- **申诉处理**：假期后统一处理\n\n6月25日（周四）恢复正常审核时效。感谢大家的理解与支持！\n\n同人发行平台运营团队\n2026年6月20日`,
        type: 'REVIEW_SCHEDULE',
        isPinned: false,
        isActive: true,
        authorId: admin.id,
        validFrom: new Date('2026-06-20T00:00:00'),
        validTo: new Date('2026-06-25T23:59:59'),
        createdAt: new Date('2026-06-20T09:00:00'),
      },
      {
        title: '【更新】试读页剧透标注功能上线',
        content: `各位创作者好：\n\n近期我们收到不少读者关于试读页剧透的反馈。为改善阅读体验，平台上线了试读页逐张标注功能。\n\n创作者在提交或修改刊物时，可以对每一张试读页单独标记是否包含剧透内容。标记为"含剧透"的试读页在读者端会显示模糊遮罩和警告提示。\n\n感谢大家的配合！`,
        type: 'GENERAL',
        isPinned: false,
        isActive: true,
        authorId: reviewer1.id,
        createdAt: new Date('2026-06-15T16:00:00'),
      },
    ],
  });

  console.log('公告创建完成');
  console.log('所有数据初始化完成！');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
