import express from 'express';
import cors from 'cors';
import path from 'path';
import authRoutes from './routes/auth';
import issueRoutes from './routes/issues';
import reviewRoutes from './routes/reviews';
import appealRoutes from './routes/appeals';
import announcementRoutes from './routes/announcements';
import templateRoutes from './routes/templates';
import reportRoutes from './routes/reports';
import userRoutes from './routes/users';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '同人发行平台审核服务运行中', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/issues', issueRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/appeals', appealRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/templates', templateRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/users', userRoutes);

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('API Error:', err);
  res.status(err.status || 500).json({
    error: err.message || '服务器内部错误',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

app.listen(PORT, () => {
  console.log(`✅ 审核平台后端服务启动: http://localhost:${PORT}`);
  console.log(`   API健康检查: http://localhost:${PORT}/api/health`);
});

export default app;
