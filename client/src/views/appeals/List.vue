<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2 class="page-title">申诉处理</h2>
        <div class="page-subtitle">处理创作者对审核结果的申诉，查看版本对比和历史沟通</div>
      </div>
    </div>

    <el-tabs v-model="filter.status" @tab-change="loadList()">
      <el-tab-pane label="全部" name="ALL">
        <template #label>
          <el-icon><Tickets /></el-icon> 全部
          <el-badge v-if="statusCounts.ALL" :value="statusCounts.ALL" class="tab-badge" />
        </template>
      </el-tab-pane>
      <el-tab-pane label="待处理" name="PENDING">
        <template #label>
          <el-icon style="color:#f59e0b"><Clock /></el-icon> 待处理
          <el-badge v-if="statusCounts.PENDING" :value="statusCounts.PENDING" class="tab-badge" type="warning" />
        </template>
      </el-tab-pane>
      <el-tab-pane label="处理中" name="UNDER_REVIEW">
        <template #label>
          <el-icon style="color:#3b82f6"><ChatDotRound /></el-icon> 处理中
          <el-badge v-if="statusCounts.UNDER_REVIEW" :value="statusCounts.UNDER_REVIEW" class="tab-badge" type="primary" />
        </template>
      </el-tab-pane>
      <el-tab-pane label="已通过" name="APPROVED">
        <template #label><el-icon style="color:#10b981"><CircleCheck /></el-icon> 已通过</template>
      </el-tab-pane>
      <el-tab-pane label="已驳回" name="REJECTED">
        <template #label><el-icon style="color:#ef4444"><CircleClose /></el-icon> 已驳回</template>
      </el-tab-pane>
      <el-tab-pane label="已关闭" name="CLOSED">
        <template #label><el-icon><SwitchButton /></el-icon> 已关闭</template>
      </el-tab-pane>
    </el-tabs>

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
        <el-button type="primary" :disabled="selectedItems.length === 0" @click="handleBatchAssignToMe">
          <el-icon><UserAdd /></el-icon>
          分配给我
        </el-button>
      </div>
    </div>

    <div class="filter-bar" style="margin-top:0;border-top-left-radius:0;border-top-right-radius:0">
      <el-select v-model="filter.assigneeId" placeholder="负责人" style="width:160px" @change="loadList" clearable>
        <el-option label="全部" value="ALL" />
        <el-option label="未分配" value="UNASSIGNED" />
        <el-option v-for="r in reviewers" :key="r.id" :label="r.displayName" :value="r.id" />
      </el-select>
      <el-input
        v-model="filter.search"
        placeholder="搜索申诉主题/刊物名称"
        :prefix-icon="Search"
        clearable
        style="width:280px"
        @clear="loadList()"
        @keyup.enter="loadList()"
      />
      <el-button type="primary" @click="loadList()" :icon="Search">查询</el-button>
    </div>

    <div class="card" style="padding:0;overflow:hidden">
      <el-table :data="list" stripe v-loading="loading" :header-cell-style="{ background:'#fafafa' }" @selection-change="(val) => selectedItems = val">
        <el-table-column type="selection" width="50" align="center" />
        <el-table-column label="申诉信息" min-width="280">
          <template #default="{ row }">
            <div style="font-weight:600;color:#1f2937">{{ row.title }}</div>
            <div style="font-size:12px;color:#6b7280;margin-top:6px">
              <el-icon :size="12"><User /></el-icon>
              {{ row.appellant?.displayName }} · {{ formatDateTime(row.createdAt) }}
            </div>
          </template>
        </el-table-column>
        <el-table-column label="关联刊物" min-width="220">
          <template #default="{ row }">
            <div class="flex-row" style="gap:10px">
              <el-image
                :src="row.issue?.coverImage"
                :preview-src-list="[row.issue?.coverImage]"
                style="width:40px;height:52px;border-radius:6px;overflow:hidden"
                fit="cover"
              />
              <div style="flex:1;min-width:0">
                <div style="font-size:13px;font-weight:500;color:#374151;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                  {{ row.issue?.title }}
                </div>
                <div style="font-size:11px;color:#9ca3af;margin-top:3px">
                  v{{ row.versionBefore }} → {{ row.versionAfter || '当前' }}
                </div>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="版本变更" width="120" align="center">
          <template #default="{ row }">
            <div style="display:flex;align-items:center;justify-content:center;gap:6px">
              <el-tag size="small" type="info">v{{ row.versionBefore }}</el-tag>
              <el-icon style="color:#9ca3af"><Right /></el-icon>
              <el-tag size="small" type="primary">{{ row.versionAfter ? 'v'+row.versionAfter : '当前' }}</el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="负责人" width="130" align="center">
          <template #default="{ row }">
            <div v-if="row.assignee" class="assignee-info">
              <el-avatar :size="22" :style="{background: '#7c6ef6'}">{{ row.assignee.displayName?.[0] }}</el-avatar>
              <span>{{ row.assignee.displayName }}</span>
            </div>
            <span v-else style="color:#9ca3af;font-size:12px">未分配</span>
          </template>
        </el-table-column>
        <el-table-column label="最后沟通" min-width="240">
          <template #default="{ row }">
            <div v-if="row.lastMessage" class="last-message">
              <div class="message-content">{{ row.lastMessage.content }}</div>
              <div class="message-meta">
                <span class="sender">{{ row.lastMessage.sender?.displayName || '系统' }}</span>
                <span class="time">{{ formatDateTime(row.lastMessage.createdAt) }}</span>
              </div>
            </div>
            <span v-else style="color:#9ca3af;font-size:12px">暂无沟通</span>
          </template>
        </el-table-column>
        <el-table-column label="沟通记录" width="100" align="center">
          <template #default="{ row }">
            <el-badge :value="row._count?.messages || 0" type="primary" />
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag size="small" :type="appealStatusType(row.status)" effect="dark">
              {{ appealStatusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="最后更新" width="160" align="center">
          <template #default="{ row }">
            <span style="font-size:12px;color:#6b7280">{{ formatDateTime(row.updatedAt) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" align="center" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="$router.push('/appeals/' + row.id)">
              <el-icon style="margin-right:2px"><EditPen /></el-icon>处理
            </el-button>
            <el-dropdown trigger="click" @command="(cmd) => handleRowAction(cmd, row)">
              <el-button size="small" link>
                <el-icon><MoreFilled /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="assign:me">
                    <el-icon style="margin-right:4px"><UserAdd /></el-icon>分配给我
                  </el-dropdown-item>
                  <el-dropdown-item command="assign:other" divided>
                    <el-icon style="margin-right:4px"><UserFilled /></el-icon>分配给某人
                  </el-dropdown-item>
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
      </el-form>
      <template #footer>
        <el-button @click="assignDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmBatchAssign">确认分派</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="singleAssignDialogVisible" title="分配申诉" width="480px" :close-on-click-modal="false">
      <el-form label-width="80px">
        <el-form-item label="分派给">
          <el-select v-model="singleAssignForm.assigneeId" placeholder="请选择审核员" style="width:100%">
            <el-option label="取消分派" :value="null" />
            <el-option v-for="r in reviewers" :key="r.id" :label="r.displayName" :value="r.id" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="singleAssignDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmSingleAssign">确认分派</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue';
import { ElMessage } from 'element-plus';
import {
  Search, User, EditPen, Right, ChatDotRound, CircleCheck, CircleClose, Clock, Tickets, SwitchButton,
  UserFilled, UserAdd, Flag, MoreFilled,
} from '@element-plus/icons-vue';
import { getAppealList, assignAppeal, batchAssignAppeals, getReviewers } from '@/api';
import { useAuthStore } from '@/store/auth';

const auth = useAuthStore();
const loading = ref(false);
const list = ref([]);
const total = ref(0);
const statusCounts = ref({ ALL: 0, PENDING: 0, UNDER_REVIEW: 0, APPROVED: 0, REJECTED: 0, CLOSED: 0 });
const reviewers = ref([]);
const selectedItems = ref([]);
const selectAllAcrossPages = ref(false);
const assignDialogVisible = ref(false);
const singleAssignDialogVisible = ref(false);
const batchForm = reactive({ assigneeId: null });
const singleAssignForm = reactive({ assigneeId: null, appealId: null });

const filter = reactive({
  page: 1, pageSize: 10, status: 'ALL', search: '', assigneeId: 'ALL',
});

const isAllSelected = computed(() => selectedItems.value.length === list.value.length && list.value.length > 0);

const appealStatusLabel = (s) => ({ PENDING: '待处理', UNDER_REVIEW: '处理中', APPROVED: '已通过', REJECTED: '已驳回', CLOSED: '已关闭' }[s] || s);
const appealStatusType = (s) => ({ PENDING: 'warning', UNDER_REVIEW: 'primary', APPROVED: 'success', REJECTED: 'danger', CLOSED: 'info' }[s] || '');
const formatDateTime = (t) => t ? new Date(t).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';

const loadList = async () => {
  loading.value = true;
  try {
    const res = await getAppealList(filter);
    list.value = res.items;
    total.value = res.total;
    statusCounts.value = res.statusCounts || statusCounts.value;
    selectedItems.value = [];
  } finally {
    loading.value = false;
  }
};

const loadReviewers = async () => {
  try {
    reviewers.value = await getReviewers();
  } catch (e) {}
};

const openBatchAssignDialog = () => {
  batchForm.assigneeId = null;
  assignDialogVisible.value = true;
};

const handleBatchAssignToMe = async () => {
  const ids = selectedItems.value.map(i => i.id);
  try {
    await batchAssignAppeals(ids, auth.user.id);
    ElMessage.success(`已将 ${ids.length} 项分配给您`);
    loadList();
  } catch (e) {}
};

const confirmBatchAssign = async () => {
  const ids = selectedItems.value.map(i => i.id);
  try {
    await batchAssignAppeals(ids, batchForm.assigneeId);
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
        await assignAppeal(row.id, auth.user.id);
        ElMessage.success('已分配给您');
        loadList();
      } else if (value === 'other') {
        singleAssignForm.appealId = row.id;
        singleAssignForm.assigneeId = null;
        singleAssignDialogVisible.value = true;
      }
    }
  } catch (e) {}
};

const confirmSingleAssign = async () => {
  try {
    await assignAppeal(singleAssignForm.appealId, singleAssignForm.assigneeId);
    ElMessage.success('分配成功');
    singleAssignDialogVisible.value = false;
    loadList();
  } catch (e) {}
};

onMounted(() => {
  loadList();
  loadReviewers();
});
</script>

<style scoped>
.tab-badge {
  margin-left: 6px;
  --el-badge-height: 16px;
  --el-badge-padding: 0 5px;
}
:deep(.el-tabs__item) {
  font-size: 14px;
  height: 44px;
  line-height: 44px;
}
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
.last-message {
  font-size: 12px;
}
.last-message .message-content {
  color: #374151;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-bottom: 4px;
}
.last-message .message-meta {
  display: flex;
  gap: 8px;
  color: #9ca3af;
  font-size: 11px;
}
.last-message .sender {
  color: #6b7280;
}
</style>
