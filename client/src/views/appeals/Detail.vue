<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <el-button link @click="$router.back()" style="padding:0;margin-right:8px">
          <el-icon :size="18"><ArrowLeft /></el-icon> 返回列表
        </el-button>
        <h2 class="page-title" style="display:inline-block">申诉详情</h2>
      </div>
      <div class="flex-row">
        <el-dropdown @command="handleStatusChange" trigger="click">
          <el-button size="large" :type="appealStatusBtnType(appeal?.status)">
            <el-icon style="margin-right:4px"><Promotion /></el-icon>
            {{ appealStatusLabel(appeal?.status) }}
            <el-icon style="margin-left:4px"><ArrowDown /></el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="UNDER_REVIEW" :disabled="appeal?.status === 'UNDER_REVIEW'">
                <el-icon><ChatDotRound /></el-icon> 标记为处理中
              </el-dropdown-item>
              <el-dropdown-item command="APPROVED" :disabled="appeal?.status === 'APPROVED'">
                <el-icon style="color:#10b981"><CircleCheckFilled /></el-icon> 通过申诉
              </el-dropdown-item>
              <el-dropdown-item command="REJECTED" :disabled="appeal?.status === 'REJECTED'">
                <el-icon style="color:#ef4444"><CircleCloseFilled /></el-icon> 驳回申诉
              </el-dropdown-item>
              <el-dropdown-item command="CLOSED" :disabled="appeal?.status === 'CLOSED'">
                <el-icon><SwitchButton /></el-icon> 关闭申诉
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </div>

    <div v-loading="loading">
      <div v-if="appeal" class="card appeal-info-card">
        <div class="card-title">
          <el-icon color="#7c6ef6"><Document /></el-icon>
          申诉信息
        </div>

        <div class="appeal-info-row">
          <div class="appeal-info-main">
            <div class="appeal-title-row">
              <span class="appeal-info-label">标题：</span>
              <span class="appeal-info-title">{{ appeal.title }}</span>
              <el-tag :type="appealStatusType(appeal.status)" size="small" effect="dark" class="status-tag">
                {{ appealStatusLabel(appeal.status) }}
              </el-tag>
            </div>
            <div class="appeal-meta-row">
              <span class="appeal-meta-item">
                <el-icon :size="14"><Switch /></el-icon>
                版本：<strong>{{ versionInfo.range }}</strong>
              </span>
              <span class="appeal-meta-item">
                <el-icon :size="14"><User /></el-icon>
                申诉人：<strong>{{ appeal.appellant?.displayName }}</strong>
                <span style="color:#9ca3af">@{{ appeal.appellant?.username }}</span>
              </span>
              <span class="appeal-meta-item">
                <el-icon :size="14"><Clock /></el-icon>
                提交时间：{{ formatDateTime(appeal.createdAt) }}
              </span>
              <span class="appeal-meta-item">
                <el-icon :size="14"><UserFilled /></el-icon>
                当前处理人：
                <template v-if="appeal.assignee">
                  <strong>{{ appeal.assignee.displayName }}</strong>
                  <span style="color:#9ca3af">@{{ appeal.assignee.username }}</span>
                </template>
                <template v-else>
                  <span style="color:#9ca3af">未分派</span>
                </template>
                <el-button link type="primary" size="small" @click="openAssignDialog" style="margin-left:8px">
                  <el-icon><Edit /></el-icon> 分派
                </el-button>
              </span>
            </div>
          </div>
        </div>

        <div class="section-divider"></div>

        <div class="info-section">
          <div class="info-label mb-8">
            <el-icon><Edit /></el-icon> 作者补充说明
          </div>
          <div class="appeal-description">{{ appeal.description }}</div>
        </div>

        <div v-if="appeal.supplementaryFiles && appeal.supplementaryFiles.length" class="info-section">
          <div class="info-label mb-8">
            <el-icon><Paperclip /></el-icon> 补充材料（{{ appeal.supplementaryFiles.length }} 份）
          </div>
          <div class="tag-group">
            <el-button
              v-for="(f, i) in appeal.supplementaryFiles"
              :key="i"
              size="default"
              type="primary"
              @click="window.open(f)"
              class="file-download-btn"
            >
              <el-icon style="margin-right:4px"><Download /></el-icon>
              补充材料 {{ i + 1 }}
            </el-button>
          </div>
        </div>

        <div class="info-section">
          <div class="info-label mb-8">
            <el-icon color="#7c6ef6"><Search /></el-icon> 关联的审核意见
          </div>
          <div v-if="linkedReview" class="linked-review-card">
            <div class="linked-review-header">
              <span class="reviewer-name">
                <el-icon color="#7c6ef6"><User /></el-icon>
                {{ linkedReview?.reviewer?.displayName || '未知审核员' }}
              </span>
              <span class="review-time">{{ formatDateTime(linkedReview?.reviewedAt) }}</span>
              <el-tag :type="reviewConclusionType(linkedReview?.conclusion)" size="small" effect="dark">
                {{ reviewConclusionLabel(linkedReview?.conclusion) }}
              </el-tag>
            </div>
            <div v-if="linkedReview?.suggestionToAuthor" class="review-suggestion">
              {{ linkedReview?.suggestionToAuthor }}
            </div>
            <div v-else class="review-suggestion" style="color:#9ca3af">
              该审核未填写给作者的意见
            </div>
          </div>
          <div v-else class="empty-review">
            <el-icon :size="16" style="color:#9ca3af"><InfoFilled /></el-icon>
            <span style="color:#9ca3af">暂无关联审核记录</span>
          </div>
        </div>
      </div>

      <div v-if="appeal" class="card">
        <div class="card-title">
          <el-icon color="#3b82f6"><Switch /></el-icon>
          版本对比
          <el-tag size="small" type="info" style="margin-left:8px">
            v{{ appeal.versionBefore }} <el-icon style="vertical-align:-2px"><Right /></el-icon> {{ versionAfter?.version ? 'v'+versionAfter.version : '当前' }}
          </el-tag>
        </div>

        <div class="version-compare-header">
          <div class="version-badge old">
            <el-icon><Clock /></el-icon>
            修改前 · {{ versionInfo.before }}
          </div>
          <div class="vs-icon">
            <el-icon :size="28" color="#7c6ef6"><RefreshRight /></el-icon>
          </div>
          <div class="version-badge new">
            <el-icon><Star /></el-icon>
            修改后 · {{ versionInfo.after }}
          </div>
        </div>

        <div class="version-info">
          <div class="version-card old">
            <div class="ver-label">修改前</div>
            <div class="ver-num">v{{ appeal.versionBefore }}</div>
            <div class="ver-time" v-if="versionBefore">{{ formatDateTime(versionBefore.snapshotAt) }}</div>
            <div v-if="versionBefore?.changeSummary" class="ver-summary">{{ versionBefore.changeSummary }}</div>
          </div>
          <div class="vs-icon">
            <el-icon :size="24" color="#7c6ef6"><Rank /></el-icon>
          </div>
          <div class="version-card new">
            <div class="ver-label">修改后</div>
            <div class="ver-num">{{ versionAfter?.version ? 'v'+versionAfter.version : '当前版本' }}</div>
            <div class="ver-time" v-if="versionAfter">{{ formatDateTime(versionAfter.snapshotAt || appeal.issue?.updatedAt) }}</div>
            <div v-if="versionAfter?.changeSummary" class="ver-summary">{{ versionAfter.changeSummary }}</div>
          </div>
        </div>

        <el-divider />

        <div class="diff-fields">
          <div
            v-for="field in diffFields"
            :key="field.key"
            :class="['diff-field-item', { changed: field.changed }]"
          >
            <div class="diff-field-header">
              <div class="flex-row">
                <el-icon :size="16" :color="field.changed ? '#f59e0b' : '#10b981'">
                  <component :is="field.changed ? Warning : CircleCheck" />
                </el-icon>
                <strong>{{ field.label }}</strong>
                <el-tag v-if="field.type === 'gallery' && field.changed" size="small" type="info" effect="light">
                  共{{ (field.before||[]).length }}张 → 共{{ (field.after||[]).length }}张
                </el-tag>
                <el-tag v-if="field.changed" size="small" type="warning" effect="light">
                  已修改
                </el-tag>
                <el-tag v-else size="small" type="success" effect="light">
                  未变化
                </el-tag>
              </div>
            </div>
            <div v-if="field.type === 'text'" class="diff-text-row">
              <div class="diff-col old">
                <div class="diff-col-label">修改前</div>
                <div class="diff-content" v-html="highlightDiff(field.before, field.after, false)"></div>
              </div>
              <div class="diff-col new">
                <div class="diff-col-label">修改后</div>
                <div class="diff-content" v-html="highlightDiff(field.before, field.after, true)"></div>
              </div>
            </div>
            <div v-else-if="field.type === 'image'" class="diff-image-row">
              <div class="diff-img-col old">
                <div class="diff-col-label">修改前</div>
                <el-image v-if="field.before" :src="field.before" class="diff-image" fit="cover" :preview-src-list="[field.before]" />
                <el-empty v-else :image-size="40" description="无图片" />
              </div>
              <div class="vs-icon-sm"><el-icon color="#7c6ef6"><Right /></el-icon></div>
              <div class="diff-img-col new">
                <div class="diff-col-label">修改后</div>
                <el-image v-if="field.after" :src="field.after" class="diff-image" fit="cover" :preview-src-list="[field.after]" />
                <el-empty v-else :image-size="40" description="无图片" />
              </div>
            </div>
            <div v-else-if="field.type === 'array'" class="diff-text-row">
              <div class="diff-col old">
                <div class="diff-col-label">修改前（{{ (field.before||[]).length }}）</div>
                <div class="tag-group">
                  <el-tag v-for="(t,i) in field.before || []" :key="'b'+i" type="info">{{ t }}</el-tag>
                  <span v-if="!field.before?.length" style="color:#9ca3af;font-size:12px">空</span>
                </div>
              </div>
              <div class="diff-col new">
                <div class="diff-col-label">修改后（{{ (field.after||[]).length }}）</div>
                <div class="tag-group">
                  <el-tag
                    v-for="(t,i) in field.after || []"
                    :key="'a'+i"
                    :type="!(field.before||[]).includes(t) ? 'success' : 'primary'"
                    effect="plain"
                  >
                    {{ t }}
                    <el-icon v-if="!(field.before||[]).includes(t)" style="margin-left:2px"><Plus /></el-icon>
                  </el-tag>
                  <span v-if="!field.after?.length" style="color:#9ca3af;font-size:12px">空</span>
                </div>
              </div>
            </div>
            <div v-else-if="field.type === 'rating'" class="diff-rating-row">
              <div class="rating-card old">
                <div class="diff-col-label">修改前</div>
                <div class="rating-display">
                  <el-tag size="large" :type="ageTag(field.before).type" effect="dark" style="font-size:16px;padding:8px 20px">{{ ageTag(field.before).label }}</el-tag>
                </div>
              </div>
              <div class="vs-icon-sm"><el-icon color="#7c6ef6" :size="24"><Right /></el-icon></div>
              <div class="rating-card new">
                <div class="diff-col-label">修改后</div>
                <div class="rating-display">
                  <el-tag size="large" :type="ageTag(field.after).type" effect="dark" style="font-size:16px;padding:8px 20px">{{ ageTag(field.after).label }}</el-tag>
                </div>
              </div>
            </div>
            <div v-else-if="field.type === 'gallery'" class="diff-gallery-row">
              <div class="diff-col old" style="flex:1">
                <div class="diff-col-label mb-8">修改前（{{ (field.before||[]).length }} 页）</div>
                <div class="trial-page-gallery">
                  <el-image v-for="(p,i) in field.before || []" :key="'bg'+i" :src="p" class="trial-page-item diff-page" fit="cover" :preview-src-list="field.before||[]" :initial-index="i" />
                </div>
              </div>
              <div class="diff-col new" style="flex:1">
                <div class="diff-col-label mb-8">修改后（{{ (field.after||[]).length }} 页）</div>
                <div class="trial-page-gallery">
                  <el-image v-for="(p,i) in field.after || []" :key="'ag'+i" :src="p" class="trial-page-item diff-page" fit="cover" :preview-src-list="field.after||[]" :initial-index="i" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="appeal" class="card">
        <div class="card-title">
          <el-icon color="#7c6ef6"><ChatDotRound /></el-icon>
          处理时间线
          <el-tag size="small" type="primary" effect="light" style="margin-left:8px">
            {{ timelineItems.length }} 条记录
          </el-tag>
        </div>

        <div class="timeline-container" ref="messagesContainer">
          <div v-if="!timelineItems.length" class="empty-state">
            <el-icon :size="40" style="color:#d1d5db"><ChatLineSquare /></el-icon>
            <div style="margin-top:12px">暂无记录</div>
          </div>

          <el-timeline>
            <el-timeline-item
              v-for="item in timelineItems"
              :key="item.id"
              :timestamp="formatDateTime(item.timestamp)"
              :color="getTimelineColor(item)"
              placement="top"
            >
              <template #dot>
                <el-icon :size="16">
                  <component :is="getTimelineIcon(item)" />
                </el-icon>
              </template>

              <div v-if="item.type === 'SYSTEM'" class="timeline-system-card">
                <div class="timeline-system-header">
                  <el-icon color="#7c6ef6"><Bell /></el-icon>
                  <span class="timeline-system-title">
                    {{ item.initialStatus === 'PENDING' ? '申诉提交' : item.assigneeName ? '分派处理人' : '状态变更' }}
                  </span>
                  <el-tag v-if="item.initialStatus === 'PENDING'" size="small" type="warning" effect="dark">待处理</el-tag>
                  <el-tag v-else-if="item.statusChange" size="small" :type="statusTagType(item.statusChange)" effect="dark">{{ item.statusChange }}</el-tag>
                </div>
                <div class="timeline-system-content">{{ item.content }}</div>
                <div v-if="item.note" class="timeline-system-note">
                  <el-icon><Edit /></el-icon> 备注：{{ item.note }}
                </div>
                <div class="timeline-system-operator">
                  <el-icon><User /></el-icon> {{ item.sender?.displayName || '系统' }}
                </div>
              </div>

              <div v-else-if="item.type === 'INTERNAL_NOTE'" class="timeline-internal-card">
                <div class="timeline-internal-header">
                  <el-icon color="#f59e0b"><Lock /></el-icon>
                  <span class="timeline-internal-title">内部备注</span>
                  <el-tag size="small" type="warning" effect="plain">
                    <el-icon><Lock /></el-icon> 仅内部可见
                  </el-tag>
                </div>
                <div class="timeline-message-meta">
                  <span style="font-weight:600;font-size:13px;color:#374151">{{ item.sender?.displayName }}</span>
                  <el-tag size="small" type="primary" effect="plain">审核员</el-tag>
                </div>
                <div class="timeline-internal-content">{{ item.content }}</div>
              </div>

              <div v-else-if="item.type === 'REPLY'" :class="['timeline-reply-wrapper', { 'is-reviewer': isReviewer(item) }]">
                <div class="message-avatar" :style="avatarStyle(item)">
                  {{ item.sender?.displayName?.[0] || 'U' }}
                </div>
                <div class="timeline-reply-content">
                  <div class="flex-row" style="gap:8px;margin-bottom:4px">
                    <span style="font-weight:600;font-size:13px;color:#374151">{{ item.sender?.displayName }}</span>
                    <el-tag v-if="item.sender?.role === 'AUTHOR'" size="small" type="info" effect="plain">创作者</el-tag>
                    <el-tag v-else size="small" type="primary" effect="plain">审核员</el-tag>
                  </div>
                  <div class="message-content">{{ item.content }}</div>
                </div>
              </div>
            </el-timeline-item>
          </el-timeline>
        </div>

        <div class="reply-area">
          <el-form label-position="top">
            <el-form-item label="发送消息" style="margin-bottom:8px">
              <el-input
                v-model="replyText"
                type="textarea"
                :rows="3"
                placeholder="输入回复内容...（创作者可见）"
                maxlength="1000"
                show-word-limit
              />
            </el-form-item>
            <div class="flex-between">
              <div class="flex-row">
                <el-checkbox v-model="isInternal">
                  <el-icon style="margin-right:4px"><Lock /></el-icon>
                  设为内部备注（创作者不可见）
                </el-checkbox>
              </div>
              <el-button type="primary" :loading="sending" @click="sendMessage" :disabled="!replyText.trim()">
                <el-icon style="margin-right:4px"><Promotion /></el-icon>
                {{ isInternal ? '保存内部备注' : '发送给创作者' }}
              </el-button>
            </div>
          </el-form>
        </div>
      </div>
    </div>

    <el-dialog v-model="assigneeDialogVisible" title="分派申诉" width="500px">
      <el-form label-position="top">
        <el-form-item label="选择处理人">
          <el-select v-model="selectedAssignee" placeholder="请选择处理人" style="width:100%">
            <el-option
              v-for="r in reviewers"
              :key="r.id"
              :label="`${r.displayName} (@${r.username})`"
              :value="r.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="assigneeDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="assigning" @click="handleAssign" :disabled="!selectedAssignee">
          确认分派
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  ArrowLeft, User, Clock, Promotion, ArrowDown, SwitchButton, CircleCheckFilled, CircleCloseFilled,
  Paperclip, Document, Link, Switch, Right, Rank, Warning, CircleCheck, Plus, ChatDotRound,
  ChatLineSquare, Lock, Star, RefreshRight, Bell, Edit, Download, Search, InfoFilled,
  UserFilled, CheckCircle, CloseCircle,
} from '@element-plus/icons-vue';
import { useAuthStore } from '@/store/auth';
import { getAppealDetail, updateAppealStatus, sendAppealMessage, assignAppeal, getReviewers } from '@/api';

const route = useRoute();
const auth = useAuthStore();
const loading = ref(false);
const sending = ref(false);
const assigning = ref(false);
const appeal = ref(null);
const versionBefore = ref(null);
const versionAfter = ref(null);
const versionInfo = ref({ before: '', after: '', range: '' });
const linkedReview = ref(null);
const replyText = ref('');
const isInternal = ref(false);
const messagesContainer = ref(null);
const reviewers = ref([]);
const assigneeDialogVisible = ref(false);
const selectedAssignee = ref('');

const messages = computed(() => appeal.value?.messages || []);

const timelineItems = computed(() => {
  if (appeal.value?.timeline && appeal.value.timeline.length > 0) {
    return appeal.value.timeline;
  }
  const items = [];
  if (appeal.value) {
    items.push({
      id: 'submit-' + appeal.value.id,
      type: 'SYSTEM',
      timestamp: appeal.value.createdAt,
      content: `申诉于 ${formatDateTime(appeal.value.createdAt)} 提交`,
      sender: appeal.value.appellant || { displayName: '创作者' },
      isSystem: true,
      initialStatus: 'PENDING',
    });
    (appeal.value.messages || []).forEach((m) => {
      items.push({
        id: `msg-${m.id}`,
        type: m.isInternal ? 'INTERNAL_NOTE' : 'REPLY',
        timestamp: m.createdAt,
        content: m.content,
        sender: m.sender,
        isInternal: m.isInternal,
      });
    });
  }
  return items.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
});

const STATUS_LABELS = { PENDING: '待处理', UNDER_REVIEW: '处理中', APPROVED: '已通过', REJECTED: '已驳回', CLOSED: '已关闭' };

const getTimelineIcon = (item) => {
  if (item.initialStatus === 'PENDING') return Bell;
  if (item.type === 'SYSTEM') {
    if (item.statusChange === '已通过' || item.statusChange === 'APPROVED') return CheckCircle;
    if (item.statusChange === '已驳回' || item.statusChange === 'REJECTED') return CloseCircle;
    if (item.assigneeName) return UserFilled;
    return Bell;
  }
  if (item.type === 'INTERNAL_NOTE') return Lock;
  return ChatDotRound;
};

const getTimelineColor = (item) => {
  if (item.initialStatus === 'PENDING') return '#7c6ef6';
  if (item.type === 'SYSTEM') {
    if (item.statusChange === '已通过' || item.statusChange === 'APPROVED') return '#10b981';
    if (item.statusChange === '已驳回' || item.statusChange === 'REJECTED') return '#ef4444';
    if (item.statusChange === '已关闭' || item.statusChange === 'CLOSED') return '#6b7280';
    return '#7c6ef6';
  }
  if (item.type === 'INTERNAL_NOTE') return '#f59e0b';
  if (item.type === 'REPLY') {
    return item.sender?.role === 'AUTHOR' ? '#10b981' : '#3b82f6';
  }
  return '#9ca3af';
};

const isReviewer = (item) => item.sender?.role === 'ADMIN' || item.sender?.role === 'REVIEWER';

const appealStatusLabel = (s) => ({ PENDING: '待处理', UNDER_REVIEW: '处理中', APPROVED: '已通过', REJECTED: '已驳回', CLOSED: '已关闭' }[s] || s);
const appealStatusType = (s) => ({ PENDING: 'warning', UNDER_REVIEW: 'primary', APPROVED: 'success', REJECTED: 'danger', CLOSED: 'info' }[s] || '');
const appealStatusBtnType = (s) => appealStatusType(s);
const ageTag = (a) => ({ GENERAL: { type: 'success', label: 'G · 全年龄' }, TEENS: { type: 'primary', label: 'T · 青少年' }, MATURE: { type: 'warning', label: 'M · 成熟' }, ADULT: { type: 'danger', label: 'A · 成人' } }[a] || { type: 'info', label: a });
const reviewConclusionLabel = (c) => ({ APPROVED: '通过', NEEDS_REVISION: '要求修改', REJECTED: '拒绝' }[c] || c);
const reviewConclusionType = (c) => ({ APPROVED: 'success', NEEDS_REVISION: 'warning', REJECTED: 'danger' }[c] || 'info');
const formatDateTime = (t) => t ? new Date(t).toLocaleString('zh-CN') : '';

const avatarStyle = (item) => {
  const colors = { ADMIN: '#ef4444', REVIEWER: '#7c6ef6', AUTHOR: '#10b981', SYSTEM: '#6b7280' };
  return { background: colors[item?.sender?.role] || '#6b7280' };
};

const statusTagType = (statusChange) => {
  if (statusChange === '已通过') return 'success';
  if (statusChange === '已驳回') return 'danger';
  if (statusChange === '处理中') return 'primary';
  if (statusChange === '已关闭') return 'info';
  return 'warning';
};

const objEq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const diffFields = computed(() => {
  const before = versionBefore.value || {};
  const after = versionAfter.value || appeal.value?.issue || {};
  const fields = [
    { key: 'title', label: '刊物标题', type: 'text', before: before.title, after: after.title },
    { key: 'coverImage', label: '封面图片', type: 'image', before: before.coverImage, after: after.coverImage },
    { key: 'synopsis', label: '内容简介', type: 'text', before: before.synopsis, after: after.synopsis },
    { key: 'trialPages', label: '试读页', type: 'gallery', before: before.trialPages, after: after.trialPages },
    { key: 'authorStatement', label: '作者声明', type: 'text', before: before.authorStatement, after: after.authorStatement },
    { key: 'ageRating', label: '年龄分级', type: 'rating', before: before.ageRating, after: after.ageRating },
    { key: 'originalWorkTags', label: '原作标签', type: 'array', before: before.originalWorkTags, after: after.originalWorkTags },
    { key: 'contentWarnings', label: '内容警告', type: 'array', before: before.contentWarnings, after: after.contentWarnings },
  ];
  return fields.map((f) => ({
    ...f,
    changed: !objEq(f.before, f.after),
  }));
});

const highlightDiff = (beforeStr = '', afterStr = '', showAfter = true) => {
  if (beforeStr === afterStr) return showAfter ? escapeHtml(afterStr) : escapeHtml(beforeStr);
  if (!beforeStr) return showAfter ? `<span class="diff-added">${escapeHtml(afterStr)}</span>` : '<span style="color:#9ca3af">（空）</span>';
  if (!afterStr) return showAfter ? '<span style="color:#9ca3af">（空）</span>' : `<span class="diff-removed">${escapeHtml(beforeStr)}</span>`;

  const a = beforeStr.split('');
  const b = afterStr.split('');
  if (a.length > 200 || b.length > 200) {
    return showAfter
      ? `<span class="diff-added">${escapeHtml(afterStr)}</span>`
      : `<span class="diff-removed">${escapeHtml(beforeStr)}</span>`;
  }

  const max = Math.max(a.length, b.length);
  let out = '';
  for (let i = 0; i < max; i++) {
    const inA = i < a.length;
    const inB = i < b.length;
    if (inA && inB && a[i] === b[i]) {
      out += escapeHtml(showAfter ? b[i] : a[i]);
    } else if (showAfter && inB) {
      out += `<span class="diff-added">${escapeHtml(b[i])}</span>`;
    } else if (!showAfter && inA) {
      out += `<span class="diff-removed">${escapeHtml(a[i])}</span>`;
    }
  }
  return out;
};

const escapeHtml = (s) => {
  if (s === null || s === undefined) return '';
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
};

const scrollToBottom = async () => {
  await nextTick();
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
  }
};

const loadDetail = async () => {
  loading.value = true;
  try {
    const [data, reviewerList] = await Promise.all([
      getAppealDetail(route.params.id),
      getReviewers(),
    ]);
    appeal.value = data;
    versionBefore.value = data.versionBefore;
    versionAfter.value = data.versionAfter;
    versionInfo.value = data.versionInfo || { before: '', after: '', range: '' };
    linkedReview.value = data.linkedReview || null;
    reviewers.value = reviewerList || [];
    if (data.status === 'PENDING') {
      await updateAppealStatus(data.id, 'UNDER_REVIEW', '');
      appeal.value.status = 'UNDER_REVIEW';
    }
    await scrollToBottom();
  } finally {
    loading.value = false;
  }
};

const openAssignDialog = () => {
  selectedAssignee.value = appeal.value?.assignee?.id || '';
  assigneeDialogVisible.value = true;
};

const handleAssign = async () => {
  if (!selectedAssignee.value) return;
  assigning.value = true;
  try {
    await assignAppeal(appeal.value.id, selectedAssignee.value);
    const assignee = reviewers.value.find((r) => r.id === selectedAssignee.value);
    appeal.value.assignee = assignee || null;
    assigneeDialogVisible.value = false;
    ElMessage.success('分派成功');
    await loadDetail();
  } finally {
    assigning.value = false;
  }
};

const showStatusNoteDialog = async (cmd) => {
  try {
    const { value: note } = await ElMessageBox.prompt(
      `确认将此申诉状态更改为「${appealStatusLabel(cmd)}」？`,
      '状态变更',
      {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        type: cmd === 'APPROVED' ? 'success' : cmd === 'REJECTED' ? 'error' : 'warning',
        inputPlaceholder: '请输入备注（可选）',
        inputType: 'textarea',
        inputValue: '',
        inputValidator: (value) => true,
      }
    );
    return note || '';
  } catch (e) {
    if (e !== 'cancel') console.error(e);
    return null;
  }
};

const handleStatusChange = async (cmd) => {
  try {
    let note = '';
    if (cmd === 'APPROVED' || cmd === 'REJECTED') {
      const result = await showStatusNoteDialog(cmd);
      if (result === null) return;
      note = result;
    } else {
      await ElMessageBox.confirm(
        `确认将此申诉状态更改为「${appealStatusLabel(cmd)}」？`,
        '状态变更',
        { confirmButtonText: '确认', cancelButtonText: '取消', type: 'warning' }
      );
    }
    await updateAppealStatus(appeal.value.id, cmd, note);
    appeal.value.status = cmd;
    ElMessage.success('状态已更新');
    await loadDetail();
  } catch (e) { if (e !== 'cancel') console.error(e); }
};

const sendMessage = async () => {
  if (!replyText.value.trim()) return;
  sending.value = true;
  try {
    const isInternalValue = isInternal.value;
    await sendAppealMessage(appeal.value.id, replyText.value.trim(), isInternalValue);
    replyText.value = '';
    isInternal.value = false;
    ElMessage.success(isInternalValue ? '内部备注已保存' : '消息已发送');
    await loadDetail();
  } finally {
    sending.value = false;
  }
};

onMounted(loadDetail);
</script>

<style scoped>
.appeal-info-card { background: linear-gradient(135deg, #ffffff 0%, #fafbff 100%); }
.appeal-info-row { margin-bottom: 8px; }
.appeal-info-main { width: 100%; }
.appeal-title-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}
.appeal-info-label { font-size: 14px; color: #6b7280; font-weight: 500; }
.appeal-info-title { font-size: 18px; font-weight: 700; color: #1f2937; flex: 1; }
.status-tag { margin-left: auto; }
.appeal-meta-row {
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
}
.appeal-meta-item {
  font-size: 13px;
  color: #6b7280;
  display: flex;
  align-items: center;
  gap: 4px;
}
.appeal-meta-item strong { color: #374151; font-weight: 600; }
.info-section { margin-top: 16px; }
.file-download-btn { margin-right: 8px; }
.linked-review-card {
  padding: 14px 16px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-left: 4px solid #7c6ef6;
  border-radius: 0 8px 8px 0;
}
.linked-review-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}
.reviewer-name {
  font-weight: 600;
  color: #374151;
  display: flex;
  align-items: center;
  gap: 4px;
}
.review-time {
  font-size: 12px;
  color: #9ca3af;
  flex: 1;
}
.review-suggestion {
  line-height: 1.8;
  color: #374151;
  font-size: 14px;
  padding-top: 10px;
  border-top: 1px dashed #e5e7eb;
}
.empty-review {
  padding: 12px 16px;
  background: #f9fafb;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.appeal-description {
  padding: 14px 16px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-left: 4px solid #7c6ef6;
  border-radius: 0 8px 8px 0;
  line-height: 1.8;
  color: #374151;
  font-size: 14px;
}

.version-compare-header {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  margin-bottom: 20px;
  padding: 16px;
  background: linear-gradient(135deg, #f8f9ff 0%, #f0f0ff 100%);
  border-radius: 12px;
}
.version-badge {
  padding: 10px 20px;
  border-radius: 20px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
}
.version-badge.old {
  background: #fef3c7;
  color: #92400e;
}
.version-badge.new {
  background: #d1fae5;
  color: #065f46;
}
.version-compare-header .vs-icon {
  width: 48px;
  height: 48px;
  background: #fff;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(124, 110, 246, 0.2);
  padding: 0;
}

.version-info {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  padding: 10px 0 20px;
}
.version-card {
  padding: 18px 28px;
  border-radius: 12px;
  text-align: center;
  min-width: 180px;
}
.version-card.old { background: #fef2f2; border: 2px solid #fecaca; }
.version-card.new { background: #ecfdf5; border: 2px solid #a7f3d0; }
.ver-label { font-size: 12px; color: #6b7280; }
.ver-num { font-size: 26px; font-weight: 700; margin: 4px 0; }
.version-card.old .ver-num { color: #b91c1c; }
.version-card.new .ver-num { color: #047857; }
.ver-time { font-size: 11px; color: #9ca3af; }
.ver-summary { font-size: 12px; color: #374151; margin-top: 6px; padding-top: 6px; border-top: 1px dashed rgba(0,0,0,0.1); }
.vs-icon { padding: 0 8px; }
.vs-icon-sm { display: flex; align-items: center; padding: 0 10px; }

.diff-fields { display: flex; flex-direction: column; gap: 18px; }
.diff-field-item {
  padding: 16px;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  background: #fafafa;
}
.diff-field-item.changed {
  border-color: #fbbf24;
  background: #fffbeb;
}
.diff-field-header { margin-bottom: 14px; }
.diff-text-row, .diff-image-row, .diff-rating-row, .diff-gallery-row {
  display: flex;
  gap: 16px;
  align-items: stretch;
}
.diff-col { flex: 1; }
.diff-col-label {
  font-size: 12px;
  font-weight: 600;
  color: #6b7280;
  margin-bottom: 8px;
  padding-bottom: 4px;
  border-bottom: 2px solid #e5e7eb;
}
.diff-col.old .diff-col-label { border-bottom-color: #fca5a5; color: #b91c1c; }
.diff-col.new .diff-col-label { border-bottom-color: #6ee7b7; color: #047857; }
.diff-image { width: 140px; height: 188px; border-radius: 8px; overflow: hidden; }
.diff-img-col { display: flex; flex-direction: column; flex: 1; max-width: 200px; }
.diff-page { aspect-ratio: 3/4; border-radius: 6px; overflow: hidden; }
.rating-card {
  flex: 1;
  padding: 20px;
  border-radius: 12px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 100px;
}
.rating-card.old {
  background: #fef2f2;
  border: 2px solid #fecaca;
}
.rating-card.new {
  background: #ecfdf5;
  border: 2px solid #a7f3d0;
}
.rating-display {
  display: flex;
  align-items: center;
  justify-content: center;
}

.timeline-container {
  max-height: 500px;
  overflow-y: auto;
  padding: 8px 4px 8px 16px;
  margin-bottom: 20px;
  border: 1px solid #f0f0f0;
  border-radius: 10px;
  background: #fcfcfd;
}
.timeline-container :deep(.el-timeline-item__timestamp) {
  font-size: 12px;
  color: #9ca3af;
}
.timeline-container :deep(.el-timeline-item__dot) {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: none;
}
.timeline-system-card {
  padding: 14px 16px;
  background: linear-gradient(135deg, #f0f0ff 0%, #e8e8ff 100%);
  border-radius: 10px;
  border: 1px solid #e0e0ff;
  margin-bottom: 8px;
}
.timeline-system-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.timeline-system-title {
  font-weight: 600;
  color: #6b62d6;
  font-size: 14px;
}
.timeline-system-content {
  color: #4b5563;
  font-size: 13px;
  line-height: 1.6;
}
.timeline-system-note {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed #c7c7f5;
  color: #6b7280;
  font-size: 13px;
  display: flex;
  align-items: flex-start;
  gap: 6px;
}
.timeline-system-operator {
  margin-top: 6px;
  color: #6b7280;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.timeline-internal-card {
  padding: 14px 16px;
  background: #fffbeb;
  border: 2px solid #fbbf24;
  border-radius: 10px;
  margin-bottom: 8px;
}
.timeline-internal-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.timeline-internal-title {
  font-weight: 600;
  color: #d97706;
  font-size: 14px;
}
.timeline-internal-content {
  color: #78350f;
  font-size: 13px;
  line-height: 1.6;
  padding: 8px 12px;
  background: rgba(251, 191, 36, 0.1);
  border-radius: 6px;
  margin-top: 8px;
}
.timeline-message-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}
.timeline-reply-wrapper {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
  align-items: flex-start;
}
.timeline-reply-wrapper.is-reviewer {
  flex-direction: row;
}
.timeline-reply-content {
  flex: 1;
  max-width: 70%;
}
.message-bubble {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
  align-items: flex-start;
}
.message-bubble.self {
  flex-direction: row-reverse;
}
.message-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: 600;
  font-size: 14px;
  flex-shrink: 0;
}
.message-content {
  padding: 10px 14px;
  background: #f3f4f6;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.6;
  color: #374151;
  word-break: break-word;
}
.message-bubble.self .message-content {
  background: #7c6ef6;
  color: #fff;
}
.message-content.internal {
  background: #fffbeb;
  border: 1px solid #fbbf24;
  color: #78350f;
}
.message-meta {
  font-size: 11px;
  color: #9ca3af;
  margin-top: 4px;
}
.reply-area {
  padding-top: 16px;
  border-top: 1px dashed #e5e7eb;
}
.info-label {
  font-size: 13px;
  font-weight: 600;
  color: #374151;
  display: flex;
  align-items: center;
  gap: 4px;
}
.system-message {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 16px;
  margin: 8px 0 16px;
  background: linear-gradient(135deg, #f0f0ff 0%, #e8e8ff 100%);
  border-radius: 8px;
  font-size: 13px;
  color: #6b62d6;
  font-weight: 500;
}
.system-message span {
  flex: 1;
  text-align: center;
}
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  color: #9ca3af;
}
.section-divider {
  height: 1px;
  background: #e5e7eb;
  margin: 16px 0;
}
.mb-8 {
  margin-bottom: 8px;
}
.flex-row {
  display: flex;
  align-items: center;
}
.flex-between {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.page-container {
  padding: 20px;
}
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}
.page-title {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  color: #1f2937;
}
.card {
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}
.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.tag-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.diff-added {
  background: #d1fae5;
  color: #065f46;
  padding: 1px 2px;
  border-radius: 3px;
}
.diff-removed {
  background: #fee2e2;
  color: #991b1b;
  text-decoration: line-through;
  padding: 1px 2px;
  border-radius: 3px;
}
.trial-page-gallery {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.trial-page-item {
  width: 100px;
  height: 133px;
  border-radius: 6px;
  overflow: hidden;
}
</style>
