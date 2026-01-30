import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import React, { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { API_BASE_URL } from "../config/api";

interface NotificationContextType {
    unreadCount: number;
    fetchUnreadCount: () => Promise<void>;
    decrementUnread: () => void;
    resetUnread: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider = ({ children }: { children: ReactNode }) => {
    const [unreadCount, setUnreadCount] = useState(0);

    const fetchUnreadCount = async () => {
        try {
            const token = await AsyncStorage.getItem("token");
            if (!token) return;

            const response = await axios.get(`${API_BASE_URL}/api/notifications/unread-count`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (response.data.success) {
                setUnreadCount(response.data.unreadCount);
            }
        } catch (error) {
            console.error("Error fetching unread count:", error);
        }
    };

    const decrementUnread = () => {
        setUnreadCount((prev) => Math.max(0, prev - 1));
    };

    const resetUnread = () => {
        setUnreadCount(0);
    };

    // Fetch on mount and periodically
    useEffect(() => {
        fetchUnreadCount();
        const interval = setInterval(fetchUnreadCount, 30000); // Poll every 30 seconds
        return () => clearInterval(interval);
    }, []);

    return (
        <NotificationContext.Provider
            value={{
                unreadCount,
                fetchUnreadCount,
                decrementUnread,
                resetUnread,
            }}
        >
            {children}
        </NotificationContext.Provider>
    );
};

export const useNotifications = () => {
    const context = useContext(NotificationContext);
    if (!context) {
        throw new Error("useNotifications must be used within a NotificationProvider");
    }
    return context;
};
