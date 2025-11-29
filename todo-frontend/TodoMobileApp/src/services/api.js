import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// For Expo development - use your computer's local IP
// You can find your IP by running: ipconfig (Windows) or ifconfig (Mac/Linux)
// Or use Expo tunnel: npx expo start --tunnel
const BASE_URL = 'http://10.0.2.2:8000'; // Android emulator
// const BASE_URL = 'http://localhost:8000'; // iOS simulator  
// const BASE_URL = 'http://YOUR_IP_ADDRESS:8000'; // Physical device

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000, // Increase timeout for mobile
  headers: {
    'Content-Type': 'application/json',
  },
});

console.log('🔗 API Base URL:', BASE_URL);

// Request interceptor to add auth token
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('token');
      console.log('🔑 Request interceptor - token exists:', !!token);
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        console.log('✅ Authorization header added');
      } else {
        console.log('⚠️ No token found in AsyncStorage');
      }
    } catch (error) {
      console.warn('❌ Error getting token from AsyncStorage:', error);
    }
    console.log('📤 Making request to:', config.method?.toUpperCase(), config.url);
    return config;
  },
  (error) => {
    console.error('❌ Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor to handle token expiration
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    console.log('API Error:', {
      status: error.response?.status,
      message: error.message,
      url: error.config?.url,
      method: error.config?.method
    });
    
    if (error.response?.status === 401) {
      console.log('401 error - clearing auth data');
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: async (userData) => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  login: async (credentials) => {
    // OAuth2PasswordRequestForm expects form data, not JSON
    const formData = new URLSearchParams();
    formData.append('username', credentials.username);
    formData.append('password', credentials.password);
    
    const response = await api.post('/auth/login', formData.toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
    return response.data;
  },

  getProfile: async (explicitToken = null) => {
    // If explicit token provided, use it directly
    if (explicitToken) {
      const response = await api.get('/users/me', {
        headers: {
          'Authorization': `Bearer ${explicitToken}`
        }
      });
      return response.data;
    }
    
    // Otherwise rely on interceptor
    const response = await api.get('/users/me');
    return response.data;
  },

  updateProfile: async (profileData) => {
    const response = await api.put('/users/me', profileData);
    return response.data;
  },
};

export const todoAPI = {
  // Get todos with optional filters
  getTodos: async (filters = {}) => {
    const params = new URLSearchParams();
    
    if (filters.status) params.append('status', filters.status);
    if (filters.priority) params.append('priority', filters.priority);
    if (filters.category) params.append('category', filters.category);
    if (filters.due) params.append('due', filters.due);
    if (filters.search) params.append('search', filters.search);
    if (filters.sort) params.append('sort', filters.sort);
    if (filters.order) params.append('order', filters.order);
    
    const queryString = params.toString();
    const url = queryString ? `/todos?${queryString}` : '/todos';
    
    const response = await api.get(url);
    return response.data;
  },

  // Get todo statistics
  getStats: async () => {
    const response = await api.get('/todos/stats/summary');
    return response.data;
  },

  createTodo: async (todoData) => {
    const response = await api.post('/todos', todoData);
    return response.data;
  },

  updateTodo: async (todoId, todoData) => {
    const response = await api.put(`/todos/${todoId}`, todoData);
    return response.data;
  },

  deleteTodo: async (todoId) => {
    const response = await api.delete(`/todos/${todoId}`);
    return response.data;
  },

  getTodo: async (todoId) => {
    const response = await api.get(`/todos/${todoId}`);
    return response.data;
  },

  // Toggle todo completion
  toggleComplete: async (todoId, completed) => {
    const response = await api.put(`/todos/${todoId}`, { completed });
    return response.data;
  },

  // Update subtask completion
  updateSubtask: async (todoId, subtasks) => {
    const response = await api.put(`/todos/${todoId}`, { subtasks });
    return response.data;
  },
};

// Categories and Priorities API
export const metaAPI = {
  getCategories: async () => {
    const response = await api.get('/categories');
    return response.data;
  },

  getPriorities: async () => {
    const response = await api.get('/priorities');
    return response.data;
  },
};

export default api;