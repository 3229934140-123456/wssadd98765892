<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2 class="page-title">我的作品</h2>
        <div class="page-subtitle">查看您提交的电子刊审核状态</div>
      </div>
    </div>

    <div class="filter-bar">
      <el-tabs v-model="activeTab" type="card" class="status-tabs" @tab-change="handleTabChange">
        <el-tab-pane label="全部" name="ALL">
          <span>全部</span>
          <el-badge v-if="statusCounts.ALL" :value="statusCounts.ALL" class="tab-badge" />
        </el-tab-pane>
        <el-tab-pane label="待审核" name="PENDING">
          <span>待审核</span>
          <el-badge v-if="statusCounts.PENDING" :value="statusCounts.PENDING" class="tab-badge" />
        </el-tab-pane>
        <el-tab-pane label="审核中" name="UNDER_REVIEW">
          <span>审核中</span>
          <el-badge v-if="statusCounts.UNDER_REVIEW" :value="statusCounts.UNDER_REVIEW" class="tab-badge" />
        </el-tab-pane>
        <el-tab-pane label="已通过" name="APPROVED">
          <span>已通过</span>
          <el-badge v-if="statusCounts.APPROVED" :value="statusCounts.APPROVED" class="tab-badge" />
        </el-tab-pane>
        <el-tab-pane label="待修改" name="NEEDS_REVISION">
          <span>待修改</span>
          <el-badge v-if="statusCounts.NEEDS_REVISION" :value="statusCounts.NEEDS_REVISION" class="tab-badge" />
        </el-tab-pane>
        <el-tab-pane label="已拒绝" name="REJECTED">
          <span>已拒绝</span>
          <el-badge v-if="statusCounts.REJECTED" :value="statusCounts.REJECTED" class="tab-badge" />
        </el-tab-pane>
      </el-tabs>

      <div style="margin-left:auto;display:flex;gap:10px">
        <el-input
          v-model="filter.search"
          placeholder="按标题搜索"
          :prefix-icon="Search"
          clearable
          style="width:240px"
          @clear="loadList"
          @keyup.enter="loadList"
        />
        <el-button type="primary" @click="loadList" :icon="Search">查询</el-button>
      </div>
    </div>

    <div class="card" style="padding:0;overflow:hidden">
      <el-table :data="list" stripe style="width: 100%" v-loading="loading" :header-cell-style="{ background:'#fafafa' }">
        <el-table-column label="作品" min-width="300">
          <template #default="{ row }">
            <div class="flex-row" style="gap:14px">
              <div class="issue-cover">
                <el-image :src="row.coverImage" :preview-src-list="[row.coverImage]" fit="cover" lazy />
              </div>
              <div style="flex:1;min-width:0">
                <div class="issue-title">{{ row.title }}</div>
                <div class="issue-meta">
                  <el-tag size="small" type="info" effect="plain">v{{ row.version }}</el-tag>
                  <span class="meta-divider">·</span>
                  <span style="color:#6b7280">{{ formatDate(row.createdAt) }} 提交</span>
                </div>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="110" align="center">
          <template #default="{ row }">
            <el-tag :type="statusTag(row.status).type" effect="dark">
              {{ statusTag(row.status).label }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="优先级" width="110" align="center">
          <template #default="{ row }">
            <el-tag :type="priorityTag(row.priority).type" effect="light">
              {{ priorityTag(row.priority).label }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="当前审核员" width="140" align="center">
          <template #default="{ row }">
            <div v-if="row.assignee" style="display:flex;align-items:center;justify-content:center;gap:6px">
              <el-avatar :size="24" style="background:#7c6ef6">{{ row.assignee.displayName?.[0] }}</el-avatar>
              <span>{{ row.assignee.displayName }}</span>
            </div>
            <span v-else style="color:#9ca3af;font-size:12px">暂未分配</span>
          </template>
        </el-table-column>

        <el-table-column label="最近审核时间" width="170" align="center">
          <template #default="{ row }">
            <div style="font-size:12px">{{ formatDateTime(row.updatedAt) }}</div>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="120" align="center" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="viewDetail(row.id)" :icon="View">
              查看详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div style="padding:16px;display:flex;justify-content:flex-end;border-top:1px solid #f0f0f0;background:#fafafa">
        <el-pagination
          v-model:current-page="filter.page"
          v-model:page-size="filter.pageSize"
          :page-sizes="[10, 20, 50]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="loadList"
          @current-change="loadList"
        />
      </div>
    </div>

    <el-dialog
      v-model="detailVisible"
      title="作品详情"
      width="800px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <div v-loading="detailLoading" v-if="detail">
        <div class="detail-header">
          <div class="flex-row" style="gap:20px;align-items:flex-start">
            <el-image
              :src="detail.coverImage"
              :preview-src-list="[detail.coverImage]"
              class="cover-big"
              fit="cover"
            />
            <div style="flex:1;min-width:0">
              <div class="flex-between mb-12">
                <h3 class="detail-title">{{ detail.title }}</h3>
                <div class="flex-row" style="gap:8px;flex-wrap:wrap">
                  <el-tag :type="statusTag(detail.status).type" effect="dark" size="large">
                    {{ statusTag(detail.status).label }}
                  </el-tag>
                  <el-tag :type="priorityTag(detail.priority).type" effect="light" size="large">
                    {{ priorityTag(detail.priority).label }}
                  </el-tag>
                  <el-tag size="large" type="info" effect="plain">v{{ detail.version }}</el-tag>
                </div>
              </div>

              <div class="info-grid">
                <div class="info-item">
                  <span class="info-label">提交时间</span>
                  <span class="info-value">{{ formatDateTime(detail.createdAt) }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">最后更新</span>
                  <span class="info-value">{{ formatDateTime(detail.updatedAt) }}</span>
                </div>
                <div class="info-item" v-if="detail.assignee">
                  <span class="info-label">当前审核员</span>
                  <span class="info-value" style="display:flex;align-items:center;gap:6px">
                    <el-avatar :size="20" style="background:#7c6ef6">{{ detail.assignee.displayName?.[0] }}</el-avatar>
                    {{ detail.assignee.displayName }}
                  </span>
                </div>
                <div class="info-item">
                  <span class="info-label">年龄分级</span>
                  <span class="info-value">
                    <el-tag :type="ageTag(detail.ageRating).type" effect="light">
                      {{ ageTag(detail.ageRating).label }}
                    </el-tag>
                  </span>
                </div>
              </div>

              <div class="mt-16">
                <div class="info-label mb-8">作品简介</div>
                <div class="synopsis-box">{{ detail.synopsis }}</div>
              </div>
            </div>
          </div>
        </div>

        <div v-if="detail.reviewRecords && detail.reviewRecords.length > 0" class="mt-20">
          <div class="section-title">
            <el-icon color="#3b82f6"><Document /></el-icon>
            审核历史记录（共 {{ detail.reviewRecords.length }} 次）
          </div>
          <el-timeline>
            <el-timeline-item
              v-for="r in detail.reviewRecords"
              :key="r.id"
              :timestamp="formatDateTime(r.reviewedAt)"
              :type="r.overallResult === 'PASS' ? 'success' : r.overallResult === 'FAIL' ? 'danger' : 'warning'"
              :hollow="true"
            >
              <div class="history-card">
                <div class="flex-between mb-8">
                  <div class="flex-row">
                    <el-avatar :size="28" style="background:#7c6ef6">{{ r.reviewer?.displayName?.[0] }}</el-avatar>
                    <span style="font-weight:600">{{ r.reviewer?.displayName }}</span>
                    <el-tag size="small" :type="r.overallResult === 'PASS' ? 'success' : 'danger'" effect="light">
                      {{ r.overallResult === 'PASS' ? '审核通过' : '要求修改' }}
                    </el-tag>
                  </div>
                </div>
                <div v-if="r.selectedReasons && r.selectedReasons.length" class="mb-8">
                  <div class="info-label">问题原因：</div>
                  <div class="tag-group mt-8">
                    <el-tag v-for="s in r.selectedReasons" :key="s" size="small" type="danger" effect="plain">{{ s }}</el-tag>
                  </div>
                </div>
                <div v-if="r.reviewNote" class="mb-8">
                  <div class="info-label">审核备注：</div>
                  <div class="content-text mt-8">{{ r.reviewNote }}</div>
                </div>
                <div v-if="r.suggestionToAuthor">
                  <div class="info-label">给作者的修改建议：</div>
                  <div class="suggestion-box mt-8">
                    <el-icon><ChatDotRound /></el-icon>
                    <div>{{ r.suggestionToAuthor }}</div>
                  </div>
                </div>
              </div>
            </el-timeline-item>
          </el-timeline>
        </div>

        <div v-else class="empty-state">
          <el-empty description="暂无审核记录" />
        </div>
      </div>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button v-if="detail && detail.status === 'NEEDS_REVISION'" type="primary" @click="handleRevise">
          <el-icon><Edit /></el-icon>
          修改后重新提交
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { Search, View, Document, ChatDotRound, Edit } from '@element-plus/icons-vue';
import { getMyIssues, getIssueDetail } from '@/api';
import { ElMessage } from 'element-plus';

const loading = ref(false);
const list = ref([]);
const total = ref(0);
const statusCounts = ref({});
const activeTab = ref('ALL');

const filter = reactive({
  page: 1,
  pageSize: 10,
  status: 'ALL',
  search: '',
});

const detailVisible = ref(false);
const detailLoading = ref(false);
const detail = ref(null);

const statusTag = (s) => {
  const map = {
    PENDING: { type: 'warning', label: '待审核' },
    UNDER_REVIEW: { type: 'primary', label: '审核中' },
    APPROVED: { type: 'success', label: '已通过' },
    NEEDS_REVISION: { type: 'danger', label: '待修改' },
    REJECTED: { type: 'info', label: '已拒绝' },
    RESUBMITTED: { type: 'warning', label: '已重审' },
  };
  return map[s] || { type: 'info', label: s };
};

const priorityTag = (p) => {
  const map = {
    NORMAL: { type: 'info', label: '普通' },
    HIGH: { type: 'warning', label: '高' },
    URGENT: { type: 'danger', label: '紧急' },
  };
  return map[p] || { type: 'info', label: p };
};

const ageTag = (a) => {
  const map = {
    GENERAL: { type: 'success', label: 'G · 全年龄' },
    TEENS: { type: 'primary', label: 'T · 青少年' },
    MATURE: { type: 'warning', label: 'M · 成熟' },
    ADULT: { type: 'danger', label: 'A · 成人' },
  };
  return map[a] || { type: 'info', label: a };
};

const formatDate = (t) => t ? new Date(t).toLocaleDateString('zh-CN') : '';
const formatDateTime = (t) => t ? new Date(t).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';

const handleTabChange = (tab) => {
  filter.status = tab;
  filter.page = 1;
  loadList();
};

const loadList = async () => {
  loading.value = true;
  try {
    const params = {
      page: filter.page,
      pageSize: filter.pageSize,
      search: filter.search,
    };
    if (filter.status !== 'ALL') {
      params.status = filter.status;
    }
    const res = await getMyIssues(params);
    list.value = res.items;
    total.value = res.total;
    statusCounts.value = res.statusCounts || {};
  } finally {
    loading.value = false;
  }
};

const viewDetail = async (id) => {
  detailLoading.value = true;
  detailVisible.value = true;
  try {
    detail.value = await getIssueDetail(id);
  } finally {
    detailLoading.value = false;
  }
};

const handleRevise = () => {
  ElMessage.info('跳转到修改页面功能待开发');
};

onMounted(loadList);
</script>

<style scoped>
.status-tabs {
  --el-tabs-header-height: 44px;
}
.status-tabs :deep(.el-tabs__item) {
  height: 44px;
  padding: 0 20px;
  font-size: 14px;
}
.status-tabs :deep(.el-tabs__item.is-active) {
  color: #7c6ef6;
}
.status-tabs :deep(.el-tabs__active-bar) {
  background-color: #7c6ef6;
}
.tab-badge {
  margin-left: 6px;
  --el-badge-height: 18px;
  --el-badge-padding: 0 6px;
}
.tab-badge :deep(.el-badge__content) {
  font-size: 12px;
}

.issue-cover {
  width: 64px;
  height: 84px;
  border-radius: 8px;
  overflow: hidden;
  position: relative;
  flex-shrink: 0;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}
.issue-cover :deep(.el-image) {
  width: 100%;
  height: 100%;
}

.issue-title {
  font-size: 15px;
  font-weight: 600;
  color: #1f2937;
  line-height: 1.4;
}
.issue-meta {
  font-size: 12px;
  color: #6b7280;
  margin-top: 6px;
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.meta-divider {
  color: #d1d5db;
}

.cover-big {
  width: 160px;
  height: 214px;
  border-radius: 12px;
  overflow: hidden;
  flex-shrink: 0;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}

.detail-title {
  font-size: 22px;
  font-weight: 700;
  margin: 0;
  color: #1f2937;
  line-height: 1.3;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px 20px;
  margin-top: 16px;
}
.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.info-label {
  font-size: 12px;
  color: #6b7280;
  font-weight: 500;
}
.info-value {
  font-size: 14px;
  color: #1f2937;
  display: flex;
  align-items: center;
  gap: 4px;
}

.synopsis-box {
  padding: 14px 16px;
  background: #f9fafb;
  border-radius: 8px;
  line-height: 1.8;
  color: #374151;
  font-size: 14px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.history-card {
  padding: 12px;
  background: #fafafa;
  border-radius: 8px;
  font-size: 13px;
}

.suggestion-box {
  padding: 12px 14px;
  background: #f0f9ff;
  border-left: 3px solid #0ea5e9;
  border-radius: 0 8px 8px 0;
  line-height: 1.7;
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.content-text {
  padding: 14px 16px;
  background: #f9fafb;
  border-radius: 8px;
  line-height: 1.8;
  color: #374151;
  font-size: 14px;
}

.mt-8 {
  margin-top: 8px;
}
.mt-12 {
  margin-top: 12px;
}
.mt-16 {
  margin-top: 16px;
}
.mt-20 {
  margin-top: 20px;
}
.mb-8 {
  margin-bottom: 8px;
}
.mb-12 {
  margin-bottom: 12px;
}
.mb-16 {
  margin-bottom: 16px;
}

.flex-row {
  display: flex;
  align-items: center;
}
.flex-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.tag-group {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.empty-state {
  padding: 40px 0;
}

.page-container {
  padding: 24px;
  min-height: 100%;
  background: #f5f7fa;
}

.page-header {
  margin-bottom: 20px;
}

.page-title {
  font-size: 24px;
  font-weight: 700;
  color: #1f2937;
  margin: 0 0 4px 0;
}

.page-subtitle {
  font-size: 14px;
  color: #6b7280;
}

.filter-bar {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.card {
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}
</style>
