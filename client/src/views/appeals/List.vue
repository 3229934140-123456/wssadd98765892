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

    <div class="filter-bar" style="margin-top:0;border-top-left-radius:0;border-top-right-radius:0">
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
      <el-table :data="list" stripe v-loading="loading" :header-cell-style="{ background:'#fafafa' }">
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
        <el-table-column label="操作" width="100" align="center" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="$router.push('/appeals/' + row.id)">
              <el-icon style="margin-right:2px"><EditPen /></el-icon>处理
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
import {
  Search, User, EditPen, Right, ChatDotRound, CircleCheck, CircleClose, Clock, Tickets, SwitchButton,
} from '@element-plus/icons-vue';
import { getAppealList } from '@/api';

const loading = ref(false);
const list = ref([]);
const total = ref(0);
const statusCounts = ref({ ALL: 0, PENDING: 0, UNDER_REVIEW: 0, APPROVED: 0, REJECTED: 0, CLOSED: 0 });

const filter = reactive({
  page: 1, pageSize: 10, status: 'ALL', search: '',
});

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
  } finally {
    loading.value = false;
  }
};

onMounted(loadList);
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
</style>
