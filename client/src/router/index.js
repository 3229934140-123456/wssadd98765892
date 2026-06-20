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
        meta: { title: '工作台', roles: ['ADMIN', 'REVIEWER'] },
      },
      {
        path: 'author-home',
        name: 'AuthorHome',
        component: () => import('@/views/author/Home.vue'),
        meta: { title: '创作者中心', roles: ['AUTHOR'] },
      },
      {
        path: 'my-works',
        name: 'MyWorks',
        component: () => import('@/views/author/MyWorks.vue'),
        meta: { title: '我的作品', roles: ['AUTHOR'] },
      },
      {
        path: 'reviews',
        name: 'ReviewList',
        component: () => import('@/views/reviews/List.vue'),
        meta: { title: '待审列表', roles: ['ADMIN', 'REVIEWER'] },
      },
      {
        path: 'reviews/:id',
        name: 'ReviewDetail',
        component: () => import('@/views/reviews/Detail.vue'),
        meta: { title: '审核详情', roles: ['ADMIN', 'REVIEWER'] },
      },
      {
        path: 'appeals',
        name: 'AppealList',
        component: () => import('@/views/appeals/List.vue'),
        meta: { title: '申诉处理', roles: ['ADMIN', 'REVIEWER'] },
      },
      {
        path: 'appeals/:id',
        name: 'AppealDetail',
        component: () => import('@/views/appeals/Detail.vue'),
        meta: { title: '申诉详情', roles: ['ADMIN', 'REVIEWER'] },
      },
      {
        path: 'announcements',
        name: 'AnnouncementList',
        component: () => import('@/views/announcements/List.vue'),
        meta: { title: '规则公告' },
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
      next(auth.isAuthor ? '/author-home' : '/dashboard');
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

  // 角色权限校验
  if (to.meta.roles && Array.isArray(to.meta.roles)) {
    if (!to.meta.roles.includes(auth.user?.role)) {
      next(auth.isAuthor ? '/author-home' : '/dashboard');
      return;
    }
  }

  // 根路径根据角色重定向
  if (to.path === '/' || to.path === '/dashboard') {
    if (auth.isAuthor) {
      next('/author-home');
      return;
    }
  }

  next();
});

export default router;
