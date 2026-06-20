<template>
  <el-container class="main-layout">
    <el-aside width="240px" class="sidebar">
      <div class="logo-bar">
        <div class="logo-icon-sm">
          <el-icon :size="22"><DocumentChecked /></el-icon>
        </div>
        <div class="logo-text">
          <div class="title-sm">审核管理平台</div>
          <div class="subtitle-sm">同人电子刊</div>
        </div>
      </div>

      <el-menu
        :default-active="activeMenu"
        :collapse="false"
        background-color="transparent"
        text-color="#a8adc4"
        active-text-color="#ffffff"
        router
        class="side-menu"
      >
        <template v-if="auth.isReviewer || auth.isAdmin">
          <el-menu-item index="/dashboard">
            <el-icon><DataAnalysis /></el-icon>
            <span>工作台</span>
          </el-menu-item>

          <el-menu-item-group title="审核管理">
            <el-menu-item index="/reviews">
              <el-icon><Reading /></el-icon>
              <span>待审列表</span>
              <el-badge v-if="pendingBadge > 0" :value="pendingBadge" class="menu-badge" />
            </el-menu-item>
            <el-menu-item index="/appeals">
              <el-icon><ChatDotRound /></el-icon>
              <span>申诉处理</span>
              <el-badge v-if="appealBadge > 0" :value="appealBadge" class="menu-badge" type="warning" />
            </el-menu-item>
          </el-menu-item-group>

          <el-menu-item-group title="运营管理">
            <el-menu-item index="/announcements">
              <el-icon><Bell /></el-icon>
              <span>{{ auth.isAdmin ? '规则公告管理' : '规则公告' }}</span>
            </el-menu-item>
          </el-menu-item-group>
        </template>

        <template v-else-if="auth.isAuthor">
          <el-menu-item index="/author-home">
            <el-icon><House /></el-icon>
            <span>创作者中心</span>
          </el-menu-item>
          <el-menu-item index="/my-works">
            <el-icon><Collection /></el-icon>
            <span>我的作品</span>
          </el-menu-item>
          <el-menu-item index="/announcements">
            <el-icon><Bell /></el-icon>
            <span>平台规则</span>
          </el-menu-item>
        </template>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="top-header">
        <div class="breadcrumbs">
          <el-icon :size="18" style="margin-right:6px;color:#7c6ef6"><Location /></el-icon>
          <span>{{ currentPageTitle }}</span>
        </div>

        <div class="header-right">
          <el-tooltip content="规则公告">
            <el-button link @click="$router.push('/announcements')">
              <el-icon :size="20" color="#6b7280"><Bell /></el-icon>
            </el-button>
          </el-tooltip>

          <el-dropdown trigger="click" @command="handleDropdownCmd">
            <div class="user-info">
              <el-avatar :size="36" :style="avatarBg">{{ userInitial }}</el-avatar>
              <div class="user-meta">
                <div class="user-name">{{ auth.user?.displayName }}</div>
                <div class="user-role">{{ roleLabel }}</div>
              </div>
              <el-icon><ArrowDown /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item disabled>
                  <el-icon><User /></el-icon> 个人中心
                </el-dropdown-item>
                <el-dropdown-item divided command="logout">
                  <el-icon><SwitchButton /></el-icon> 退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="main-content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  DocumentChecked, DataAnalysis, Reading, ChatDotRound, Bell,
  Location, User, SwitchButton, ArrowDown, House, Collection,
} from '@element-plus/icons-vue';
import { useAuthStore } from '@/store/auth';
import { getIssueList } from '@/api';

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

const pendingBadge = ref(0);
const appealBadge = ref(0);

const activeMenu = computed(() => route.path);

const pageTitleMap = {
  '/dashboard': '工作台',
  '/author-home': '创作者中心',
  '/my-works': '我的作品',
  '/reviews': '待审列表',
  '/appeals': '申诉处理',
  '/announcements': '规则公告',
};

const currentPageTitle = computed(() => {
  const base = Object.keys(pageTitleMap).find((k) => route.path.startsWith(k));
  if (base && pageTitleMap[base]) return pageTitleMap[base];
  if (route.path.startsWith('/reviews/')) return '审核详情';
  if (route.path.startsWith('/appeals/')) return '申诉详情';
  return '';
});

const userInitial = computed(() => auth.user?.displayName?.[0] || 'U');
const avatarBg = computed(() => {
  const colors = ['#7c6ef6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];
  const idx = (auth.user?.id || 0) % colors.length;
  return { background: colors[idx] };
});
const roleLabel = computed(() => {
  const map = { ADMIN: '管理员', REVIEWER: '审核员', AUTHOR: '创作者' };
  return map[auth.user?.role] || auth.user?.role;
});

const handleDropdownCmd = async (cmd) => {
  if (cmd === 'logout') {
    try {
      await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
      });
      await auth.logout();
      ElMessage.success('已退出登录');
      router.replace('/login');
    } catch {}
  }
};

onMounted(async () => {
  try {
    const res = await getIssueList({ pageSize: 1 });
    pendingBadge.value = (res.statusCounts?.PENDING || 0) + (res.statusCounts?.UNDER_REVIEW || 0) + (res.statusCounts?.RESUBMITTED || 0);
    appealBadge.value = (res.statusCounts?.NEEDS_REVISION ? 1 : 0);
  } catch {}
});
</script>

<style scoped>
.main-layout {
  height: 100%;
}

.sidebar {
  background: linear-gradient(180deg, #1f2540 0%, #1a1f36 100%);
  color: #fff;
  overflow-y: auto;
}

.logo-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 20px 18px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  margin-bottom: 8px;
}

.logo-icon-sm {
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, #7c6ef6, #5b4fd6);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  box-shadow: 0 4px 12px rgba(124, 110, 246, 0.4);
}

.logo-text .title-sm {
  font-size: 15px;
  font-weight: 700;
  color: #fff;
  line-height: 1.2;
}

.logo-text .subtitle-sm {
  font-size: 11px;
  color: #7a80a0;
  margin-top: 2px;
}

.side-menu {
  border-right: none;
  padding: 8px;
}

.side-menu .el-menu-item,
.side-menu .el-sub-menu__title {
  border-radius: 8px;
  margin-bottom: 4px;
  height: 44px;
  line-height: 44px;
}

.side-menu .el-menu-item:hover,
.side-menu .el-sub-menu__title:hover {
  background: rgba(124, 110, 246, 0.12);
}

.side-menu .el-menu-item.is-active {
  background: linear-gradient(135deg, rgba(124, 110, 246, 0.3), rgba(91, 79, 214, 0.25));
  color: #fff;
}

:deep(.el-menu-item-group__title) {
  padding: 12px 14px 4px;
  font-size: 11px;
  color: #5a6080;
  letter-spacing: 1px;
}

.menu-badge {
  margin-left: auto;
  margin-right: 4px;
}

.top-header {
  height: 64px;
  background: #fff;
  border-bottom: 1px solid #f0f0f0;
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.breadcrumbs {
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
  display: flex;
  align-items: center;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 10px;
  transition: background 0.2s;
}

.user-info:hover {
  background: #f8f9ff;
}

.user-meta {
  text-align: right;
  line-height: 1.3;
}

.user-name {
  font-size: 14px;
  font-weight: 600;
  color: #1f2937;
}

.user-role {
  font-size: 11px;
  color: #6b7280;
}

.main-content {
  padding: 0;
  background: var(--bg-color);
  overflow-y: auto;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
