import axios from 'axios';
import { ElMessage } from 'element-plus';
import { useAuthStore } from '@/store/auth';

const request = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

request.interceptors.request.use((config) => {
  const auth = useAuthStore();
  if (auth.token) {
    config.headers.Authorization = `Bearer ${auth.token}`;
  }
  return config;
});

request.interceptors.response.use(
  (response) => response.data,
  (error) => {
    console.error('Request error:', error);
    if (error.response) {
      if (error.response.status === 401) {
        const auth = useAuthStore();
        auth.logout();
        if (location.pathname !== '/login') {
          ElMessage.error('登录已过期，请重新登录');
          location.href = '/login';
        }
      } else {
        ElMessage.error(error.response.data?.error || '请求失败');
      }
    } else if (error.message?.includes('timeout')) {
      ElMessage.error('请求超时，请稍后重试');
    } else {
      ElMessage.error('网络错误，请检查网络连接');
    }
    return Promise.reject(error);
  }
);

export default request;
