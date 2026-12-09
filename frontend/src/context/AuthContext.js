import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);
  const [ws, setWs] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const api = axios.create({
    baseURL: API_URL,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  api.interceptors.request.use((config) => {
    const currentToken = localStorage.getItem('token');
    if (currentToken) {
      config.headers.Authorization = `Bearer ${currentToken}`;
    }
    return config;
  });

  const fetchUser = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const response = await api.get('/auth/me');
      setUser(response.data);
    } catch (error) {
      console.error('Failed to fetch user:', error);
      localStorage.removeItem('token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [token]);

  const fetchUnreadCount = useCallback(async () => {
    if (!token) return;
    try {
      const response = await api.get('/notifications/unread-count');
      setUnreadCount(response.data.unread_count);
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
    }
  }, [token]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  useEffect(() => {
    if (user && token) {
      fetchUnreadCount();
      
      // Setup WebSocket
      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = process.env.REACT_APP_BACKEND_URL.replace('https://', '').replace('http://', '');
      const websocket = new WebSocket(`${wsProtocol}//${wsUrl}/ws/${user.user_id}?token=${token}`);
      
      websocket.onopen = () => {
        console.log('WebSocket connected');
        // Ping every 30 seconds to keep connection alive
        const pingInterval = setInterval(() => {
          if (websocket.readyState === WebSocket.OPEN) {
            websocket.send('ping');
          }
        }, 30000);
        websocket.pingInterval = pingInterval;
      };
      
      websocket.onmessage = (event) => {
        if (event.data === 'pong') return;
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'notification') {
            setNotifications(prev => [data.data, ...prev]);
            setUnreadCount(prev => prev + 1);
          } else if (data.type === 'message') {
            // Dispatch custom event for message components
            window.dispatchEvent(new CustomEvent('newMessage', { detail: data.data }));
          }
        } catch (e) {
          console.error('WebSocket message parse error:', e);
        }
      };
      
      websocket.onclose = () => {
        console.log('WebSocket disconnected');
        if (websocket.pingInterval) {
          clearInterval(websocket.pingInterval);
        }
      };
      
      setWs(websocket);
      
      return () => {
        if (websocket.pingInterval) {
          clearInterval(websocket.pingInterval);
        }
        websocket.close();
      };
    }
  }, [user, token]);

  const login = async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    const { token: newToken, user_id, user_type, is_verified } = response.data;
    localStorage.setItem('token', newToken);
    setToken(newToken);
    await fetchUser();
    return { user_id, user_type, is_verified };
  };

  const register = async (data) => {
    const response = await api.post('/auth/register', data);
    const { token: newToken, user_id, verification_code } = response.data;
    localStorage.setItem('token', newToken);
    setToken(newToken);
    await fetchUser();
    return { user_id, verification_code };
  };

  const verifyEmail = async (code) => {
    await api.post('/auth/verify', { code });
    await fetchUser();
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    if (ws) {
      ws.close();
      setWs(null);
    }
  };

  const updateProfile = async (data) => {
    await api.put('/users/profile', data);
    await fetchUser();
  };

  const markNotificationRead = async (notificationId) => {
    await api.put(`/notifications/${notificationId}/read`);
    setUnreadCount(prev => Math.max(0, prev - 1));
    setNotifications(prev => 
      prev.map(n => n.notification_id === notificationId ? { ...n, is_read: true } : n)
    );
  };

  const markAllNotificationsRead = async () => {
    await api.put('/notifications/read-all');
    setUnreadCount(0);
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
  };

  const value = {
    user,
    token,
    loading,
    api,
    login,
    register,
    verifyEmail,
    logout,
    updateProfile,
    notifications,
    setNotifications,
    unreadCount,
    setUnreadCount,
    fetchUnreadCount,
    markNotificationRead,
    markAllNotificationsRead,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
