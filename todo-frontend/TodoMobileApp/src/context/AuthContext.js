import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authAPI } from '../services/api';

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState(null);

  useEffect(() => {
    checkAuthState();
  }, []);

  const checkAuthState = async () => {
    try {
      const storedToken = await AsyncStorage.getItem('token');
      const storedUser = await AsyncStorage.getItem('user');
      
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error('Error checking auth state:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (credentials) => {
    try {
      setIsLoading(true);
      
      console.log('🔐 Starting login process...');
      console.log('🔍 Login credentials:', { username: credentials.username, passwordLength: credentials.password?.length });
      
      // Step 1: Login to get token
      console.log('📡 Calling authAPI.login...');
      const response = await authAPI.login(credentials);
      console.log('✅ Login response received:', response);
      console.log('🔍 Response type:', typeof response);
      console.log('🔍 Response keys:', Object.keys(response || {}));
      
      const { access_token } = response;
      console.log('🔍 Extracted access_token:', access_token);
      
      if (!access_token) {
        console.error('❌ No access_token found in response');
        console.error('🔍 Full response:', JSON.stringify(response, null, 2));
        throw new Error('No access token received');
      }
      
      console.log('🔑 Token received, length:', access_token.length);
      
      // Step 2: Store token first
      await AsyncStorage.setItem('token', access_token);
      setToken(access_token);
      console.log('💾 Token stored in AsyncStorage');
      
      // Step 3: Wait a bit to ensure token is stored
      await new Promise(resolve => setTimeout(resolve, 200));
      
      // Step 4: Verify token is stored
      const storedToken = await AsyncStorage.getItem('token');
      console.log('🔍 Verification - stored token exists:', !!storedToken);
      
      // Step 5: Get user profile with explicit token
      console.log('👤 Fetching user profile...');
      const userProfile = await authAPI.getProfile(access_token);
      console.log('✅ User profile received:', userProfile);
      
      // Step 6: Store user data
      await AsyncStorage.setItem('user', JSON.stringify(userProfile));
      setUser(userProfile);
      console.log('💾 User data stored');
      
      return { success: true };
    } catch (error) {
      console.error('❌ Login error:', error);
      console.error('🔍 Error type:', error.constructor.name);
      console.error('🔍 Error message:', error.message);
      console.error('🔍 Error response:', error.response?.data);
      console.error('🔍 Error status:', error.response?.status);
      console.error('🔍 Error config:', error.config);
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      
      // Clean up on error
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
      setToken(null);
      setUser(null);
      return { success: false, error: error.message || 'Login failed' };
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData) => {
    try {
      setIsLoading(true);
      await authAPI.register(userData);
      return { success: true };
    } catch (error) {
      console.error('Registration error:', error);
      return { success: false, error: error.message || 'Registration failed' };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
      setToken(null);
      setUser(null);
    } catch (error) {
      console.error('Error during logout:', error);
    }
  };

  const updateUser = async (updatedUserData) => {
    try {
      setUser(updatedUserData);
      await AsyncStorage.setItem('user', JSON.stringify(updatedUserData));
    } catch (error) {
      console.error('Error updating user:', error);
    }
  };

  const value = {
    user,
    token,
    isLoading,
    login,
    register,
    logout,
    updateUser,
    isAuthenticated: !!user && !!token
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};