<template>
  <div class="page-container">
    <el-card class="welcome-card" shadow="never">
      <div class="welcome-content">
        <div>
          <h2 class="welcome-title">欢迎回来，{{ auth.user?.displayName || '创作者' }} 👋</h2>
          <p class="welcome-subtitle">期待您的精彩作品，让我们一起创作更好的内容</p>
        </div>
        <div class="welcome-avatar">
          <el-avatar :size="64" style="background: linear-gradient(135deg,#7c6ef6,#5b4fd6)">
            {{ auth.user?.displayName?.charAt(0) || '创' }}
          </el-avatar>
        </div>
      </div>
    </el-card>

    <el-row :gutter="16" class="mb-16">
      <el-col :xs="12" :sm="6">
        <div class="stat-card">
          <div class="stat-icon pending"><el-icon :size="24"><Clock /></el-icon></div>
          <div class="stat-value" style="color:#f59e0b">{{ stats.pending || 0 }}</div>
          <div class="stat-label">待审核</div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="6">
        <div class="stat-card">
          <div class="stat-icon approved"><el-icon :size="24"><CircleCheck /></el-icon></div>
          <div class="stat-value" style="color:#10b981">{{ stats.approved || 0 }}</div>
          <div class="stat-label">已通过</div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="6">
        <div class="stat-card">
          <div class="stat-icon revision"><el-icon :size="24"><EditPen /></el-icon></div>
          <div class="stat-value" style="color:#ef4444">{{ stats.needsRevision || 0 }}</div>
          <div class="stat-label">待修改</div>
        </div>
      </el-col>
      <el-col :xs="12" :sm="6">
        <div class="stat-card">
          <div class="stat-icon total"><el-icon :size="24"><Collection /></el-icon></div>
          <div class="stat-value" style="color:#7c6ef6">{{ stats.total || 0 }}</div>
          <div class="stat-label">全部作品</div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="16">
      <el-col :md="16">
        <div class="card">
          <div class="card-title">
            <el-icon color="#7c6ef6"><Bell /></el-icon>
            规则公告
          </div>

          <el-tabs v-model="activeTab" @tab-change="handleTabChange" class="ann-tabs">
            <el-tab-pane label="全部" name="ALL" />
            <el-tab-pane label="发行规范" name="PLATFORM_RULES" />
            <el-tab-pane label="禁止内容" name="PROHIBITED_CONTENT" />
            <el-tab-pane label="审核时效" name="REVIEW_SCHEDULE" />
          </el-tabs>

          <div v-loading="annLoading">
            <div
              v-for="ann in announcements"
              :key="ann.id"
              class="ann-item"
              @click="toggleExpand(ann.id)"
            >
              <div class="ann-header">
                <div class="ann-left">
                  <el-icon v-if="ann.isPinned" color="#ef4444" :size="16"><Top /></el-icon>
                  <span class="ann-title">{{ ann.title }}</span>
                </div>
                <div class="ann-right">
                  <el-tag :type="announcementTypeTag(ann.type).type" size="small" effect="light">
                    {{ announcementTypeTag(ann.type).label }}
                  </el-tag>
                  <el-tag v-if="ann.isPinned" size="small" type="danger" effect="dark" style="margin-left:6px">置顶</el-tag>
                  <span class="ann-time">{{ formatDateTime(ann.createdAt) }}</span>
                  <el-icon :size="16" :class="{ 'rotate-180': expandedId === ann.id }"><ArrowDown /></el-icon>
                </div>
              </div>
              <div v-show="expandedId === ann.id" class="ann-content">
                <div class="md-preview" :inner-html.prop="renderMarkdown(ann.content)"></div>
              </div>
            </div>
            <el-empty v-if="!announcements.length && !annLoading" :image-size="60" description="暂无公告" />
          </div>

          <div class="pagination-wrap">
            <el-pagination
              v-model:current-page="annFilter.page"
              v-model:page-size="annFilter.pageSize"
              :page-sizes="[5, 10, 20]"
              :total="annTotal"
              layout="total, prev, pager, next"
              @size-change="loadAnnouncements"
              @current-change="loadAnnouncements"
            />
          </div>
        </div>
      </el-col>

      <el-col :md="8">
        <div class="card">
          <div class="card-title">
            <el-icon color="#3b82f6"><Clock /></el-icon>
            最近审核记录
          </div>
          <el-timeline v-loading="issuesLoading">
            <el-timeline-item
              v-for="issue in recentIssues"
              :key="issue.id"
              :timestamp="formatDateTime(issue.updatedAt)"
              :type="statusColor(issue.status)"
            >
              <div class="issue-item">
                <div class="issue-title">{{ issue.title }}</div>
                <div class="issue-meta">
                  <el-tag :type="statusTag(issue.status).type" size="small" effect="dark">
                    {{ statusTag(issue.status).label }}
                  </el-tag>
                  <span v-if="issue.reviewer" class="reviewer-info">
                    <el-icon :size="12"><User /></el-icon>
                    {{ issue.reviewer.displayName }}
                  </span>
                </div>
              </div>
            </el-timeline-item>
          </el-timeline>
          <el-empty v-if="!recentIssues.length && !issuesLoading" :image-size="60" description="暂无审核记录" />
          <div v-if="recentIssues.length" style="text-align:right;margin-top:12px">
            <el-button type="primary" plain size="small" @click="$router.push('/author/issues')">
              查看全部 <el-icon style="margin-left:2px"><ArrowRight /></el-icon>
            </el-button>
          </div>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import {
  Clock, CircleCheck, EditPen, Collection, Bell, Top, ArrowDown, ArrowRight, User,
} from '@element-plus/icons-vue';
import { marked } from 'marked';
import { useAuthStore } from '@/store/auth';
import { getMyIssues, getAnnouncementList } from '@/api';

marked.setOptions({ breaks: true, gfm: true });

const auth = useAuthStore();

const stats = reactive({ pending: 0, approved: 0, needsRevision: 0, total: 0 });

const activeTab = ref('ALL');
const expandedId = ref(null);
const annLoading = ref(false);
const announcements = ref([]);
const annTotal = ref(0);
const annFilter = reactive({
  page: 1,
  pageSize: 5,
  type: 'ALL',
});

const issuesLoading = ref(false);
const recentIssues = ref([]);

const announcementTypeTag = (t) => {
  const map = {
    PLATFORM_RULES: { type: 'primary', label: '发行规范' },
    PROHIBITED_CONTENT: { type: 'danger', label: '禁止内容' },
    REVIEW_SCHEDULE: { type: 'warning', label: '审核时效' },
    GENERAL: { type: 'info', label: '通知公告' },
  };
  return map[t] || { type: 'info', label: t };
};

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

const statusColor = (s) => {
  const map = {
    PENDING: 'warning',
    UNDER_REVIEW: 'primary',
    NEEDS_REVISION: 'danger',
    RESUBMITTED: 'warning',
    REPORTED: 'danger',
    APPROVED: 'success',
    REJECTED: 'info',
  };
  return map[s] || 'primary';
};

const formatDateTime = (t) => t ? new Date(t).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';

const renderMarkdown = (content) => {
  try {
    return marked.parse(content || '');
  } catch {
    return '';
  }
};

const toggleExpand = (id) => {
  expandedId.value = expandedId.value === id ? null : id;
};

const handleTabChange = (tab) => {
  annFilter.type = tab;
  annFilter.page = 1;
  loadAnnouncements();
};

const loadAnnouncements = async () => {
  annLoading.value = true;
  try {
    const params = { ...annFilter };
    if (params.type === 'ALL') {
      delete params.type;
    }
    const res = await getAnnouncementList(params);
    announcements.value = res.items.filter((i) => i.isActive);
    annTotal.value = res.total;
  } finally {
    annLoading.value = false;
  }
};

const loadMyIssues = async () => {
  issuesLoading.value = true;
  try {
    const res = await getMyIssues({ pageSize: 5, status: 'ALL' });
    recentIssues.value = res.items || [];

    const statusMap = {
      PENDING: 0,
      UNDER_REVIEW: 0,
      NEEDS_REVISION: 0,
      APPROVED: 0,
      RESUBMITTED: 0,
      REPORTED: 0,
      REJECTED: 0,
    };

    const allRes = await getMyIssues({ pageSize: 1000, status: 'ALL' });
    allRes.items.forEach((item) => {
      if (statusMap[item.status] !== undefined) {
        statusMap[item.status]++;
      }
    });

    stats.pending = statusMap.PENDING + statusMap.UNDER_REVIEW + statusMap.RESUBMITTED;
    stats.approved = statusMap.APPROVED;
    stats.needsRevision = statusMap.NEEDS_REVISION;
    stats.total = allRes.items.length;
  } finally {
    issuesLoading.value = false;
  }
};

onMounted(() => {
  loadAnnouncements();
  loadMyIssues();
});
</script>

<style scoped>
.welcome-card {
  margin-bottom: 16px;
  border-radius: 12px;
  background: linear-gradient(135deg, #7c6ef6 0%, #5b4fd6 100%);
  border: none;
}
.welcome-card :deep(.el-card__body) {
  padding: 24px;
}
.welcome-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.welcome-title {
  color: #fff;
  font-size: 24px;
  font-weight: 600;
  margin: 0 0 8px 0;
}
.welcome-subtitle {
  color: rgba(255, 255, 255, 0.85);
  font-size: 14px;
  margin: 0;
}

.stat-card {
  position: relative;
  padding: 20px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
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
.stat-icon.approved { background: linear-gradient(135deg, #34d399, #10b981); }
.stat-icon.revision { background: linear-gradient(135deg, #f87171, #ef4444); }
.stat-icon.total { background: linear-gradient(135deg, #7c6ef6, #5b4fd6); }
.stat-value {
  font-size: 28px;
  font-weight: 700;
  line-height: 1.2;
}
.stat-label {
  font-size: 13px;
  color: #6b7280;
  margin-top: 6px;
}

.ann-tabs {
  margin-bottom: 16px;
}
.ann-tabs :deep(.el-tabs__header) {
  margin: 0 0 16px 0;
}
.ann-tabs :deep(.el-tabs__nav-wrap::after) {
  background-color: #f0f0f0;
}
.ann-tabs :deep(.el-tabs__item) {
  padding: 0 16px;
  height: 40px;
  line-height: 40px;
  font-size: 14px;
}
.ann-tabs :deep(.el-tabs__item.is-active) {
  color: #7c6ef6;
}
.ann-tabs :deep(.el-tabs__active-bar) {
  background-color: #7c6ef6;
}

.ann-item {
  padding: 14px 16px;
  border-radius: 8px;
  margin-bottom: 8px;
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid #f0f0f0;
}
.ann-item:hover {
  background: #f8f9ff;
  border-color: #e0dcff;
}
.ann-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.ann-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}
.ann-title {
  font-size: 14px;
  font-weight: 500;
  color: #1f2937;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ann-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.ann-time {
  font-size: 12px;
  color: #9ca3af;
}
.rotate-180 {
  transform: rotate(180deg);
  transition: transform 0.3s;
}
.ann-content {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed #e5e7eb;
}

.md-preview {
  font-size: 13px;
  line-height: 1.8;
  color: #374151;
}
:deep(.md-preview h1), :deep(.md-preview h2) {
  font-size: 16px;
  margin: 12px 0 8px;
  padding-bottom: 4px;
  border-bottom: 1px solid #eee;
  color: #1f2937;
}
:deep(.md-preview h3) {
  font-size: 14px;
  margin: 10px 0 6px;
  color: #1f2937;
}
:deep(.md-preview ul), :deep(.md-preview ol) {
  padding-left: 20px;
  margin: 6px 0;
}
:deep(.md-preview li) { line-height: 1.8; }
:deep(.md-preview code) {
  background: #f0f0f0;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 12px;
  font-family: 'SF Mono', Consolas, monospace;
}
:deep(.md-preview strong) { color: #1f2937; }

.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #f0f0f0;
}

.issue-item {
  padding: 4px 0;
}
.issue-title {
  font-size: 14px;
  font-weight: 500;
  color: #1f2937;
  margin-bottom: 6px;
  line-height: 1.4;
}
.issue-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.reviewer-info {
  font-size: 12px;
  color: #6b7280;
  display: flex;
  align-items: center;
  gap: 4px;
}

:deep(.el-timeline-item__timestamp) {
  font-size: 12px;
  color: #9ca3af;
}
</style>
