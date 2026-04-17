import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { toast } from 'react-hot-toast';
import { useAuth } from './AuthContext'; // Using the standard Auth context in this project
import api from '../services/api';

import { SocketContext } from './SocketContextInstance';



export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const { user } = useAuth(); // Assuming useAuth exposes the logged in user

  useEffect(() => {
    // Determine the user ID (Backend uses 'id', some structures use '_id')
    const userId = user?.id || user?._id;

    console.log('🔄 Notification Hub: Checking Auth State...', { userId, role: user?.role });

    // Only connect if we have a user
    if (!userId) {
      console.log('ℹ️ Notification Hub: No active session. Waiting for login...');
      return;
    }

    const socketUrl = import.meta.env.VITE_API_URL 
      ? import.meta.env.VITE_API_URL.replace('/api', '') 
      : (window.location.hostname === 'localhost' ? 'http://localhost:5000' : window.location.origin);

    console.log(`🔌 Attempting Socket.io connection to: ${socketUrl}`);

    const socketInstance = io(socketUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling']
    });

    socketInstance.on('connect', () => {
      console.log('🌐 Connected to Real-time API via Socket.io');
      const userId = user?.id || user?._id;
      socketInstance.emit('authenticate', userId);
      if (user.role) {
        const normalizedRole = user.role.toLowerCase().trim();
        console.log(`📤 Joining role room: ${normalizedRole}`);
        socketInstance.emit('joinRoleRoom', normalizedRole);
        // Debug Toast: Remove after verification
        toast.success(`Connected to Real-time Hub (${normalizedRole})`, { id: 'socket-connect', duration: 3000 });
      }
      console.log(`[Socket] Authenticated user: ${userId}`);
    });

    setSocket(socketInstance);

    // Populate history on initial mount
    const fetchHistory = async () => {
      try {
        const response = await api.get('/dashboard/activity');
        if (response.data?.success) {
          const history = response.data.data.map(log => ({
            ...log,
            timestamp: log.createdAt || log.timestamp
          }));
          setNotifications(history);
          // Calculate initial unread count
          const unread = history.filter(n => !n.read).length;
          setUnreadCount(unread);
        }
      } catch (e) {
        console.warn('Notification History Not Available:', e.message);
      }
    };
    fetchHistory();

    // Cleanup when component unmounts or user changes
    return () => {
      console.log('🔌 Disconnecting Socket.io');
      socketInstance.disconnect();
    };
  }, [user?.id, user?._id]);

  // Hook up Global Listeners here
  useEffect(() => {
    if (!socket) return;

    const addNotification = (notif) => {
      const newNotif = {
        ...notif,
        id: Date.now(),
        timestamp: new Date(),
        read: false
      };
      setNotifications(prev => [newNotif, ...prev].slice(0, 50)); // Keep last 50
      setUnreadCount(prev => prev + 1);
    };

    const handleSystemActivity = (data) => {
      console.log('🛡️ [Socket] System Activity Received:', data);
      // Role-based visibility: Admins get a toast for every system event
      if (user?.role === 'admin') {
        addNotification(data);
        toast(
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-red-100 text-red-600 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-tighter shadow-sm border border-red-200">System Control</span>
              <span className="text-[10px] font-black text-gray-400 uppercase">{data.action?.replace(/_/g, ' ')}</span>
            </div>
            <p className="text-sm font-bold text-gray-800">{data.description}</p>
          </div>,
          { icon: '🛡️', duration: 5000 }
        );
      }
    };

    const handlePersonalNotification = (data) => {
      console.log('👤 [Socket] Personal Notification Received:', data);
      // Create a nice popup toast when a personal event fires from the backend pipeline
      addNotification(data);
      toast.success(
        <div className="text-left">
          <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-1">Update Alert</p>
          <p className="text-sm font-black text-[#143E78]">{data.description}</p>
        </div>,
        { duration: 5000 }
      );
    };

    const handleGlobalNotification = (data) => {
      // Suppressed or only for generic global alerts like maintenance
      return;
    };

    socket.on('system_activity', handleSystemActivity);
    socket.on('personal_notification', handlePersonalNotification);
    socket.on('global_notification', handleGlobalNotification);

    return () => {
      socket.off('system_activity');
      socket.off('personal_notification');
      socket.off('global_notification');
    };
  }, [socket, user?.id, user?._id, user?.role]);

  const markAsRead = async (logId) => {
    try {
      // Optimistic update
      setNotifications(prev => prev.map(n => 
        (n._id === logId || n.id === logId) ? { ...n, read: true } : n
      ));
      setUnreadCount(prev => Math.max(0, prev - 1));
      
      // Backend update
      await api.put('/auth/notifications/mark-read', { logId });
    } catch (e) {
      console.error('Failed to mark notification as read:', e);
    }
  };

  const markAllRead = async () => {
    try {
      // Optimistic update
      setUnreadCount(0);
      setNotifications([]);
      
      // Backend update
      await api.put('/auth/notifications/clear');
      toast.success('Notification center cleared');
    } catch (e) {
      console.error('Failed to clear notifications:', e);
      toast.error('Failed to clear notifications');
    }
  };

  return (
    <SocketContext.Provider value={{ socket, notifications, unreadCount, markAllRead, markAsRead }}>
      {children}
    </SocketContext.Provider>
  );
};
