import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
    FlatList,
    KeyboardAvoidingView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    Platform,
    Alert,
    Modal
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RootStackParamList } from "../../App";
import BottomNavbar from "../../components/ui/BottomNavbar";
import BottomNavbarPodcaster from "../../components/ui/BottomNavbarPodcaster";
import { API_BASE_URL } from "../config/api";
import { useUnread } from "../contexts/UnreadContext";
import socketService from "../services/socket";
import Toast from 'react-native-toast-message';

type Props = NativeStackScreenProps<RootStackParamList, "ChatDetail">;

export default function ChatDetailScreen({ route, navigation }: Props) {
    const { conversationId, otherUserId, otherUserName, otherUserRole } = route.params;
    const [activeConversationId, setActiveConversationId] = useState<number | null>(conversationId ? Number(conversationId) : null);
    const [messages, setMessages] = useState<any[]>([]);
    const [text, setText] = useState("");
    const [loading, setLoading] = useState(true);
    const [showMenu, setShowMenu] = useState(false);
    const [userId, setUserId] = useState<number | null>(null);
    const [userRole, setUserRole] = useState<string | null>(null);
    const flatListRef = useRef<FlatList>(null);
    const { refreshUnread } = useUnread();
    const insets = useSafeAreaInsets();

    useEffect(() => {
        const init = async () => {
            const storedUser = await AsyncStorage.getItem("user");
            if (storedUser) {
                const user = JSON.parse(storedUser);
                setUserId(user.id);
                setUserRole(user.role?.toLowerCase());
            }
            loadMessages();
        };
        init();

        const socket = socketService.connect();

        socket.on("newMessage", (msg: any) => {
            console.log("New message received via socket:", msg);
            setMessages(prev => {
                // Prevent duplicate messages if sender also receives their own emit
                if (prev.some(m => m.id === msg.id)) return prev;
                return [...prev, msg];
            });
            // Scroll to end
            setTimeout(() => flatListRef.current?.scrollToEnd(), 100);
        });

        return () => {
            if (activeConversationId) {
                socketService.leaveRoom(activeConversationId.toString());
            }
            socket.off("newMessage");
        };
    }, []);

    useEffect(() => {
        if (activeConversationId) {
            socketService.joinRoom(activeConversationId.toString());
        }
    }, [activeConversationId]);

    const markAsRead = async () => {
        if (!activeConversationId) return;

        try {
            const token = await AsyncStorage.getItem("token");
            await axios.put(
                `${API_BASE_URL}/api/chat/read/${activeConversationId}`,
                {},
                { headers: { Authorization: `Bearer ${token}` } }
            );
            console.log('[ChatDetail] Marked conversation as read:', activeConversationId);
            refreshUnread();
        } catch (error) {
            console.error('[ChatDetail] Error marking as read:', error);
        }
    };

    const loadMessages = async () => {
        if (!otherUserId) {
            console.warn("loadMessages called without otherUserId");
            return;
        }
        try {
            const token = await AsyncStorage.getItem("token");
            let url = `${API_BASE_URL}/api/chat/`;
            if (otherUserRole?.toLowerCase() === "podcaster") {
                url += `podcaster/${otherUserId}`;
            } else {
                url += `listener/${otherUserId}`;
            }

            const res = await axios.get(url, {
                headers: { Authorization: `Bearer ${token}` },
            });
            setMessages(res.data.messages || []);
            if (res.data.conversation && !activeConversationId) {
                setActiveConversationId(res.data.conversation.id);
            }

            // Mark messages as read after loading
            if (res.data.conversation?.id) {
                setTimeout(() => markAsRead(), 500);
            }
        } catch (err) {
            console.error("Failed to load messages:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleSend = async () => {
        if (!text.trim()) return;
        const msg = text;
        setText("");

        try {
            const token = await AsyncStorage.getItem("token");
            const capitalizedRole = otherUserRole?.charAt(0).toUpperCase() + otherUserRole?.slice(1).toLowerCase();
            const convId = activeConversationId || conversationId;

            console.log("Sending message to:", otherUserId, "Role:", capitalizedRole, "Content:", msg, "ConvId:", convId);

            if (!convId) {
                console.warn("No activeConversationId even after loadMessages attempt");
            }

            // Optimistically add the message to the list
            const optimisticMsg = {
                id: Date.now(), // Temporary ID
                senderId: userId,
                message: msg,
                createdAt: new Date().toISOString(),
            };
            setMessages(prev => [...prev, optimisticMsg]);
            setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);

            await axios.post(
                `${API_BASE_URL}/api/chat/message`,
                {
                    receiverId: otherUserId,
                    message: msg,
                    receiverRole: capitalizedRole,
                    conversationId: convId
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );
        } catch (err: any) {
            console.error("Failed to send message:", err.response?.data || err.message);
        }
    };

    const handleClearChat = async () => {
        if (!activeConversationId) return;

        setShowMenu(false);
        try {
            const token = await AsyncStorage.getItem("token");
            await axios.delete(
                `${API_BASE_URL}/api/chat/clear/${activeConversationId}`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setMessages([]);
            Toast.show({
                type: 'success',
                text1: 'Chat Cleared',
                text2: 'All messages have been deleted'
            });
        } catch (err) {
            console.error("Failed to clear chat:", err);
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Failed to clear chat'
            });
        }
    };

    const renderMessage = ({ item }: { item: any }) => {
        const isMine = item.senderId === userId;
        return (
            <View style={[styles.msgWrapper, isMine ? styles.myMsgWrapper : styles.theirMsgWrapper]}>
                {!isMine && (
                    <View style={styles.msgAvatar}>
                        <Text style={styles.msgAvatarText}>{otherUserName?.charAt(0) || "U"}</Text>
                    </View>
                )}
                <View style={[styles.msgBubble, isMine ? styles.myMsgBubble : styles.theirMsgBubble]}>
                    <Text style={[styles.msgText, isMine && styles.myMsgText]}>{item.message || item.content}</Text>
                </View>
            </View>
        );
    };

    return (
        <View style={styles.screen}>
            <KeyboardAvoidingView
                style={styles.keyboardView}
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
            >
                <LinearGradient colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]} style={styles.container}>
                    {/* HEADER */}
                    <View style={styles.header}>
                        <TouchableOpacity
                            onPress={() => navigation.goBack()}
                            style={styles.backBtn}
                            accessibilityLabel="Go back"
                            accessibilityRole="button"
                        >
                            <Ionicons name="chevron-back" size={28} color="#fff" />
                        </TouchableOpacity>
                        <View style={styles.headerCenter}>
                            <View style={styles.avatarSmall}>
                                <Text style={styles.avatarSmallText}>{otherUserName?.charAt(0) || "U"}</Text>
                            </View>
                            <View>
                                <Text style={styles.headerName}>{otherUserName}</Text>
                                <Text style={styles.headerRole}>{otherUserRole}</Text>
                            </View>
                        </View>
                        <TouchableOpacity
                            onPress={() => setShowMenu(true)}
                            accessibilityLabel="More options"
                            accessibilityRole="button"
                        >
                            <Ionicons name="ellipsis-vertical" size={24} color="#fff" />
                        </TouchableOpacity>
                    </View>

                    {/* MESSAGES */}
                    <FlatList
                        ref={flatListRef}
                        data={messages}
                        keyExtractor={(item) => item.id.toString()}
                        renderItem={renderMessage}
                        contentContainerStyle={styles.listContent}
                        ListHeaderComponent={
                            <View style={styles.dateContainer}>
                                <View style={styles.dateBadge}>
                                    <Text style={styles.dateText}>Today</Text>
                                </View>
                            </View>
                        }
                        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                    />

                    {/* INPUT */}
                    <View style={styles.inputArea}>
                        <View style={styles.inputContainer}>
                            <TouchableOpacity
                                style={styles.emojiBtn}
                                accessibilityLabel="Add emoji"
                                accessibilityRole="button"
                            >
                                <Ionicons name="happy-outline" size={24} color="#666" />
                            </TouchableOpacity>
                            <TextInput
                                style={styles.input}
                                placeholder="Type a Message"
                                placeholderTextColor="#666"
                                value={text}
                                onChangeText={setText}
                                multiline
                                accessibilityLabel="Message input"
                                accessibilityHint="Type your message here"
                            />
                            <TouchableOpacity
                                onPress={handleSend}
                                style={styles.sendBtn}
                                accessibilityLabel="Send message"
                                accessibilityRole="button"
                            >
                                <Ionicons name="send" size={20} color="#000" />
                            </TouchableOpacity>
                        </View>
                    </View>

                </LinearGradient>
            </KeyboardAvoidingView>

            <View style={{ height: 65 + (insets.bottom || 10), backgroundColor: '#00000011' }}>
                {userRole === "podcaster" ? (
                    <BottomNavbarPodcaster activeTab="Chat" onTabPress={(tab) => {
                        if (tab === "Home") (navigation as any).replace("PodcasterHome");
                        if (tab === "Create") (navigation as any).replace("Create");
                        if (tab === "User") (navigation as any).replace("PodcasterProfile");
                    }} />
                ) : userRole === "listener" ? (
                    <BottomNavbar activeTab="Chat" onTabPress={(tab) => {
                        if (tab === "Home") (navigation as any).replace("ListenerHome");
                        if (tab === "Search") navigation.navigate("ListenerHome", { openSearch: true });
                        if (tab === "Library") navigation.navigate("Library" as any);
                    }} />
                ) : null}
            </View>

            {/* CUSTOM MENU MODAL */}
            <Modal
                visible={showMenu}
                transparent
                animationType="fade"
                onRequestClose={() => setShowMenu(false)}
            >
                <TouchableOpacity
                    style={styles.menuOverlay}
                    activeOpacity={1}
                    onPress={() => setShowMenu(false)}
                >
                    <View style={styles.menuBox}>
                        <TouchableOpacity style={styles.menuItem} onPress={handleClearChat}>
                            <Ionicons name="trash-outline" size={20} color="#ff4444" />
                            <Text style={styles.menuItemTextRed}>Clear Chat</Text>
                        </TouchableOpacity>

                        <View style={styles.menuDivider} />

                        <TouchableOpacity style={styles.menuItem} onPress={() => setShowMenu(false)}>
                            <Ionicons name="close-outline" size={20} color="#fff" />
                            <Text style={styles.menuItemText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: "#000" },
    keyboardView: { flex: 1 },
    container: { flex: 1 },
    header: {
        paddingTop: 50,
        paddingBottom: 15,
        paddingHorizontal: 20,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#1a1a1a",
    },
    backBtn: { marginRight: 12 },
    headerCenter: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    avatarSmall: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "rgba(230, 241, 74, 0.2)",
        alignItems: "center",
        justifyContent: "center",
    },
    avatarSmallText: { color: "#E6F14A", fontSize: 18, fontWeight: "bold" },
    headerName: { color: "#fff", fontSize: 16, fontWeight: "700" },
    headerRole: { color: "#888", fontSize: 12, textTransform: "uppercase" },
    dateContainer: {
        alignItems: "center",
        marginVertical: 20,
    },
    dateBadge: {
        backgroundColor: "rgba(255,255,255,0.1)",
        paddingHorizontal: 16,
        paddingVertical: 6,
        borderRadius: 12,
    },
    dateText: {
        color: "#888",
        fontSize: 12,
        fontWeight: "600",
    },
    listContent: { padding: 20, paddingBottom: 20 },
    msgWrapper: { marginBottom: 12, flexDirection: "row", alignItems: "flex-end" },
    myMsgWrapper: { justifyContent: "flex-end" },
    theirMsgWrapper: { justifyContent: "flex-start" },
    msgAvatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: "rgba(255,255,255,0.1)",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 8,
    },
    msgAvatarText: { color: "#fff", fontSize: 14, fontWeight: "bold" },
    msgBubble: { borderRadius: 18, padding: 12, maxWidth: "75%" },
    myMsgBubble: { backgroundColor: "#B8AF0E", borderBottomRightRadius: 4 },
    theirMsgBubble: { backgroundColor: "rgba(255,255,255,0.1)", borderBottomLeftRadius: 4 },
    msgText: { color: "#fff", fontSize: 15, lineHeight: 20 },
    myMsgText: { color: "#000" },
    inputArea: {
        padding: 16,
        paddingBottom: 16,
        backgroundColor: "rgba(34, 36, 5, 1)",
    },
    inputContainer: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "rgba(255,255,255,0.08)",
        borderRadius: 25,
        paddingLeft: 16,
        paddingRight: 6,
        paddingVertical: 8,
    },
    emojiBtn: {
        marginRight: 8,
    },
    input: { flex: 1, color: "#fff", fontSize: 15, maxHeight: 100 },
    sendBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "#E6F14A",
        justifyContent: "center",
        alignItems: "center",
        marginLeft: 8,
    },

    /* MENU MODAL STYLES */
    menuOverlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.7)",
        justifyContent: "flex-start",
        alignItems: "flex-end",
        paddingTop: 60,
        paddingRight: 20,
    },
    menuBox: {
        backgroundColor: "#1a1a1a",
        borderRadius: 16,
        padding: 8,
        width: 180,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
        elevation: 10,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
    },
    menuItem: {
        flexDirection: "row",
        alignItems: "center",
        padding: 12,
        gap: 12,
    },
    menuItemText: {
        color: "#fff",
        fontSize: 15,
        fontWeight: "600",
    },
    menuItemTextRed: {
        color: "#ff4444",
        fontSize: 15,
        fontWeight: "700",
    },
    menuDivider: {
        height: 1,
        backgroundColor: "rgba(255,255,255,0.05)",
        marginHorizontal: 8,
    },
});
