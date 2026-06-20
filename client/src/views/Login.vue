<template>
  <div class="login-page">
    <div class="login-bg"></div>
    <div class="login-card">
      <div class="logo-section">
        <div class="logo-icon">
          <el-icon :size="36"><DocumentChecked /></el-icon>
        </div>
        <h1 class="system-title">同人电子刊审核后台</h1>
        <p class="system-subtitle">Review & Rating Platform</p>
      </div>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        class="login-form"
        @keyup.enter="handleLogin"
      >
        <el-form-item prop="username">
          <el-input
            v-model="form.username"
            placeholder="请输入用户名"
            :prefix-icon="User"
            size="large"
            clearable
          />
        </el-form-item>

        <el-form-item prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入密码"
            :prefix-icon="Lock"
            size="large"
            show-password
            @keyup.enter="handleLogin"
          />
        </el-form-item>

        <el-button
          type="primary"
          size="large"
          class="login-btn"
          :loading="loading"
          @click="handleLogin"
        >
          {{ loading ? '登录中...' : '登 录' }}
        </el-button>
      </el-form>

      <div class="demo-tips">
        <div class="tip-title">演示账号：</div>
        <div class="tip-row">管理员：<code>admin / admin123</code></div>
        <div class="tip-row">审核员：<code>reviewer01 / reviewer123</code></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { User, Lock, DocumentChecked } from '@element-plus/icons-vue';
import { useAuthStore } from '@/store/auth';

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const formRef = ref(null);
const loading = ref(false);
const form = reactive({ username: 'reviewer01', password: 'reviewer123' });
const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
};

const handleLogin = async () => {
  try {
    await formRef.value.validate();
  } catch { return; }

  try {
    loading.value = true;
    await auth.login(form.username, form.password);
    ElMessage.success('登录成功！欢迎回来，' + auth.user.displayName);
    const redirect = route.query.redirect || '/dashboard';
    router.replace(redirect);
  } catch (e) {
    console.error(e);
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.login-page {
  height: 100vh;
  width: 100vw;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.login-bg {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 20% 30%, rgba(124, 110, 246, 0.3), transparent 50%),
    radial-gradient(circle at 80% 70%, rgba(59, 130, 246, 0.25), transparent 50%),
    linear-gradient(135deg, #1f2540 0%, #2a3158 50%, #1e223a 100%);
}

.login-card {
  position: relative;
  width: 420px;
  max-width: 92vw;
  background: rgba(255, 255, 255, 0.98);
  border-radius: 20px;
  padding: 40px 36px 28px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(20px);
}

.logo-section {
  text-align: center;
  margin-bottom: 32px;
}

.logo-icon {
  width: 72px;
  height: 72px;
  background: linear-gradient(135deg, #7c6ef6, #5b4fd6);
  border-radius: 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  margin-bottom: 16px;
  box-shadow: 0 8px 24px rgba(124, 110, 246, 0.4);
}

.system-title {
  font-size: 22px;
  font-weight: 700;
  margin: 0 0 6px;
  color: #1f2937;
}

.system-subtitle {
  font-size: 13px;
  color: #6b7280;
  margin: 0;
  letter-spacing: 1px;
}

.login-form {
  margin-bottom: 20px;
}

.login-btn {
  width: 100%;
  margin-top: 8px;
  height: 44px;
  font-size: 15px;
  font-weight: 600;
  background: linear-gradient(135deg, #7c6ef6, #5b4fd6);
  border: none;
  border-radius: 10px;
}

.demo-tips {
  background: #f8f9ff;
  border: 1px solid #e0dcff;
  border-radius: 10px;
  padding: 12px 14px;
  font-size: 12px;
  color: #6b7280;
}

.tip-title {
  font-weight: 600;
  color: #5b4fd6;
  margin-bottom: 6px;
}

.tip-row {
  line-height: 1.8;
}

code {
  background: #fff;
  border: 1px solid #e5e7eb;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 11px;
  color: #374151;
  font-family: 'SF Mono', Consolas, monospace;
}
</style>
