<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2 class="page-title">工作台</h2>
        <div class="page-subtitle">今日审核概览 & 快捷入口</div>
      </div>
      <div class="flex-row">
        <el-tag type="info" effect="plain" round>{{ todayStr }}</el-tag>
      </div>
    </div>

    <el-row :gutter="16" class="mb-16">
      <el-col :xs="12" :sm="8" :md="6">
        <div class="stat-card">
          <div class="stat-icon pending"><el-icon :size="24"><Clock /></el-icon></div>
          <div class="stat-value" style="color:#f59e0b">{{ stats.pending || 0 }}</div>
          <div class="stat-label">待处理 (含重审/举报)</div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="8" :md="6">
        <div class="stat-card">
          <div class="stat-icon today"><el-icon :size="24"><CircleCheck /></el-icon></div>
          <div class="stat-value" style="color:#10b981">{{ stats.todayReviewed || 0 }}</div>
          <div class="stat-label">今日已审核</div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="8" :md="6">
        <div class="stat-card">
          <div class="stat-icon week"><el-icon :size="24"><TrendCharts /></el-icon></div>
          <div class="stat-value" style="color:#3b82f6">{{ stats.weeklyReviewed || 0 }}</div>
          <div class="stat-label">本周审核总数</div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="8" :md="6">
        <div class="stat-card">
          <div class="stat-icon report"><el-icon :size="24"><Warning /></el-icon></div>
          <div class="stat-value" style="color:#ef4444">{{ stats.reported || 0 }}</div>
          <div class="stat-label">读者举报待处理</div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="16">
      <el-col :md="14">
        <div class="card">
          <div class="card-title">
            <el-icon color="#7c6ef6"><List /></el-icon>
            最近待处理
            <el-tag size="small" type="warning" effect="light" style="margin-left:auto">
              共 {{ recentPending.length }} 条
            </el-tag>
          </div>

          <el-table :data="recentPending" stripe style="width: 100%" :header-cell-style="{ background:'#fafafa' }">
            <el-table-column label="刊物" min-width="220">
              <template #default="{ row }">
                <div class="flex-row">
                  <el-image :src="row.coverImage" :preview-src-list="[row.coverImage]" style="width:40px;height:52px;border-radius:6px;overflow:hidden" fit="cover" />
                  <div>
                    <div style="font-weight:500">{{ row.title }}</div>
                    <div style="font-size:12px;color:#6b7280;margin-top:2px">
                      <el-icon :size="12"><User /></el-icon> {{ row.author?.displayName }}
                    </div>
                  </div>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="类型" width="110" align="center">
              <template #default="{ row }">
                <el-tag :type="reviewTypeTag(row.reviewType).type" size="small" effect="light">
                  {{ reviewTypeTag(row.reviewType).label }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="120" align="center">
              <template #default="{ row }">
                <el-tag :type="statusTag(row.status).type" size="small">
                  {{ statusTag(row.status).label }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="更新时间" width="160" align="center">
              <template #default="{ row }">
                <span style="font-size:12px;color:#6b7280">{{ formatTime(row.updatedAt) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="90" align="center" fixed="right">
              <template #default="{ row }">
                <el-button type="primary" link size="small" @click="$router.push('/reviews/' + row.id)">
                  审核
                </el-button>
              </template>
            </el-table-column>
          </el-table>

          <div style="text-align:right;margin-top:12px">
            <el-button type="primary" plain size="small" @click="$router.push('/reviews')">
              查看全部 <el-icon style="margin-left:2px"><ArrowRight /></el-icon>
            </el-button>
          </div>
        </div>
      </el-col>

      <el-col :md="10">
        <div class="card" style="margin-bottom:16px">
          <div class="card-title">
            <el-icon color="#f59e0b"><ChatDotRound /></el-icon>
            申诉处理
            <el-button link size="small" style="margin-left:auto" @click="$router.push('/appeals')">全部</el-button>
          </div>
          <el-table :data="recentAppeals" stripe :header-cell-style="{ background:'#fafafa' }">
            <el-table-column prop="title" label="申诉主题" min-width="160" show-overflow-tooltip />
            <el-table-column label="状态" width="90" align="center">
              <template #default="{ row }">
                <el-tag size="small" :type="appealStatusType(row.status)">{{ appealStatusLabel(row.status) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="70" align="center">
              <template #default="{ row }">
                <el-button type="primary" link size="small" @click="$router.push('/appeals/' + row.id)">处理</el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-if="!recentAppeals.length" :image-size="60" description="暂无申诉" />
        </div>

        <div class="card">
          <div class="card-title">
            <el-icon color="#3b82f6"><Bell /></el-icon>
            最新公告
            <el-button link size="small" style="margin-left:auto" @click="$router.push('/announcements')">管理</el-button>
          </div>
          <div v-for="a in recentAnnouncements" :key="a.id" class="ann-item" @click="$router.push('/announcements')">
            <div class="flex-row" style="align-items:flex-start;gap:10px">
              <el-tag size="small" :type="announcementTypeTag(a.type).type" effect="light">
                {{ announcementTypeTag(a.type).label }}
              </el-tag>
              <el-tag v-if="a.isPinned" size="small" type="danger" effect="dark">置顶</el-tag>
            </div>
            <div class="ann-title" style="margin-top:6px">{{ a.title }}</div>
            <div style="font-size:11px;color:#9ca3af;margin-top:4px">
              {{ formatTime(a.createdAt) }} · {{ a.author?.displayName }}
            </div>
          </div>
          <el-empty v-if="!recentAnnouncements.length" :image-size="60" description="暂无公告" />
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue';
import {
  Clock, CircleCheck, TrendCharts, Warning, List, ArrowRight, Bell, ChatDotRound, User,
} from '@element-plus/icons-vue';
import { getIssueStats, getIssueList, getAppealList, getAnnouncementList } from '@/api';

const stats = reactive({ pending: 0, todayReviewed: 0, weeklyReviewed: 0, reported: 0, needsRevision: 0 });
const recentPending = ref([]);
const recentAppeals = ref([]);
const recentAnnouncements = ref([]);

const todayStr = new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });

const statusTag = (s) => {
  const map = {
    PENDING: { type: 'warning', label: '待审核' },
    UNDER_REVIEW: { type: 'primary', label: '审核中' },
    NEEDS_REVISION: { type: 'danger', label: '待修改' },
    RESUBMITTED: { type: 'warning', label: '已重审' },
    REPORTED: { type: 'danger', label: '被举报' },
    APPROVED: { type: 'success', label: '已通过' },
    REJECTED: { type: 'info', label: '已驳回' },
  };
  return map[s] || { type: 'info', label: s };
};
const reviewTypeTag = (t) => {
  const map = {
    NEW_SUBMISSION: { type: 'success', label: '新刊投稿' },
    RESUBMISSION: { type: 'primary', label: '修改重审' },
    REPORT: { type: 'danger', label: '读者举报' },
  };
  return map[t] || { type: 'info', label: t };
};
const appealStatusLabel = (s) => ({ PENDING: '待处理', UNDER_REVIEW: '处理中', APPROVED: '通过', REJECTED: '驳回', CLOSED: '已关闭' }[s] || s);
const appealStatusType = (s) => ({ PENDING: 'warning', UNDER_REVIEW: 'primary', APPROVED: 'success', REJECTED: 'danger', CLOSED: 'info' }[s] || '');
const announcementTypeTag = (t) => {
  const map = {
    PLATFORM_RULES: { type: 'primary', label: '平台规范' },
    PROHIBITED_CONTENT: { type: 'danger', label: '禁止内容' },
    REVIEW_SCHEDULE: { type: 'warning', label: '审核时效' },
    GENERAL: { type: 'info', label: '通知公告' },
  };
  return map[t] || { type: 'info', label: t };
};

const formatTime = (t) => t ? new Date(t).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';

onMounted(async () => {
  try {
    const [s, issues, appeals, anns] = await Promise.all([
      getIssueStats(),
      getIssueList({ pageSize: 8, status: 'ALL' }),
      getAppealList({ pageSize: 5, status: 'ALL' }),
      getAnnouncementList({ pageSize: 3 }),
    ]);
    Object.assign(stats, s);
    const pendingStatus = ['PENDING', 'UNDER_REVIEW', 'NEEDS_REVISION', 'RESUBMITTED', 'REPORTED'];
    recentPending.value = issues.items.filter((i) => pendingStatus.includes(i.status)).slice(0, 8);
    recentAppeals.value = appeals.items.filter((a) => ['PENDING', 'UNDER_REVIEW'].includes(a.status));
    recentAnnouncements.value = anns.items;
  } catch (e) {
    console.error(e);
  }
});
</script>

<style scoped>
.stat-card {
  position: relative;
  padding: 20px;
}
.stat-icon {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}
.stat-icon.pending { background: linear-gradient(135deg, #fbbf24, #f59e0b); }
.stat-icon.today { background: linear-gradient(135deg, #34d399, #10b981); }
.stat-icon.week { background: linear-gradient(135deg, #60a5fa, #3b82f6); }
.stat-icon.report { background: linear-gradient(135deg, #f87171, #ef4444); }

.ann-item {
  padding: 12px;
  border-radius: 8px;
  margin-bottom: 8px;
  cursor: pointer;
  transition: background 0.2s;
}
.ann-item:hover { background: #f8f9ff; }
.ann-title {
  font-size: 14px;
  font-weight: 500;
  color: #1f2937;
  line-height: 1.5;
}
</style>
