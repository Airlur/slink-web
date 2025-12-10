// src/lib/http.ts
import axios, { type AxiosInstance, type AxiosError, type InternalAxiosRequestConfig, type AxiosResponse } from 'axios';
// import { useAuthStore } from '@/store/auth'; // 假设后续会引入 auth store

// 优先使用环境变量中的 API 地址，默认为 /api/v1
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const http: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000, // 超时时间 10 秒
  headers: {
    'Content-Type': 'application/json',
  },
});

// 请求拦截器
http.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // const token = useAuthStore.getState().accessToken; // 从 store 获取 token
    const token = localStorage.getItem('accessToken'); // 暂时使用 localStorage
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// 响应拦截器
http.interceptors.response.use(
  (response: AxiosResponse) => {
    // 可以在这里处理全局的成功消息
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // 处理 Token 过期和刷新
    // 这是一个简化的示例，健壮的刷新机制需要队列处理
    // 并且可能需要专门的刷新 token 接口
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      // const refreshToken = useAuthStore.getState().refreshToken;
      const refreshToken = localStorage.getItem('refreshToken');

      if (refreshToken) {
        try {
          // const refreshResponse = await axios.post(`${API_BASE_URL}/users/token/refresh`, { refreshToken });
          // const newAccessToken = refreshResponse.data.data.accessToken;
          // const newRefreshToken = refreshResponse.data.data.refreshToken;

          // useAuthStore.getState().setTokens(newAccessToken, newRefreshToken);
          // localStorage.setItem('accessToken', newAccessToken);
          // localStorage.setItem('refreshToken', newRefreshToken);
          
          // 暂时模拟刷新:
          const newAccessToken = 'mock_new_access_token_' + Date.now();
          localStorage.setItem('accessToken', newAccessToken);
          if (originalRequest.headers) {
             originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          }
          return http(originalRequest); // 使用新 token 重试原始请求
        } catch (refreshError) {
          // 处理刷新 token 失败 (例如：重定向到登录页)
          console.error('Token 刷新失败:', refreshError);
          // useAuthStore.getState().logout(); // 清除认证状态
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          window.location.href = '/login'; // 重定向到登录页
          return Promise.reject(refreshError);
        }
      } else {
        // 没有可用的 refresh token，重定向到登录页
        // useAuthStore.getState().logout();
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
      }
    }

    // 可以在这里处理其他全局错误消息
    // 例如，使用 toast 通知库 (如 Sonner)
    // import { toast } from 'sonner';
    // toast.error(error.response?.data?.message || '发生未知错误。');

    return Promise.reject(error);
  }
);

export default http;