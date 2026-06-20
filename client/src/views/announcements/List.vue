<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h2 class="page-title">{{ auth.isAdmin ? '规则公告管理' : '平台规则' }}</h2>
        <div class="page-subtitle">{{ auth.isAdmin ? '发布平台发行规范、禁止内容说明和审核时效公告' : '了解平台发行规范、禁止内容和审核时效' }}</div>
      </div>
      <div v-if="auth.isAdmin">
        <el-button type="primary" size="large" @click="openDialog()">
          <el-icon style="margin-right:4px"><Plus /></el-icon>
          发布公告
        </el-button>
      </div>
    </div>

    <el-row :gutter="12" class="mb-16">
      <el-col v-for="tab in typeTabs" :key="tab.key" :span="6" :xs="12">
        <div class="type-tab" :class="{ active: filter.type === tab.key }" @click="filter.type = tab.key; loadList()">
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
      <el-radio-group v-if="auth.isAdmin" v-model="filter.status" @change="loadList()">
        <el-radio-button value="ACTIVE">已启用</el-radio-button>
        <el-radio-button value="ALL">全部</el-radio-button>
        <el-radio-button value="INACTIVE">已停用</el-radio-button>
      </el-radio-group>
      <div :style="{ marginLeft: auth.isAdmin ? 'auto' : '0' }">
        <el-input
          v-model="filter.search"
          placeholder="搜索公告标题"
          :prefix-icon="Search"
          clearable
          style="width:240px;margin-right:8px"
          @clear="loadList()"
          @keyup.enter="loadList()"
        />
        <el-button type="primary" @click="loadList()" :icon="Search">查询</el-button>
      </div>
    </div>

    <div class="card" style="padding:0;overflow:hidden">
      <el-table :data="list" stripe v-loading="loading" :header-cell-style="{ background:'#fafafa' }">
        <el-table-column label="标题" min-width="280">
          <template #default="{ row }">
            <div class="flex-row">
              <el-icon v-if="row.isPinned" color="#ef4444"><Top /></el-icon>
              <span style="font-weight:500">{{ row.title }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="分类" width="130" align="center">
          <template #default="{ row }">
            <el-tag :type="announcementTypeTag(row.type).type" effect="light">
              <el-icon style="vertical-align:-2px;margin-right:2px">
                <component :is="announcementTypeTag(row.type).icon" />
              </el-icon>
              {{ announcementTypeTag(row.type).label }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="置顶" width="80" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.isPinned" type="danger" size="small">置顶</el-tag>
            <span v-else style="color:#9ca3af">-</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.isActive ? 'success' : 'info'" size="small" effect="dark">
              {{ row.isActive ? '启用中' : '已停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="发布人" width="120" align="center">
          <template #default="{ row }">{{ row.author?.displayName }}</template>
        </el-table-column>
        <el-table-column label="有效期" width="200" align="center">
          <template #default="{ row }">
            <span v-if="row.validFrom || row.validTo" style="font-size:12px;color:#6b7280">
              {{ row.validFrom ? formatDate(row.validFrom) : '不限' }}
              ~
              {{ row.validTo ? formatDate(row.validTo) : '不限' }}
            </span>
            <span v-else style="color:#9ca3af">长期有效</span>
          </template>
        </el-table-column>
        <el-table-column label="发布时间" width="160" align="center">
          <template #default="{ row }">
            <span style="font-size:12px;color:#6b7280">{{ formatDateTime(row.createdAt) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" align="center" fixed="right" v-if="auth.isAdmin">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="viewContent(row)">
              <el-icon style="margin-right:2px"><View /></el-icon>查看
            </el-button>
            <el-button link type="primary" size="small" @click="openDialog(row)">
              <el-icon style="margin-right:2px"><Edit /></el-icon>编辑
            </el-button>
            <el-popconfirm title="确定删除此公告？" @confirm="deleteItem(row.id)">
              <template #reference>
                <el-button link type="danger" size="small">
                  <el-icon style="margin-right:2px"><Delete /></el-icon>删除
                </el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80" align="center" fixed="right" v-else>
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="viewContent(row)">查看</el-button>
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

    <el-dialog
      v-model="dialogVisible"
      :title="editing ? '编辑公告' : '发布新公告'"
      width="720px"
      :close-on-click-modal="false"
    >
      <el-form :model="form" :rules="rules" ref="formRef" label-width="100px" label-position="right">
        <el-form-item label="公告标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入公告标题（建议20字内，如过长可在正文详述）" maxlength="80" show-word-limit />
        </el-form-item>

        <el-form-item label="公告类型" prop="type">
          <el-radio-group v-model="form.type">
            <el-radio-button value="PLATFORM_RULES">
              <el-icon style="vertical-align:-2px;margin-right:3px"><Collection /></el-icon>平台规范
            </el-radio-button>
            <el-radio-button value="PROHIBITED_CONTENT">
              <el-icon style="vertical-align:-2px;margin-right:3px;color:#ef4444"><Warning /></el-icon>禁止内容
            </el-radio-button>
            <el-radio-button value="REVIEW_SCHEDULE">
              <el-icon style="vertical-align:-2px;margin-right:3px;color:#f59e0b"><Calendar /></el-icon>审核时效
            </el-radio-button>
            <el-radio-button value="GENERAL">
              <el-icon style="vertical-align:-2px;margin-right:3px"><Bell /></el-icon>通用公告
            </el-radio-button>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="公告内容" prop="content">
          <div style="width:100%">
            <div style="margin-bottom:8px;display:flex;gap:8px;flex-wrap:wrap">
              <el-button size="small" plain @click="insertMd('## 二级标题')">二级标题</el-button>
              <el-button size="small" plain @click="insertMd('### 三级标题')">三级标题</el-button>
              <el-button size="small" plain @click="insertMd('- 列表项')">列表项</el-button>
              <el-button size="small" plain @click="insertMd('**粗体文字**')">粗体</el-button>
              <el-button size="small" plain @click="insertMd('1. 有序列表项')">有序列表</el-button>
              <span style="margin-left:auto;font-size:12px;color:#6b7280">支持 Markdown 格式</span>
            </div>
            <div style="display:flex;gap:12px">
              <el-input
                v-model="form.content"
                type="textarea"
                :rows="14"
                placeholder="请输入公告内容，支持 Markdown 格式..."
                style="flex:1;font-family:'SF Mono',Consolas,monospace;font-size:13px"
              />
              <div class="md-preview" :inner-html.prop="renderedMd">
              </div>
            </div>
          </div>
        </el-form-item>

        <el-form-item label="更多设置">
          <div style="width:100%">
            <div class="flex-row mb-12" style="gap:24px">
              <el-switch v-model="form.isPinned" active-text="置顶显示" />
              <el-switch v-model="form.isActive" active-text="立即启用" />
            </div>
            <div class="flex-row" style="gap:10px;align-items:center;flex-wrap:wrap">
              <span style="font-size:13px;color:#6b7280">有效期：</span>
              <el-date-picker
                v-model="form.validFrom"
                type="datetime"
                placeholder="开始时间（可选）"
                format="YYYY-MM-DD HH:mm"
                value-format="YYYY-MM-DDTHH:mm:ss"
                style="width:220px"
              />
              <span style="color:#9ca3af">至</span>
              <el-date-picker
                v-model="form.validTo"
                type="datetime"
                placeholder="结束时间（可选）"
                format="YYYY-MM-DD HH:mm"
                value-format="YYYY-MM-DDTHH:mm:ss"
                style="width:220px"
              />
            </div>
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="flex-row" style="justify-content:flex-end;gap:8px">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitting" @click="submitForm">
            {{ editing ? '保存修改' : '发布公告' }}
          </el-button>
        </div>
      </template>
    </el-dialog>

    <el-dialog v-model="viewVisible" :title="viewItem?.title || '查看公告'" width="640px">
      <div v-if="viewItem" class="ann-detail">
        <div class="flex-row mb-16" style="gap:10px;justify-content:space-between">
          <div class="flex-row" style="gap:8px;flex-wrap:wrap">
            <el-tag :type="announcementTypeTag(viewItem.type).type" effect="light">
              {{ announcementTypeTag(viewItem.type).label }}
            </el-tag>
            <el-tag v-if="viewItem.isPinned" type="danger" effect="dark">置顶</el-tag>
            <span style="font-size:12px;color:#6b7280">{{ viewItem.author?.displayName }} · {{ formatDateTime(viewItem.createdAt) }}</span>
          </div>
        </div>
        <div class="md-preview large" :inner-html.prop="renderedViewMd"></div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue';
import { ElMessage } from 'element-plus';
import {
  Plus, Search, Top, View, Edit, Delete, Collection, Warning, Calendar, Bell,
} from '@element-plus/icons-vue';
import { marked } from 'marked';
import { useAuthStore } from '@/store/auth';
import { getAnnouncementList, createAnnouncement, updateAnnouncement, deleteAnnouncement } from '@/api';

marked.setOptions({ breaks: true, gfm: true });

const auth = useAuthStore();
const loading = ref(false);
const submitting = ref(false);
const list = ref([]);
const total = ref(0);
const typeCounts = ref({});
const dialogVisible = ref(false);
const viewVisible = ref(false);
const viewItem = ref(null);
const editing = ref(false);
const formRef = ref(null);

const filter = reactive({
  page: 1, pageSize: 10, type: 'ALL', status: 'ACTIVE', search: '',
});

const typeTabs = [
  { key: 'ALL', label: '全部公告', color: 'linear-gradient(135deg,#7c6ef6,#5b4fd6)', icon: Bell },
  { key: 'PLATFORM_RULES', label: '平台规范', color: 'linear-gradient(135deg,#60a5fa,#3b82f6)', icon: Collection },
  { key: 'PROHIBITED_CONTENT', label: '禁止内容', color: 'linear-gradient(135deg,#f87171,#ef4444)', icon: Warning },
  { key: 'REVIEW_SCHEDULE', label: '审核时效', color: 'linear-gradient(135deg,#fbbf24,#f59e0b)', icon: Calendar },
];

const defaultForm = () => ({
  id: null, title: '', content: '', type: 'GENERAL',
  isPinned: false, isActive: true, validFrom: null, validTo: null,
});
const form = reactive(defaultForm());

const rules = {
  title: [{ required: true, message: '请输入公告标题', trigger: 'blur' }],
  type: [{ required: true, message: '请选择公告类型', trigger: 'change' }],
  content: [{ required: true, message: '请输入公告内容', trigger: 'blur' }],
};

const announcementTypeTag = (t) => ({
  PLATFORM_RULES: { type: 'primary', label: '平台规范', icon: Collection },
  PROHIBITED_CONTENT: { type: 'danger', label: '禁止内容', icon: Warning },
  REVIEW_SCHEDULE: { type: 'warning', label: '审核时效', icon: Calendar },
  GENERAL: { type: 'info', label: '通知公告', icon: Bell },
}[t] || { type: 'info', label: t, icon: Bell });

const formatDate = (t) => t ? new Date(t).toLocaleDateString('zh-CN') : '';
const formatDateTime = (t) => t ? new Date(t).toLocaleString('zh-CN') : '';

const renderedMd = computed(() => {
  try { return marked.parse(form.content || '*（暂无内容，在左侧输入 Markdown 即可在此预览）*'); }
  catch { return ''; }
});
const renderedViewMd = computed(() => {
  try { return marked.parse(viewItem.value?.content || ''); }
  catch { return ''; }
});

const loadList = async () => {
  loading.value = true;
  try {
    const params = {
      ...filter,
      includeInactive: auth.isAdmin && filter.status !== 'ACTIVE',
    };
    const res = await getAnnouncementList(params);
    let items = res.items;
    if (auth.isAdmin) {
      if (filter.status === 'INACTIVE') items = items.filter((i) => !i.isActive);
      else if (filter.status === 'ACTIVE') items = items.filter((i) => i.isActive);
    } else {
      items = items.filter((i) => i.isActive);
    }
    list.value = items;
    total.value = res.total;
    typeCounts.value = res.typeCounts || {};
  } finally {
    loading.value = false;
  }
};

const openDialog = (row = null) => {
  editing.value = !!row;
  Object.assign(form, defaultForm());
  if (row) {
    form.id = row.id;
    form.title = row.title;
    form.content = row.content;
    form.type = row.type;
    form.isPinned = row.isPinned;
    form.isActive = row.isActive;
    form.validFrom = row.validFrom;
    form.validTo = row.validTo;
  }
  dialogVisible.value = true;
};

const insertMd = (text) => {
  form.content = (form.content || '') + (form.content ? '\n' : '') + text + '\n';
};

const submitForm = async () => {
  try {
    await formRef.value.validate();
  } catch { return; }

  submitting.value = true;
  try {
    const payload = { ...form };
    delete payload.id;
    if (editing.value) {
      await updateAnnouncement(form.id, payload);
      ElMessage.success('公告已更新');
    } else {
      await createAnnouncement(payload);
      ElMessage.success('公告发布成功');
    }
    dialogVisible.value = false;
    loadList();
  } finally {
    submitting.value = false;
  }
};

const deleteItem = async (id) => {
  try {
    await deleteAnnouncement(id);
    ElMessage.success('已删除');
    loadList();
  } catch {}
};

const viewContent = (row) => {
  viewItem.value = row;
  viewVisible.value = true;
};

onMounted(loadList);
</script>

<style scoped>
.type-tab {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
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
  width: 44px; height: 44px;
  border-radius: 10px;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
}
.tab-label { font-size: 13px; color: #6b7280; }
.tab-count { font-size: 22px; font-weight: 700; color: #1f2937; margin-top: 2px; }

.md-preview {
  width: 48%;
  min-height: 300px;
  padding: 14px 16px;
  background: #fafbfc;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  overflow: auto;
  max-height: 340px;
  font-size: 13px;
  line-height: 1.7;
  color: #374151;
}
.md-preview.large {
  width: 100%;
  max-height: none;
  background: #fff;
  border: none;
  padding: 0;
  font-size: 14px;
}
:deep(.md-preview h1), :deep(.md-preview h2) {
  font-size: 17px;
  margin: 16px 0 10px;
  padding-bottom: 6px;
  border-bottom: 1px solid #eee;
  color: #1f2937;
}
:deep(.md-preview h3) {
  font-size: 15px;
  margin: 14px 0 8px;
  color: #1f2937;
}
:deep(.md-preview ul), :deep(.md-preview ol) {
  padding-left: 24px;
  margin: 8px 0;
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

.ann-detail .ann-meta {
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 16px;
}
</style>
