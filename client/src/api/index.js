import request from '@/utils/request';

export const login = (username, password) =>
  request.post('/auth/login', { username, password });

export const getCurrentUser = () => request.get('/auth/me');

export const logout = () => request.post('/auth/logout');

export const getReviewers = () => request.get('/users/reviewers');

export const getIssueList = (params) => request.get('/issues', { params });

export const getMyIssues = (params) => request.get('/issues/my', { params });

export const getIssueStats = () => request.get('/issues/stats');

export const getIssueDetail = (id) => request.get(`/issues/${id}`);

export const updateIssueStatus = (id, status) =>
  request.put(`/issues/${id}/status`, { status });

export const assignIssue = (id, assigneeId) =>
  request.put(`/issues/${id}/assign`, { assigneeId });

export const updateIssuePriority = (id, priority) =>
  request.put(`/issues/${id}/priority`, { priority });

export const batchAssignIssues = (issueIds, assigneeId, priority) =>
  request.post('/issues/batch/assign', { issueIds, assigneeId, priority });

export const submitReview = (data) => request.post('/reviews', data);

export const getIssueReviews = (issueId) => request.get(`/reviews/issue/${issueId}`);

export const getReviewDetail = (id) => request.get(`/reviews/${id}`);

export const getAppealList = (params) => request.get('/appeals', { params });

export const getAppealDetail = (id) => request.get(`/appeals/${id}`);

export const updateAppealStatus = (id, status, note = '') =>
  request.put(`/appeals/${id}/status`, { status, note });

export const assignAppeal = (id, assigneeId) =>
  request.put(`/appeals/${id}/assign`, { assigneeId });

export const batchAssignAppeals = (appealIds, assigneeId) =>
  request.post('/appeals/batch/assign', { appealIds, assigneeId });

export const sendAppealMessage = (id, content, isInternal = false) =>
  request.post(`/appeals/${id}/messages`, { content, isInternal });

export const getAnnouncementList = (params) =>
  request.get('/announcements', { params });

export const getAnnouncementDetail = (id) => request.get(`/announcements/${id}`);

export const createAnnouncement = (data) => request.post('/announcements', data);

export const updateAnnouncement = (id, data) =>
  request.put(`/announcements/${id}`, data);

export const deleteAnnouncement = (id) => request.delete(`/announcements/${id}`);

export const getReviewReasonTemplates = () => request.get('/templates/reasons');

export const getIssueReports = (issueId) => request.get(`/reports/issue/${issueId}`);

export const updateReportStatus = (id, status) =>
  request.put(`/reports/${id}/status`, { status });

