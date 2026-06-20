<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <el-button link @click="$router.back()" style="padding:0;margin-right:8px">
          <el-icon :size="18"><ArrowLeft /></el-icon> 返回列表
        </el-button>
        <h2 class="page-title" style="display:inline-block">审核详情</h2>
      </div>
      <div class="flex-row">
        <el-tag v-if="issue" :type="reviewTypeTag(issue.reviewType).type" effect="light" size="large">
          <el-icon style="margin-right:4px"><component :is="reviewTypeTag(issue.reviewType).icon" /></el-icon>
          {{ reviewTypeTag(issue.reviewType).label }}
        </el-tag>
        <el-tag v-if="issue" :type="statusTag(issue.status).type" effect="dark" size="large">
          {{ statusTag(issue.status).label }}
        </el-tag>
      </div>
    </div>

    <div v-loading="loading">
      <div v-if="issue" class="issue-header card">
        <div class="flex-row" style="gap:24px;align-items:flex-start">
          <el-image
            :src="issue.coverImage"
            :preview-src-list="[issue.coverImage]"
            class="cover-big"
            fit="cover"
          />
          <div style="flex:1;min-width:0">
            <div class="flex-between mb-12">
              <h3 class="issue-title-main">{{ issue.title }}</h3>
              <div class="flex-row">
                <el-tag :type="ageTag(issue.ageRating).type" size="large" effect="dark">
                  {{ ageTag(issue.ageRating).label }}
                </el-tag>
                <el-tag size="large" type="info" effect="plain">v{{ issue.version }}</el-tag>
                <el-tag v-if="issue.priority" :type="priorityTag(issue.priority).type" effect="light" size="large">
                  优先级：{{ priorityTag(issue.priority).label }}
                </el-tag>
                <el-tag v-if="issue.assignee" type="info" effect="plain" size="large">
                  <el-icon><User /></el-icon>
                  处理人：{{ issue.assignee.displayName }}
                </el-tag>
              </div>
            </div>

            <div class="info-grid">
              <div class="info-item">
                <span class="info-label">创作者</span>
                <span class="info-value">
                  <el-icon><User /></el-icon>
                  {{ issue.author?.displayName }} <span style="color:#9ca3af">@{{ issue.author?.username }}</span>
                </span>
              </div>
              <div class="info-item">
                <span class="info-label">提交时间</span>
                <span class="info-value">{{ formatDateTime(issue.createdAt) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">最后更新</span>
                <span class="info-value">{{ formatDateTime(issue.updatedAt) }}</span>
              </div>
              <div class="info-item" v-if="issue.reportCount > 0">
                <span class="info-label">举报次数</span>
                <span class="info-value" style="color:#ef4444;font-weight:600">
                  <el-icon><Warning /></el-icon> {{ issue.reportCount }} 次
                </span>
              </div>
            </div>

            <div class="mt-16">
              <div class="info-label mb-8">原作标签</div>
              <div class="tag-group">
                <el-tag v-for="t in issue.originalWorkTags" :key="t" type="primary" effect="plain" round>{{ t }}</el-tag>
              </div>
            </div>

            <div class="mt-16" v-if="issue.contentWarnings && issue.contentWarnings.length">
              <div class="info-label mb-8">内容警告</div>
              <div class="tag-group">
                <el-tag v-for="w in issue.contentWarnings" :key="w" type="danger" effect="light" round>
                  <el-icon><WarningFilled /></el-icon> {{ w }}
                </el-tag>
              </div>
            </div>

            <div v-if="issue.reviewType === 'REPORT' && issue.reportReason" class="report-reason mt-16">
              <el-icon color="#ef4444"><Warning /></el-icon>
              <strong>举报理由：</strong>{{ issue.reportReason }}
            </div>
          </div>
        </div>
      </div>

      <div v-if="issue" class="flex-row mb-16" style="gap:10px;flex-wrap:wrap">
        <el-tag
          v-for="(t, idx) in checkItems"
          :key="t.key"
          class="check-nav-tag"
          :class="{ active: activeCheck === idx }"
          :type="checkResultClass(form[t.key])"
          effect="light"
          round
          @click="scrollToCheck(idx)"
          style="cursor:pointer"
        >
          <el-icon style="margin-right:4px"><component :is="t.icon" /></el-icon>
          {{ t.label }}
          <el-icon v-if="form[t.key] === 'PASS'" style="margin-left:2px;color:#10b981"><CircleCheckFilled /></el-icon>
          <el-icon v-else-if="form[t.key] === 'FAIL'" style="margin-left:2px;color:#ef4444"><CircleCloseFilled /></el-icon>
        </el-tag>
      </div>

      <div v-if="issue" class="card" v-for="(item, idx) in checkItems" :key="item.key" :ref="(el) => checkRefs[idx] = el">
        <div class="card-title">
          <el-icon :color="iconColor(item)"><component :is="item.icon" /></el-icon>
          {{ idx + 1 }}. {{ item.label }}
          <div style="margin-left:auto;display:flex;gap:8px">
            <el-radio-group v-model="form[item.key]" size="default" @change="onItemCheckChange(item.key)">
              <el-radio-button value="PASS">
                <el-icon style="vertical-align:-2px;margin-right:3px;color:#10b981"><CircleCheck /></el-icon>通过
              </el-radio-button>
              <el-radio-button value="FAIL">
                <el-icon style="vertical-align:-2px;margin-right:3px;color:#ef4444"><CircleClose /></el-icon>不通过
              </el-radio-button>
              <el-radio-button value="PENDING">待确认</el-radio-button>
            </el-radio-group>
          </div>
        </div>

        <div :class="['check-content', { 'has-fail': form[item.key] === 'FAIL' }]">
          <template v-if="item.key === 'coverCheck'">
            <div class="flex-row" style="gap:20px;align-items:flex-start">
              <el-image :src="issue.coverImage" class="cover-preview" fit="cover" :preview-src-list="[issue.coverImage]" />
              <div>
                <div class="section-label">封面规范要求：</div>
                <ul class="spec-list">
                  <li>清晰度不低于 72DPI，建议尺寸 1200×1600 像素</li>
                  <li>不得包含违规、敏感或写实暴力元素</li>
                  <li>无模糊、拉伸、水印遮挡问题</li>
                </ul>
              </div>
            </div>
          </template>

          <template v-else-if="item.key === 'synopsisCheck'">
            <div class="content-box">
              <div class="section-label">内容简介（{{ issue.synopsis.length }} 字）</div>
              <div class="content-text">{{ issue.synopsis }}</div>
              <div class="section-label mt-16">规范要求：</div>
              <ul class="spec-list">
                <li>不少于 50 字，准确描述刊物内容</li>
                <li>不含广告、外链、联系方式</li>
                <li>不与实际内容严重不符</li>
              </ul>
            </div>
          </template>

          <template v-else-if="item.key === 'trialPagesCheck'">
            <div>
              <div class="section-label mb-12">试读页（共 {{ issue.trialPages.length }} 页）</div>
              <div class="trial-page-gallery">
                <div
                  v-for="(p, pIdx) in issue.trialPages"
                  :key="pIdx"
                  class="trial-page-item"
                  @click="previewTrialPage(pIdx)"
                >
                  <el-image :src="p" fit="cover" style="width:100%;height:100%" />
                  <div class="page-index">第 {{ pIdx + 1 }} 页</div>
                </div>
              </div>
              <el-image-viewer
                v-if="showViewer"
                :url-list="issue.trialPages"
                :initial-index="viewerIndex"
                @close="showViewer = false"
              />
              <div class="section-label mt-16">规范要求：</div>
              <ul class="spec-list">
                <li>不少于 1 页，不超过 5 页</li>
                <li>含剧透内容需标注【剧透注意】</li>
                <li>图片质量符合要求，无乱码</li>
              </ul>
            </div>
          </template>

          <template v-else-if="item.key === 'statementCheck'">
            <div class="content-box">
              <div class="section-label">作者声明</div>
              <div class="content-text">{{ issue.authorStatement }}</div>
              <div class="section-label mt-16">规范要求：</div>
              <ul class="spec-list">
                <li>必须包含版权声明（同人/非官方等）</li>
                <li>免责声明（非商业用途等）</li>
              </ul>
            </div>
          </template>

          <template v-else-if="item.key === 'ageRatingCheck'">
            <div class="rating-grid">
              <div
                v-for="r in ageRatings"
                :key="r.value"
                :class="['rating-card', { active: issue.ageRating === r.value, suggested: form.ageRating === 'FAIL' && r.suggestedFor === issue.ageRating }]"
              >
                <el-tag :type="r.type" effect="dark" size="large">{{ r.short }}</el-tag>
                <div class="rating-name">{{ r.label }}</div>
                <div class="rating-desc">{{ r.desc }}</div>
              </div>
            </div>
            <div class="section-label mt-16">规范要求：</div>
            <ul class="spec-list">
              <li>分级需与实际内容相符</li>
              <li>成人内容严禁标为青少年或全年龄</li>
            </ul>
          </template>

          <template v-else-if="item.key === 'tagsCheck'">
            <div class="content-box">
              <div class="section-label">原作标签（{{ issue.originalWorkTags.length }} 个）</div>
              <div class="tag-group mb-16">
                <el-tag v-for="t in issue.originalWorkTags" :key="t" type="primary" size="large">{{ t }}</el-tag>
                <el-tag v-if="!issue.originalWorkTags.length" type="info">无标签</el-tag>
              </div>
              <div class="section-label">规范要求：</div>
              <ul class="spec-list">
                <li>至少 1 个原作相关标签</li>
                <li>不超过 5 个标签</li>
                <li>准确对应原作名称，无误导性标签</li>
              </ul>
            </div>
          </template>

          <template v-else-if="item.key === 'warningsCheck'">
            <div class="content-box">
              <div class="section-label">内容警告 / 敏感提示（{{ issue.contentWarnings.length }} 项）</div>
              <div class="tag-group mb-16">
                <el-tag v-for="w in issue.contentWarnings" :key="w" type="danger" effect="light" size="large">
                  <el-icon><WarningFilled /></el-icon> {{ w }}
                </el-tag>
                <el-tag v-if="!issue.contentWarnings.length" type="info">未设置</el-tag>
              </div>
              <div class="section-label">规范要求：</div>
              <ul class="spec-list">
                <li>实际包含对应内容时必须标注</li>
                <li>分级较高的刊物应有对应警告</li>
                <li>成人级别需要更详细的警告说明</li>
              </ul>
            </div>
          </template>

          <div v-if="form[item.key] === 'FAIL'" class="fail-reason-section mt-16">
            <div class="section-label mb-8" style="color:#ef4444">
              <el-icon style="margin-right:4px"><WarningFilled /></el-icon>
              请选择不通过原因（可多选）
            </div>
            <el-checkbox-group v-model="form.reasonMappings[item.key]">
              <el-checkbox
                v-for="r in getFilteredReasons(item.key)"
                :key="r.id"
                :label="r.reason"
                border
                style="margin:0 10px 10px 0"
              >
                {{ r.reason }}
              </el-checkbox>
            </el-checkbox-group>
            <div v-if="!form.reasonMappings[item.key] || form.reasonMappings[item.key].length === 0" class="reason-empty-tip">
              <el-icon><CircleCloseFilled /></el-icon>
              请至少选择一个原因
            </div>
          </div>
        </div>
      </div>

      <div v-if="issue && (issue.reports && issue.reports.length > 0)" class="card mt-16">
        <div class="card-title">
          <el-icon color="#ef4444"><Warning /></el-icon>
          读者举报详情（共 {{ issue.reports.length }} 条）
        </div>
        <el-table :data="issue.reports" stripe>
          <el-table-column label="举报人" width="120">
            <template #default="{ row }">{{ row.reporterName || '匿名' }}</template>
          </el-table-column>
          <el-table-column label="举报理由" prop="reason" width="140" />
          <el-table-column label="详细说明" prop="details" min-width="260" show-overflow-tooltip />
          <el-table-column label="联系方式" width="180">
            <template #default="{ row }">{{ row.contact || '-' }}</template>
          </el-table-column>
          <el-table-column label="时间" width="160" align="center">
            <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
          </el-table-column>
          <el-table-column label="状态" width="100" align="center">
            <template #default="{ row }">
              <el-tag size="small" :type="row.status === 'PENDING' ? 'warning' : 'success'">
                {{ row.status === 'PENDING' ? '待处理' : '已处理' }}
              </el-tag>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <div v-if="issue && issue.reviewRecords && issue.reviewRecords.length > 0" class="card mt-16">
        <div class="card-title">
          <el-icon color="#3b82f6"><Document /></el-icon>
          历史审核记录（共 {{ issue.reviewRecords.length }} 次）
        </div>
        <el-timeline>
          <el-timeline-item
            v-for="r in issue.reviewRecords"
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
              <div v-if="r.reasonMappings" class="check-results mb-8">
                <div class="info-label">逐项检查结果：</div>
                <div class="check-grid">
                  <div v-for="(check, key) in checkResultMap" :key="key" class="check-item">
                    <span class="check-name">{{ check.label }}</span>
                    <el-tag v-if="r[key] === 'PASS'" size="small" type="success" effect="plain">
                      <el-icon><CircleCheck /></el-icon> 通过
                    </el-tag>
                    <el-tag v-else-if="r[key] === 'FAIL'" size="small" type="danger" effect="plain">
                      <el-icon><CircleClose /></el-icon> 不通过
                    </el-tag>
                    <el-tag v-else size="small" type="info" effect="plain">待确认</el-tag>
                    <div v-if="r.reasonMappings[key] && r.reasonMappings[key].length > 0" class="fail-reasons">
                      <el-tag v-for="reason in r.reasonMappings[key]" :key="reason" size="small" type="danger" effect="dark">{{ reason }}</el-tag>
                    </div>
                  </div>
                </div>
              </div>
              <div v-if="r.selectedReasons && r.selectedReasons.length" class="mb-8">
                <div class="section-label">问题原因：</div>
                <div class="tag-group mt-8">
                  <el-tag v-for="s in r.selectedReasons" :key="s" size="small" type="danger" effect="plain">{{ s }}</el-tag>
                </div>
              </div>
              <div v-if="r.reviewNote" class="mb-8">
                <div class="section-label">审核备注：</div>
                <div class="content-text mt-8">{{ r.reviewNote }}</div>
              </div>
              <div v-if="r.suggestionToAuthor">
                <div class="section-label">给作者的修改建议：</div>
                <div class="suggestion-box mt-8">
                  <el-icon><ChatDotRound /></el-icon>
                  <div>{{ r.suggestionToAuthor }}</div>
                </div>
              </div>
            </div>
          </el-timeline-item>
        </el-timeline>
      </div>

      <div v-if="issue" class="card mt-16" id="submitSection">
        <div class="card-title" style="font-size:18px">
          <el-icon color="#7c6ef6"><EditPen /></el-icon>
          提交审核结果
        </div>

        <el-form :model="form" label-width="110px" label-position="top">
          <div class="form-row">
            <label class="form-label">
              <el-icon style="margin-right:4px"><CircleCheck /></el-icon>
              整体判定
            </label>
            <el-radio-group v-model="form.overallResult" size="large">
              <el-radio-button value="PASS" style="--el-button-hover-text-color:#10b981;--el-button-active-text-color:#10b981">
                <el-icon style="vertical-align:-2px;margin-right:4px;color:#10b981"><CircleCheckFilled /></el-icon>
                <strong>通过上架</strong>
              </el-radio-button>
              <el-radio-button value="FAIL" style="--el-button-hover-text-color:#ef4444;--el-button-active-text-color:#ef4444">
                <el-icon style="vertical-align:-2px;margin-right:4px;color:#ef4444"><CircleCloseFilled /></el-icon>
                <strong>退回修改</strong>
              </el-radio-button>
            </el-radio-group>
          </div>

          <div class="form-row" v-if="form.overallResult === 'FAIL'">
            <label class="form-label">
              <el-icon style="margin-right:4px;color:#ef4444"><WarningFilled /></el-icon>
              问题原因（可多选，预设模板）
            </label>
            <div v-for="(items, cat) in reasonTemplates.grouped" :key="cat" class="reason-group">
              <div class="reason-category">{{ cat }}</div>
              <el-checkbox-group v-model="form.selectedReasons">
                <el-checkbox
                  v-for="r in items"
                  :key="r.id"
                  :label="r.reason"
                  border
                  style="margin:0 10px 10px 0"
                >
                  {{ r.reason }}
                </el-checkbox>
              </el-checkbox-group>
            </div>
            <el-alert
              v-if="!form.selectedReasons.length && form.overallResult === 'FAIL'"
              type="warning"
              :closable="false"
              show-icon
              title="请至少选择一个问题原因，便于作者定位问题"
              style="margin-top:8px"
            />
          </div>

          <div class="form-row">
            <label class="form-label">
              <el-icon style="margin-right:4px"><Memo /></el-icon>
              审核备注（内部记录，作者不可见）
            </label>
            <el-input
              v-model="form.reviewNote"
              type="textarea"
              :rows="3"
              placeholder="例如：整体质量不错，仅分级部分需要调整。下次重审可重点检查..."
              maxlength="1000"
              show-word-limit
            />
          </div>

          <div class="form-row">
            <label class="form-label">
              <el-icon style="margin-right:4px;color:#7c6ef6"><ChatLineRound /></el-icon>
              给作者的修改建议
              <span style="color:#ef4444;font-weight:400;font-size:12px;margin-left:6px">（作者可见，请规范用语）</span>
            </label>
            <el-input
              v-model="form.suggestionToAuthor"
              type="textarea"
              :rows="5"
              placeholder="请使用礼貌、专业的用语，逐条说明需要修改的内容和原因。例如：&#10;&#10;您好！感谢投稿。本次审核有以下需要调整的地方：&#10;1. 分级部分：建议根据内容调整为M级&#10;2. 内容警告：补充具体的警告项&#10;&#10;修改后可重新提交审核，期待您的作品~"
              maxlength="2000"
              show-word-limit
            />
            <div class="quick-actions mt-8">
              <el-button size="small" plain @click="fillSuggestionTemplate('encourage')">💡 鼓励语气模板</el-button>
              <el-button size="small" plain @click="fillSuggestionTemplate('issues')">📝 逐条问题模板</el-button>
              <el-button size="small" plain @click="fillSuggestionTemplate('pass')">✅ 通过致谢模板</el-button>
            </div>
          </div>

          <div v-if="pendingCount > 0 || failCount > 0" class="submit-warning mb-16">
            <el-alert v-if="pendingCount > 0" :title="`还有 ${pendingCount} 项未完成检查`" type="warning" :closable="false" show-icon />
            <el-alert v-else-if="failCount > 0 && form.overallResult === 'PASS'" title="整体通过时不能存在不通过项" type="error" :closable="false" show-icon />
          </div>
          <div class="flex-row" style="justify-content:flex-end;gap:12px;margin-top:24px;padding-top:20px;border-top:1px solid #f0f0f0">
            <el-button size="large" @click="$router.back()">取消</el-button>
            <el-button size="large" type="primary" :loading="submitting" @click="submitReview">
              <el-icon style="margin-right:4px"><Promotion /></el-icon>
              提交审核结果
            </el-button>
          </div>
        </el-form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, nextTick, computed } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  ArrowLeft, User, Warning, WarningFilled, EditPen, Document, Memo, ChatLineRound, Promotion,
  CircleCheck, CircleCheckFilled, CircleClose, CircleCloseFilled, ChatDotRound,
  Picture, Reading, DocumentCopy, Stamp, CollectionTag, Bell, RefreshRight, Flag,
} from '@element-plus/icons-vue';
import { getIssueDetail, submitReview as submitReviewApi, getReviewReasonTemplates } from '@/api';

const route = useRoute();
const loading = ref(false);
const submitting = ref(false);
const issue = ref(null);
const reasonTemplates = ref({ grouped: {}, list: [] });
const showViewer = ref(false);
const viewerIndex = ref(0);
const activeCheck = ref(0);
const checkRefs = ref([]);

const checkItems = [
  { key: 'coverCheck', label: '封面图片', icon: Picture },
  { key: 'synopsisCheck', label: '内容简介', icon: Reading },
  { key: 'trialPagesCheck', label: '试读页', icon: DocumentCopy },
  { key: 'statementCheck', label: '作者声明', icon: Document },
  { key: 'ageRatingCheck', label: '年龄分级', icon: Stamp },
  { key: 'tagsCheck', label: '原作标签', icon: CollectionTag },
  { key: 'warningsCheck', label: '敏感提示', icon: Bell },
];

const checkFields = ['coverCheck', 'synopsisCheck', 'trialPagesCheck', 'statementCheck', 'ageRatingCheck', 'tagsCheck', 'warningsCheck'];

const checkResultMap = {
  coverCheck: { label: '封面检查' },
  synopsisCheck: { label: '简介检查' },
  trialPagesCheck: { label: '试读页检查' },
  statementCheck: { label: '作者声明检查' },
  ageRatingCheck: { label: '年龄分级检查' },
  tagsCheck: { label: '原作标签检查' },
  warningsCheck: { label: '敏感提示检查' },
};

const form = reactive({
  overallResult: 'PENDING',
  coverCheck: 'PENDING',
  synopsisCheck: 'PENDING',
  trialPagesCheck: 'PENDING',
  statementCheck: 'PENDING',
  ageRatingCheck: 'PENDING',
  tagsCheck: 'PENDING',
  warningsCheck: 'PENDING',
  selectedReasons: [],
  reasonMappings: {
    coverCheck: [],
    synopsisCheck: [],
    trialPagesCheck: [],
    statementCheck: [],
    ageRatingCheck: [],
    tagsCheck: [],
    warningsCheck: [],
  },
  reviewNote: '',
  suggestionToAuthor: '',
});

const checkItemCategories = {
  coverCheck: ['封面'],
  synopsisCheck: ['简介'],
  trialPagesCheck: ['试读页'],
  statementCheck: ['作者声明'],
  ageRatingCheck: ['分级相关'],
  tagsCheck: ['标签'],
  warningsCheck: ['分级相关', '合规', '其他'],
};

const getFilteredReasons = (key) => {
  const categories = checkItemCategories[key] || [];
  const allReasons = reasonTemplates.value.list || [];
  const filtered = allReasons.filter(r => categories.includes(r.category));
  return filtered.length > 0 ? filtered : allReasons;
};

const ageRatings = [
  { value: 'GENERAL', short: 'G', label: '全年龄', type: 'success', desc: '无任何敏感内容，适合所有读者', suggestedFor: 'TEENS' },
  { value: 'TEENS', short: 'T', label: '青少年', type: 'primary', desc: '轻微暴力/情感描写，13+', suggestedFor: 'MATURE' },
  { value: 'MATURE', short: 'M', label: '成熟', type: 'warning', desc: '中度暴力/复杂主题，16+', suggestedFor: 'ADULT' },
  { value: 'ADULT', short: 'A', label: '成人', type: 'danger', desc: '仅限成人阅读，18+', suggestedFor: null },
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
    NEW_SUBMISSION: { type: 'success', label: '新刊投稿', icon: Flag },
    RESUBMISSION: { type: 'primary', label: '修改重审', icon: RefreshRight },
    REPORT: { type: 'danger', label: '读者举报', icon: Warning },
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
const checkResultClass = (v) => ({ PASS: 'success', FAIL: 'danger', PENDING: 'info' }[v] || 'info');
const iconColor = (item) => ({ PASS: '#10b981', FAIL: '#ef4444', PENDING: '#6b7280' }[form[item.key]]);

const pendingCount = computed(() => checkFields.filter(f => form[f] === 'PENDING' || !form[f]).length);
const failCount = computed(() => checkFields.filter(f => form[f] === 'FAIL').length);

const priorityTag = (p) => {
  const map = { LOW: { type: 'info', label: '低' }, NORMAL: { type: 'info', label: '普通' }, HIGH: { type: 'warning', label: '高' }, URGENT: { type: 'danger', label: '紧急' } };
  return map[p] || { type: 'info', label: p };
};

const formatDateTime = (t) => t ? new Date(t).toLocaleString('zh-CN') : '';

const scrollToCheck = async (idx) => {
  activeCheck.value = idx;
  await nextTick();
  checkRefs.value[idx]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

const previewTrialPage = (idx) => {
  viewerIndex.value = idx;
  showViewer.value = true;
};

const onItemCheckChange = (key) => {
  if (form[key] !== 'FAIL') {
    form.reasonMappings[key] = [];
  }
  const fails = checkItems.filter((i) => form[i.key] === 'FAIL').length;
  const passes = checkItems.filter((i) => form[i.key] === 'PASS').length;
  if (fails > 0) form.overallResult = 'FAIL';
  else if (passes === checkItems.length) form.overallResult = 'PASS';
};

const fillSuggestionTemplate = (type) => {
  const name = issue.value.author?.displayName || '作者';
  if (type === 'encourage') {
    form.suggestionToAuthor = `您好${name}！感谢您的投稿~\n\n您的作品整体质量非常不错，编辑部都很喜欢！不过在部分细节上还需要做些调整，以便顺利上架：\n\n`;
  } else if (type === 'issues') {
    form.suggestionToAuthor = `您好${name}，本次审核有以下需要调整的地方：\n\n`;
    let idx = 1;
    checkItems.forEach(item => {
      if (form[item.key] === 'FAIL') {
        const reasons = form.reasonMappings[item.key] || [];
        const reasonText = reasons.length > 0 ? reasons.join('；') : '请根据审核反馈调整';
        form.suggestionToAuthor += `${idx}. 【${item.label}】${reasonText}\n`;
        idx++;
      }
    });
    form.suggestionToAuthor += `\n修改完成后可重新提交审核，如有疑问欢迎通过申诉渠道沟通。期待您修改后的作品~ ✨`;
  } else if (type === 'pass') {
    form.suggestionToAuthor = `您好${name}！\n\n恭喜！您的作品已通过审核，即将上架。感谢您为读者带来这么棒的作品！\n\n后续如有任何问题，欢迎随时与平台联系。期待您的下一部作品~ 🎉`;
  }
};

const submitReview = async () => {
  try {
    if (form.overallResult === 'PENDING') {
      ElMessage.warning('请先做出整体判定（通过/退回修改）');
      return;
    }
    if (form.overallResult === 'FAIL' && !form.selectedReasons.length) {
      ElMessage.warning('请至少选择一个问题原因');
      return;
    }
    if (!form.suggestionToAuthor.trim()) {
      ElMessage.warning('请填写给作者的修改建议');
      return;
    }

    const pendingFields = checkFields.filter(f => form[f] === 'PENDING' || !form[f]);
    if (pendingFields.length > 0) {
      ElMessage.warning(`还有 ${pendingFields.length} 项未完成检查，请先完成所有检查项`);
      return;
    }

    if (form.overallResult === 'PASS') {
      const failFields = checkFields.filter(f => form[f] !== 'PASS');
      if (failFields.length > 0) {
        ElMessage.error('整体通过时所有检查项必须为通过，请修正后重试');
        return;
      }
    }

    if (form.overallResult === 'FAIL') {
      const failFields = checkFields.filter(f => form[f] === 'FAIL');
      if (failFields.length === 0) {
        ElMessage.warning('退回修改时至少需要标记一项为不通过');
        return;
      }
      const emptyReasons = failFields.filter(f => !form.reasonMappings[f] || form.reasonMappings[f].length === 0);
      if (emptyReasons.length > 0) {
        const labels = emptyReasons.map(f => checkResultMap[f]?.label || f).join('、');
        ElMessage.warning(`请为不通过项选择原因：${labels}`);
        return;
      }
      const finalReasonMappings = {};
      const allSelectedReasons = [];
      failFields.forEach(f => {
        finalReasonMappings[f] = [...form.reasonMappings[f]];
        allSelectedReasons.push(...form.reasonMappings[f]);
      });
      form.reasonMappings = finalReasonMappings;
      form.selectedReasons = [...new Set(allSelectedReasons)];
    }

    const actionText = form.overallResult === 'PASS' ? '通过上架' : '退回修改';
    await ElMessageBox.confirm(
      `确认提交审核结果？\n\n刊物「${issue.value.title}」将被标记为【${actionText}】`,
      '提交确认',
      { confirmButtonText: '确认提交', cancelButtonText: '再想想', type: form.overallResult === 'PASS' ? 'success' : 'warning' }
    );

    submitting.value = true;
    await submitReviewApi({ issueId: issue.value.id, ...form });
    ElMessage.success('审核结果已提交！');
    setTimeout(() => window.history.length > 1 ? window.history.back() : window.location.href = '/reviews', 800);
  } catch (e) {
    if (e !== 'cancel') console.error(e);
  } finally {
    submitting.value = false;
  }
};

onMounted(async () => {
  const id = route.params.id;
  loading.value = true;
  try {
    const [data, tpls] = await Promise.all([getIssueDetail(id), getReviewReasonTemplates()]);
    issue.value = data;
    reasonTemplates.value = tpls;
    const lastReview = data.reviewRecords?.[0];
    const pendingReasons = lastReview?.selectedReasons || [];
    if (pendingReasons.length && !form.selectedReasons.length) {
      form.selectedReasons = [...pendingReasons];
    }
    if (lastReview?.reasonMappings) {
      Object.keys(lastReview.reasonMappings).forEach(key => {
        if (form.reasonMappings[key] !== undefined) {
          form.reasonMappings[key] = [...lastReview.reasonMappings[key]];
        }
      });
    }
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.cover-big {
  width: 180px;
  height: 240px;
  border-radius: 12px;
  overflow: hidden;
  flex-shrink: 0;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}
.issue-title-main {
  font-size: 24px;
  font-weight: 700;
  margin: 0;
  color: #1f2937;
  line-height: 1.3;
}
.info-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px 20px;
  margin-top: 18px;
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
.section-label {
  font-size: 13px;
  font-weight: 600;
  color: #374151;
}
.report-reason {
  padding: 12px 14px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 8px;
  color: #991b1b;
  font-size: 13px;
  display: flex;
  align-items: flex-start;
  gap: 6px;
}
.cover-preview {
  width: 140px;
  height: 188px;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  flex-shrink: 0;
}
.content-box {
  padding: 4px;
}
.content-text {
  padding: 14px 16px;
  background: #f9fafb;
  border-radius: 8px;
  line-height: 1.8;
  color: #374151;
  font-size: 14px;
}
.spec-list {
  padding-left: 20px;
  margin: 0;
  color: #4b5563;
  font-size: 13px;
  line-height: 1.9;
}
.spec-list li::marker { color: #7c6ef6; }
.rating-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}
.rating-card {
  padding: 16px;
  border: 2px solid #e5e7eb;
  border-radius: 10px;
  text-align: center;
  transition: all 0.2s;
  background: #fafafa;
}
.rating-card.active {
  border-color: #7c6ef6;
  background: #f5f3ff;
  box-shadow: 0 0 0 4px rgba(124,110,246,0.1);
}
.rating-card.suggested {
  border-color: #f59e0b;
  background: #fffbeb;
}
.rating-name {
  font-weight: 600;
  margin: 10px 0 4px;
  color: #1f2937;
}
.rating-desc {
  font-size: 11px;
  color: #6b7280;
  line-height: 1.5;
}
.check-nav-tag {
  font-size: 13px;
  padding: 6px 14px;
}
.check-nav-tag.active {
  outline: 2px solid #7c6ef6;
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
.reason-group {
  margin-bottom: 14px;
}
.reason-category {
  font-size: 12px;
  font-weight: 600;
  color: #6b7280;
  margin-bottom: 8px;
  padding-left: 2px;
}
.quick-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.trial-page-item {
  position: relative;
}
.trial-page-item .page-index {
  position: absolute;
  bottom: 6px;
  left: 6px;
  background: rgba(0, 0, 0, 0.65);
  color: #fff;
  padding: 2px 10px;
  border-radius: 12px;
  font-size: 12px;
}
.check-content.has-fail {
  background: #fff8f8;
  border-radius: 8px;
  padding: 12px;
  border: 1px dashed #fca5a5;
}
.check-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 10px;
  margin-top: 8px;
}
.check-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: #fff;
  border-radius: 6px;
  font-size: 13px;
  flex-wrap: wrap;
}
.check-name {
  font-weight: 500;
  color: #374151;
  min-width: 90px;
}
.fail-reasons {
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 6px;
  padding-left: 98px;
}
.mb-8 { margin-bottom: 8px; }
.mb-16 { margin-bottom: 16px; }
.fail-reason-section {
  padding-top: 12px;
  border-top: 1px dashed #fca5a5;
}
.reason-empty-tip {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #ef4444;
  font-size: 12px;
  margin-top: 4px;
}
</style>
