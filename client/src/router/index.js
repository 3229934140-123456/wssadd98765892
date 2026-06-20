import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/store/auth';

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { public: true, title: '登录' },
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard.vue'),
        meta: { title: '工作台' },
      },
      {
        path: 'reviews',
        name: 'ReviewList',
        component: () => import('@/views/reviews/List.vue'),
        meta: { title: '待审列表' },
      },
      {
        path: 'reviews/:id',
        name: 'ReviewDetail',
        component: () => import('@/views/reviews/Detail.vue'),
        meta: { title: '审核详情' },
      },
      {
        path: 'appeals',
        name: 'AppealList',
        component: () => import('@/views/appeals/List.vue'),
        meta: { title: '申诉处理' },
      },
      {
        path: 'appeals/:id',
        name: 'AppealDetail',
        component: () => import('@/views/appeals/Detail.vue'),
        meta: { title: '申诉详情' },
      },
      {
        path: 'announcements',
        name: 'AnnouncementList',
        component: () => import('@/views/announcements/List.vue'),
        meta: { title: '规则公告管理' },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/NotFound.vue'),
    meta: { public: true },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach(async (to, _from, next) => {
  const auth = useAuthStore();
  document.title = to.meta.title ? `${to.meta.title} - 同人发行平台审核后台` : '同人发行平台审核后台';

  if (to.meta.public) {
    if (to.path === '/login' && auth.isLoggedIn) {
      next('/');
    } else {
      next();
    }
    return;
  }

  if (!auth.isLoggedIn) {
    next({ path: '/login', query: { redirect: to.fullPath } });
    return;
  }

  if (!auth.user) {
    await auth.fetchUser();
  }
  next();
});

export default router;
