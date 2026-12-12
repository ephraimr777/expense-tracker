import { api } from "./api";

export const authService = {
  register: (payload) => api.post("/auth/register", payload).then((r) => r.data),
  login: (payload) => api.post("/auth/login", payload).then((r) => r.data),
  refresh: () => api.post("/auth/refresh").then((r) => r.data),
  logout: () => api.post("/auth/logout").then((r) => r.data),
  me: () => api.get("/auth/me").then((r) => r.data),
  forgotPassword: (payload) =>
    api.post("/auth/forgot-password", payload).then((r) => r.data),
  resetPassword: (payload) =>
    api.post("/auth/reset-password", payload).then((r) => r.data),
  changePassword: (payload) =>
    api.post("/auth/change-password", payload).then((r) => r.data),
};

export const userService = {
  getProfile: () => api.get("/users/profile").then((r) => r.data),
  updateProfile: (payload) => api.put("/users/profile", payload).then((r) => r.data),
  uploadAvatar: (file) => {
    const formData = new FormData();
    formData.append("avatar", file);
    return api
      .post("/users/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  loadDemoData: () => api.post("/users/demo-data").then((r) => r.data),
  deleteAccount: () => api.delete("/users/account").then((r) => r.data),
};

export const dashboardService = {
  getDashboard: (params = {}) =>
    api.get("/dashboard", { params }).then((r) => r.data.data),
};

export const transactionService = {
  list: (params = {}) => api.get("/transactions", { params }).then((r) => r.data),
  getById: (id) => api.get(`/transactions/${id}`).then((r) => r.data.data),
  create: (payload, file = null) => {
    if (file) {
      const fd = new FormData();
      Object.entries(payload).forEach(([k, v]) => {
        if (v !== undefined && v !== null) fd.append(k, String(v));
      });
      fd.append("receipt", file);
      return api
        .post("/transactions", fd, {
          headers: { "Content-Type": "multipart/form-data" },
        })
        .then((r) => r.data);
    }
    return api.post("/transactions", payload).then((r) => r.data);
  },
  update: (id, payload, file = null) => {
    if (file) {
      const fd = new FormData();
      Object.entries(payload).forEach(([k, v]) => {
        if (v !== undefined && v !== null) fd.append(k, String(v));
      });
      fd.append("receipt", file);
      return api
        .put(`/transactions/${id}`, fd, {
          headers: { "Content-Type": "multipart/form-data" },
        })
        .then((r) => r.data);
    }
    return api.put(`/transactions/${id}`, payload).then((r) => r.data);
  },
  remove: (id) => api.delete(`/transactions/${id}`).then((r) => r.data),
  scanReceipt: (file, ocrText = "") => {
    const fd = new FormData();
    fd.append("receipt", file);
    if (ocrText) fd.append("ocrText", ocrText);
    return api
      .post("/transactions/scan-receipt", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data.data);
  },
};

export const categoryService = {
  list: (params = {}) => api.get("/categories", { params }).then((r) => r.data.data),
  create: (payload) => api.post("/categories", payload).then((r) => r.data),
  update: (id, payload) => api.put(`/categories/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/categories/${id}`).then((r) => r.data),
};

export const budgetService = {
  list: (params = {}) => api.get("/budgets", { params }).then((r) => r.data),
  upsert: (payload) => api.post("/budgets", payload).then((r) => r.data),
  update: (id, payload) => api.put(`/budgets/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/budgets/${id}`).then((r) => r.data),
};

export const goalService = {
  list: () => api.get("/savings-goals").then((r) => r.data.data),
  create: (payload) => api.post("/savings-goals", payload).then((r) => r.data),
  update: (id, payload) => api.put(`/savings-goals/${id}`, payload).then((r) => r.data),
  contribute: (id, payload) =>
    api.post(`/savings-goals/${id}/contribute`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/savings-goals/${id}`).then((r) => r.data),
};

export const recurringService = {
  list: () => api.get("/recurring-transactions").then((r) => r.data.data),
  create: (payload) => api.post("/recurring-transactions", payload).then((r) => r.data),
  update: (id, payload) =>
    api.put(`/recurring-transactions/${id}`, payload).then((r) => r.data),
  toggle: (id) =>
    api.patch(`/recurring-transactions/${id}/toggle`).then((r) => r.data),
  processDue: () =>
    api.post("/recurring-transactions/process-due").then((r) => r.data),
  remove: (id) => api.delete(`/recurring-transactions/${id}`).then((r) => r.data),
};

export const notificationService = {
  list: (params = {}) => api.get("/notifications", { params }).then((r) => r.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch("/notifications/read-all").then((r) => r.data),
  remove: (id) => api.delete(`/notifications/${id}`).then((r) => r.data),
};

export const reportService = {
  getReport: (params = {}) => api.get("/reports", { params }).then((r) => r.data.data),
  downloadServerCsv: async (params = {}) => {
    const res = await api.get("/reports/export/csv", {
      params,
      responseType: "blob",
    });
    return res.data;
  },
};

export const assistantService = {
  getHistory: () => api.get("/assistant/history").then((r) => r.data.data),
  sendMessage: (message) =>
    api.post("/assistant/chat", { message }).then((r) => r.data.data),
  clearHistory: () => api.delete("/assistant/history").then((r) => r.data),
};

export const analyticsService = {
  getForecast: (params = {}) =>
    api.get("/analytics/forecast", { params }).then((r) => r.data.data),
  getHealthScore: (params = {}) =>
    api.get("/analytics/health-score", { params }).then((r) => r.data.data),
};

export const subscriptionService = {
  list: () => api.get("/subscriptions").then((r) => r.data.data),
  create: (payload) => api.post("/subscriptions", payload).then((r) => r.data),
  toggle: (id) => api.patch(`/subscriptions/${id}/toggle`).then((r) => r.data),
  remove: (id) => api.delete(`/subscriptions/${id}`).then((r) => r.data),
};

export const challengeService = {
  list: () => api.get("/challenges").then((r) => r.data.data),
  presets: () => api.get("/challenges/presets").then((r) => r.data.data),
  create: (payload) => api.post("/challenges", payload).then((r) => r.data),
  remove: (id) => api.delete(`/challenges/${id}`).then((r) => r.data),
};
