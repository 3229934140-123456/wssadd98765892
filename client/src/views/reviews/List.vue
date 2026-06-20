<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2 class="page-title">待审列表</h2>
        <div class="page-subtitle">按类型和状态筛选待审核的电子刊</div>
      </div>
    </div>

    <el-row :gutter="12" class="mb-16">
      <el-col v-for="tab in typeTabs" :key="tab.key" :span="6" :xs="12">
        <div class="type-tab" :class="{ active: filter.reviewType === tab.key }" @click="filter.reviewType = tab.key; loadList()">
          <div class="tab-icon" :style="{ background: tab.color }">
            <el-icon :size="20" color="#fff"><component :is="tab.icon" /></el-icon>
          </div>
          <div class="tab-meta">
            <div class="tab-label">{{ tab.label }}</div>
            <div class="tab-count">{{ typeCounts[tab.key] || 0 }}</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <div class="filter-bar">
      <el-radio-group v-model="filter.status" @change="loadList()">
        <el-radio-button value="ALL">全部</el-radio-button>
        <el-radio-button value="PENDING">
          <el-icon style="vertical-align:-2px;margin-right:2px"><Clock /></el-icon>待审核
          <el-badge v-if="statusCounts.PENDING" :value="statusCounts.PENDING" class="inline-badge" />
        </el-radio-button>
        <el-radio-button value="UNDER_REVIEW">审核中</el-radio-button>
        <el-radio-button value="RESUBMITTED">
          已重审
          <el-badge v-if="statusCounts.RESUBMITTED" :value="statusCounts.RESUBMITTED" class="inline-badge" type="primary" />
        </el-radio-button>
        <el-radio-button value="REPORTED">
          <el-icon style="vertical-align:-2px;margin-right:2px"><Warning /></el-icon>举报
          <el-badge v-if="statusCounts.REPORTED" :value="statusCounts.REPORTED" class="inline-badge" type="danger" />
        </el-radio-button>
        <el-radio-button value="NEEDS_REVISION">待修改</el-radio-button>
        <el-radio-button value="APPROVED">已通过</el-radio-button>
      </el-radio-group>

      <div style="margin-left:auto;display:flex;gap:10px">
        <el-input
          v-model="filter.search"
          placeholder="搜索刊物名称/作者"
          :prefix-icon="Search"
          clearable
          style="width:240px"
          @clear="loadList()"
          @keyup.enter="loadList()"
        />
        <el-button type="primary" @click="loadList()" :icon="Search">查询</el-button>
      </div>
    </div>

    <div class="card" style="padding:0;overflow:hidden">
      <el-table :data="list" stripe style="width: 100%" v-loading="loading" :header-cell-style="{ background:'#fafafa' }">
        <el-table-column label="刊物" min-width="300">
          <template #default="{ row }">
            <div class="flex-row" style="gap:14px">
              <div class="issue-cover">
                <el-image :src="row.coverImage" :preview-src-list="[row.coverImage]" fit="cover" lazy />
                <div v-if="row.reviewType === 'REPORT'" class="cover-badge report">举报</div>
                <div v-else-if="row.reviewType === 'RESUBMISSION'" class="cover-badge resubmit">重审</div>
                <div v-else class="cover-badge new">新</div>
              </div>
              <div style="flex:1;min-width:0">
                <div class="issue-title">{{ row.title }}</div>
                <div class="issue-meta">
                  <el-tag :type="ageTag(row.ageRating).type" size="small" effect="plain">
                    {{ ageTag(row.ageRating).label }}
                  </el-tag>
                  <span class="meta-divider">·</span>
                  <span>版本 v{{ row.version }}</span>
                  <span class="meta-divider">·</span>
                  <span style="color:#6b7280">{{ formatDate(row.createdAt) }} 提交</span>
                </div>
                <div class="issue-author">
                  <el-icon :size="12" color="#9ca3af"><User /></el-icon>
                  <span>{{ row.author?.displayName }}</span>
                  <span style="color:#9ca3af;margin-left:6px">@{{ row.author?.username }}</span>
                </div>
                <div class="tag-group mt-8">
                  <el-tag v-for="t in row.originalWorkTags.slice(0, 3)" :key="t" size="small" type="info" effect="plain">{{ t }}</el-tag>
                  <el-tag v-if="row.originalWorkTags.length > 3" size="small" effect="plain">+{{ row.originalWorkTags.length - 3 }}</el-tag>
                </div>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="类型" width="110" align="center">
          <template #default="{ row }">
            <el-tag :type="reviewTypeTag(row.reviewType).type" effect="light">
              <el-icon style="vertical-align:-2px;margin-right:3px"><component :is="reviewTypeTag(row.reviewType).icon" /></el-icon>
              {{ reviewTypeTag(row.reviewType).label }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="内容警告" width="160">
          <template #default="{ row }">
            <div v-if="row.contentWarnings && row.contentWarnings.length" class="tag-group">
              <el-tag v-for="w in row.contentWarnings.slice(0, 2)" :key="w" size="small" type="danger" effect="plain">{{ w }}</el-tag>
              <el-tag v-if="row.contentWarnings.length > 2" size="small" effect="plain" type="danger">+{{ row.contentWarnings.length - 2 }}</el-tag>
            </div>
            <span v-else style="color:#9ca3af;font-size:12px">无</span>
          </template>
        </el-table-column>

        <el-table-column label="举报数" v-if="filter.reviewType === 'ALL' || filter.reviewType === 'REPORT'" width="80" align="center">
          <template #default="{ row }">
            <el-badge v-if="row.reportCount > 0" :value="row.reportCount" type="danger" />
            <span v-else style="color:#9ca3af">-</span>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="110" align="center">
          <template #default="{ row }">
            <el-tag :type="statusTag(row.status).type" effect="dark">
              {{ statusTag(row.status).label }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="最近更新" width="170" align="center">
          <template #default="{ row }">
            <div style="font-size:12px">{{ formatDateTime(row.updatedAt) }}</div>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="110" align="center" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="$router.push('/reviews/' + row.id)">
              <el-icon style="margin-right:2px"><Edit /></el-icon>审核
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
          @size-change="loadList()"
          @current-change="loadList()"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { Clock, Warning, Document, RefreshRight, Flag, User, Search, Edit } from '@element-plus/icons-vue';
import { getIssueList } from '@/api';

const loading = ref(false);
const list = ref([]);
const total = ref(0);
const statusCounts = ref({});
const typeCounts = ref({});

const filter = reactive({
  page: 1, pageSize: 10, status: 'ALL', reviewType: 'ALL', search: '',
});

const typeTabs = [
  { key: 'ALL', label: '全部待办', color: 'linear-gradient(135deg,#7c6ef6,#5b4fd6)', icon: Document },
  { key: 'NEW_SUBMISSION', label: '新刊投稿', color: 'linear-gradient(135deg,#34d399,#10b981)', icon: Flag },
  { key: 'RESUBMISSION', label: '修改重审', color: 'linear-gradient(135deg,#60a5fa,#3b82f6)', icon: RefreshRight },
  { key: 'REPORT', label: '读者举报', color: 'linear-gradient(135deg,#f87171,#ef4444)', icon: Warning },
];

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
    NEW_SUBMISSION: { type: 'success', label: '新刊', icon: Flag },
    RESUBMISSION: { type: 'primary', label: '重审', icon: RefreshRight },
    REPORT: { type: 'danger', label: '举报', icon: Warning },
  };
  return map[t] || { type: 'info', label: t, icon: Document };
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

const loadList = async () => {
  loading.value = true;
  try {
    const res = await getIssueList(filter);
    list.value = res.items;
    total.value = res.total;
    statusCounts.value = res.statusCounts || {};
    typeCounts.value = res.typeCounts || {};
  } finally {
    loading.value = false;
  }
};

onMounted(loadList);
</script>

<style scoped>
.type-tab {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px;
  background: #fff;
  border-radius: 12px;
  cursor: pointer;
  border: 2px solid transparent;
  transition: all 0.2s;
  box-shadow: 0 1px 3px rgba(0,0,0,0.04);
}
.type-tab:hover { border-color: #e0dcff; transform: translateY(-1px); }
.type-tab.active { border-color: #7c6ef6; background: #f8f9ff; }
.tab-icon {
  width: 48px; height: 48px;
  border-radius: 12px;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
}
.tab-label { font-size: 13px; color: #6b7280; }
.tab-count { font-size: 24px; font-weight: 700; color: #1f2937; margin-top: 2px; }

.inline-badge {
  margin-left: 6px;
  --el-badge-height: 16px;
  --el-badge-padding: 0 5px;
}

.issue-cover {
  width: 64px; height: 84px; border-radius: 8px; overflow: hidden; position: relative; flex-shrink: 0;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}
.issue-cover :deep(.el-image) { width: 100%; height: 100%; }
.cover-badge {
  position: absolute; top: 4px; left: 4px;
  font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 4px; color: #fff;
}
.cover-badge.new { background: #10b981; }
.cover-badge.resubmit { background: #3b82f6; }
.cover-badge.report { background: #ef4444; }

.issue-title { font-size: 15px; font-weight: 600; color: #1f2937; line-height: 1.4; }
.issue-meta { font-size: 12px; color: #6b7280; margin-top: 6px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.meta-divider { color: #d1d5db; }
.issue-author { font-size: 12px; color: #374151; margin-top: 4px; display: flex; align-items: center; gap: 4px; }
</style>
