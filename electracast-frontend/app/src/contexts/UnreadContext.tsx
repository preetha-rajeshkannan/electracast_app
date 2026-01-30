import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import socketService from '../services/socket';

const API_BASE_URL = "http://10.201.228.111:5000";

interface UnreadContextType {
    totalUnread: number;
    refreshUnread: () => Promise<void>;
}

const UnreadContext = createContext<UnreadContextType | undefined>(undefined);

export const UnreadProvider = ({ children }: { children: ReactNode }) => {
    const [totalUnread, setTotalUnread] = useState(0);

    const refreshUnread = async () => {
        try {
            const token = await AsyncStorage.getItem('token');
            if (!token) {
                console.log('[UnreadContext] No token found, skipping fetch');
                return;
            }

            // console.log('[UnreadContext] Fetching unread count...');
            const response = await axios.get(`${API_BASE_URL}/api/chat/conversations`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            // console.log('[UnreadContext] API Response:', JSON.stringify(response.data, null, 2));

            const conversations = response.data?.conversations || [];
            // console.log('[UnreadContext] Conversations array:', conversations.map((c: any) => ({
            //     id: c.id,
            //     unreadCount: c.unreadCount,
            //     hasUnreadCount: 'unreadCount' in c
            // })));

            const total = conversations.reduce((sum: number, conv: any) => sum + (conv.unreadCount || 0), 0);
            // console.log('[UnreadContext] Total unread:', total, 'from', conversations.length, 'conversations');
            setTotalUnread(total);
        } catch (error) {
            console.error('[UnreadContext] Error fetching unread count:', error);
        }
    };

    useEffect(() => {
        refreshUnread();

        // Listen for conversation updates via Socket.IO
        const socket = socketService.getSocket();
        if (socket) {
            socket.on('conversationUpdated', () => {
                console.log('[UnreadContext] conversationUpdated event received, refreshing...');
                refreshUnread();
            });

            socket.on('newMessage', () => {
                console.log('[UnreadContext] newMessage event received, refreshing...');
                refreshUnread();
            });
        }

        return () => {
            if (socket) {
                socket.off('conversationUpdated');
                socket.off('newMessage');
            }
        };
    }, []);

    return (
        <UnreadContext.Provider value={{ totalUnread, refreshUnread }}>
            {children}
        </UnreadContext.Provider>
    );
};

export const useUnread = () => {
    const context = useContext(UnreadContext);
    if (!context) {
        // Return default value if context not available (e.g., before login)
        return { totalUnread: 0, refreshUnread: async () => { } };
    }
    return context;
};
