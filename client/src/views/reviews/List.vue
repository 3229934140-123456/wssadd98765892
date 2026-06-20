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

    <div class="batch-toolbar">
      <div class="toolbar-left">
        <el-checkbox v-model="selectAllAcrossPages" :indeterminate="selectedItems.length > 0 && !isAllSelected">
          跨页全选（共 {{ total }} 条）
        </el-checkbox>
        <span v-if="selectedItems.length > 0" class="selected-info">
          已选择 <b style="color:#7c6ef6">{{ selectedItems.length }}</b> 项
        </span>
      </div>
      <div class="toolbar-right">
        <el-button :disabled="selectedItems.length === 0" @click="openBatchAssignDialog">
          <el-icon><UserFilled /></el-icon>
          批量分派
        </el-button>
        <el-button :disabled="selectedItems.length === 0" @click="openBatchPriorityDialog">
          <el-icon><Flag /></el-icon>
          设置优先级
        </el-button>
        <el-button type="primary" :disabled="selectedItems.length === 0" @click="handleBatchAssignToMe">
          <el-icon><UserAdd /></el-icon>
          分配给我
        </el-button>
      </div>
    </div>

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
        <el-select v-model="filter.priority" placeholder="优先级" style="width:120px" @change="loadList" clearable>
          <el-option label="全部优先级" value="ALL" />
          <el-option label="紧急" value="URGENT" />
          <el-option label="高" value="HIGH" />
          <el-option label="普通" value="NORMAL" />
          <el-option label="低" value="LOW" />
        </el-select>
        <el-select v-model="filter.assigneeId" placeholder="负责人" style="width:140px" @change="loadList" clearable>
          <el-option label="全部负责人" value="ALL" />
          <el-option label="未分配" value="UNASSIGNED" />
          <el-option v-for="r in reviewers" :key="r.id" :label="r.displayName" :value="r.id" />
        </el-select>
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
      <el-table :data="list" stripe style="width: 100%" v-loading="loading" :header-cell-style="{ background:'#fafafa' }" @selection-change="(val) => selectedItems = val">
        <el-table-column type="selection" width="50" align="center" />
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

        <el-table-column label="优先级" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="priorityTag(row.priority).type" effect="dark" size="small">
              {{ priorityTag(row.priority).label }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="负责人" width="120" align="center">
          <template #default="{ row }">
            <div v-if="row.assignee" class="assignee-info">
              <el-avatar :size="20" :style="{background: '#7c6ef6'}">{{ row.assignee.displayName?.[0] }}</el-avatar>
              <span>{{ row.assignee.displayName }}</span>
            </div>
            <span v-else style="color:#9ca3af;font-size:12px">未分配</span>
          </template>
        </el-table-column>

        <el-table-column label="最近更新" width="170" align="center">
          <template #default="{ row }">
            <div style="font-size:12px">{{ formatDateTime(row.updatedAt) }}</div>
          </template>
        </el-table-column>

        <el-table-column label="操作" width="180" fixed="right" align="center">
          <template #default="{ row }">
            <el-button type="primary" size="small" link @click="goDetail(row.id)">
              审核
            </el-button>
            <el-dropdown trigger="click" @command="(cmd) => handleRowAction(cmd, row)">
              <el-button size="small" link>更多 <el-icon><ArrowDown /></el-icon></el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="assign:me">分配给我</el-dropdown-item>
                  <el-dropdown-item divided>设置优先级</el-dropdown-item>
                  <el-dropdown-item command="priority:LOW"> - 低</el-dropdown-item>
                  <el-dropdown-item command="priority:NORMAL"> - 普通</el-dropdown-item>
                  <el-dropdown-item command="priority:HIGH"> - 高</el-dropdown-item>
                  <el-dropdown-item command="priority:URGENT"> - 紧急</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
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

    <el-dialog v-model="assignDialogVisible" title="批量分派" width="480px" :close-on-click-modal="false">
      <el-form label-width="80px">
        <el-form-item label="分派给">
          <el-select v-model="batchForm.assigneeId" placeholder="请选择审核员" style="width:100%">
            <el-option label="取消分派" :value="null" />
            <el-option v-for="r in reviewers" :key="r.id" :label="r.displayName" :value="r.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="设置优先级" v-if="showPriorityInBatch">
          <el-select v-model="batchForm.priority" placeholder="可选，不设置则不修改" style="width:100%" clearable>
            <el-option label="低" value="LOW" />
            <el-option label="普通" value="NORMAL" />
            <el-option label="高" value="HIGH" />
            <el-option label="紧急" value="URGENT" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="assignDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmBatchAssign">确认分派</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Clock, Warning, Document, RefreshRight, Flag, User, Search, Edit, UserFilled, UserAdd, ArrowDown } from '@element-plus/icons-vue';
import { getIssueList, getReviewers, batchAssignIssues, assignIssue, updateIssuePriority } from '@/api';
import { useAuthStore } from '@/store/auth';

const router = useRouter();
const loading = ref(false);
const list = ref([]);
const total = ref(0);
const statusCounts = ref({});
const typeCounts = ref({});
const reviewers = ref([]);
const selectedItems = ref([]);
const selectAllAcrossPages = ref(false);
const assignDialogVisible = ref(false);
const priorityDialogVisible = ref(false);
const batchForm = reactive({ assigneeId: null, priority: null });
const showPriorityInBatch = ref(true);

const filter = reactive({
  page: 1, pageSize: 10, status: 'ALL', reviewType: 'ALL', priority: 'ALL', assigneeId: 'ALL', search: '',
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

const priorityTag = (p) => {
  const map = {
    LOW: { type: 'info', label: '低' },
    NORMAL: { type: 'info', label: '普通' },
    HIGH: { type: 'warning', label: '高' },
    URGENT: { type: 'danger', label: '紧急' },
  };
  return map[p] || { type: 'info', label: p };
};

const isAllSelected = computed(() => selectedItems.value.length === list.value.length);

const formatDate = (t) => t ? new Date(t).toLocaleDateString('zh-CN') : '';
const formatDateTime = (t) => t ? new Date(t).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';

const goDetail = (id) => router.push('/reviews/' + id);

const loadReviewers = async () => {
  try {
    reviewers.value = await getReviewers();
  } catch (e) {}
};

const openBatchAssignDialog = () => {
  batchForm.assigneeId = null;
  batchForm.priority = null;
  assignDialogVisible.value = true;
};

const openBatchPriorityDialog = () => {
  batchForm.assigneeId = null;
  batchForm.priority = null;
  showPriorityInBatch.value = true;
  assignDialogVisible.value = true;
};

const handleBatchAssignToMe = async () => {
  const ids = selectedItems.value.map(i => i.id);
  try {
    const auth = useAuthStore();
    await batchAssignIssues(ids, auth.user.id);
    ElMessage.success(`已将 ${ids.length} 项分配给您`);
    loadList();
  } catch (e) {}
};

const confirmBatchAssign = async () => {
  const ids = selectedItems.value.map(i => i.id);
  try {
    await batchAssignIssues(ids, batchForm.assigneeId, batchForm.priority);
    ElMessage.success('批量操作成功');
    assignDialogVisible.value = false;
    loadList();
  } catch (e) {}
};

const handleRowAction = async (cmd, row) => {
  const [action, value] = cmd.split(':');
  try {
    if (action === 'assign') {
      if (value === 'me') {
        const auth = useAuthStore();
        await assignIssue(row.id, auth.user.id);
        ElMessage.success('已分配给您');
      }
    } else if (action === 'priority') {
      await updateIssuePriority(row.id, value);
      ElMessage.success('优先级已更新');
    }
    loadList();
  } catch (e) {}
};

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

onMounted(() => {
  loadList();
  loadReviewers();
});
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

.batch-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #f8f9ff;
  border-radius: 8px;
  margin-bottom: 12px;
  flex-wrap: wrap;
  gap: 10px;
}
.toolbar-left {
  display: flex;
  align-items: center;
  gap: 16px;
}
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.selected-info {
  font-size: 13px;
  color: #6b7280;
}
.assignee-info {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 13px;
}
</style>
