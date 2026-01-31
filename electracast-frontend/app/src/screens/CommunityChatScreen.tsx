import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from "react-native";
import Toast from 'react-native-toast-message';
import { RootStackParamList } from "../../App";
import { API_BASE_URL } from "../config/api";

type Props = NativeStackScreenProps<RootStackParamList, "CommunityChat">;

type Message = {
    id: number;
    message: string;
    senderId?: number;
    sender_id?: number;
    createdAt?: string;
    created_at?: string;
};

export default function CommunityChatScreen({ navigation, route }: Props) {
    const { communityId, name, isCreator } = route.params;
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const flatListRef = useRef<FlatList>(null);

    const fetchMessages = async () => {
        try {
            const token = await AsyncStorage.getItem("token");
            const res = await axios.get(`${API_BASE_URL}/api/community/${communityId}/messages`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            setMessages(res.data.messages || []);
        } catch (err) {
            console.error("Failed to fetch messages", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMessages();
        const interval = setInterval(fetchMessages, 5000); // Poll every 5s
        return () => clearInterval(interval);
    }, []);

    const handleDeleteCommunity = async () => {
        Alert.alert(
            "Delete Community",
            "Are you sure you want to delete this community? This action is permanent and will remove all members.",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            const token = await AsyncStorage.getItem("token");
                            await axios.delete(`${API_BASE_URL}/api/community/${communityId}`, {
                                headers: { Authorization: `Bearer ${token}` }
                            });
                            Toast.show({
                                type: 'success',
                                text1: 'Deleted',
                                text2: 'Your community has been deleted.'
                            });
                            navigation.reset({
                                index: 0,
                                routes: [{ name: "Conversations" }],
                            });
                        } catch (err) {
                            console.error("Failed to delete community", err);
                            Toast.show({
                                type: 'error',
                                text1: 'Error',
                                text2: 'Could not delete community. Please try again.'
                            });
                        }
                    }
                }
            ]
        );
    };

    const handleLeave = async () => {
        Alert.alert(
            "Leave Community",
            "Are you sure you want to leave this community?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Leave",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            const token = await AsyncStorage.getItem("token");
                            await axios.post(`${API_BASE_URL}/api/community/leave/${communityId}`, {}, {
                                headers: { Authorization: `Bearer ${token}` }
                            });
                            navigation.goBack();
                        } catch (err) {
                            console.error("Failed to leave community", err);
                            Toast.show({
                                type: 'error',
                                text1: 'Error',
                                text2: 'Could not leave community. Please try again.'
                            });
                        }
                    }
                }
            ]
        );
    };

    const handleSend = async () => {
        if (!input.trim()) return;

        try {
            setSending(true);
            const token = await AsyncStorage.getItem("token");
            await axios.post(
                `${API_BASE_URL}/api/community/message`,
                { communityId, message: input },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setInput("");
            fetchMessages();
        } catch (err) {
            console.error("Failed to send message", err);
        } finally {
            setSending(false);
        }
    };

    const renderMessage = ({ item }: { item: Message }) => {
        const isMe = isCreator; // Currently only creator posts
        const dateStr = item.createdAt || item.created_at;
        const validDate = dateStr ? new Date(dateStr) : new Date();
        const displayTime = isNaN(validDate.getTime())
            ? "Recently"
            : validDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        return (
            <View style={[styles.messageBubble, isMe ? styles.myMessage : styles.theirMessage]}>
                <Text style={[styles.messageText, isMe ? styles.myMessageText : styles.theirMessageText]}>
                    {item.message}
                </Text>
                <Text style={[styles.messageTime, isMe ? styles.myMessageTime : styles.theirMessageTime]}>
                    {displayTime}
                </Text>
            </View>
        );
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            style={styles.screen}
            keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
        >
            <LinearGradient colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]} style={styles.shell}>
                {/* HEADER */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
                        <Ionicons name="chevron-back" size={24} color="#fff" />
                    </TouchableOpacity>
                    <View style={styles.headerInfo}>
                        <Text style={styles.communityName}>{name}</Text>
                        <View style={styles.statusRow}>
                            <View style={styles.activeDot} />
                            <Text style={styles.statusText}>Community Space</Text>
                        </View>
                    </View>
                    <TouchableOpacity
                        style={styles.headerBtn}
                        onPress={isCreator ? handleDeleteCommunity : handleLeave}
                    >
                        <Ionicons
                            name={isCreator ? "trash-outline" : "exit-outline"}
                            size={24}
                            color="#ff4444"
                        />
                    </TouchableOpacity>
                </View>

                {loading ? (
                    <View style={styles.center}>
                        <ActivityIndicator color="#E6F14A" />
                    </View>
                ) : (
                    <FlatList
                        ref={flatListRef}
                        data={messages}
                        renderItem={renderMessage}
                        keyExtractor={(item) => item.id.toString()}
                        contentContainerStyle={styles.messageList}
                        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                        ListEmptyComponent={
                            <View style={styles.emptyContainer}>
                                <Ionicons name="chatbubbles-outline" size={48} color="#333" />
                                <Text style={styles.emptyText}>No announcements yet.</Text>
                                {isCreator && (
                                    <Text style={styles.emptySubtext}>Start the conversation with your members!</Text>
                                )}
                            </View>
                        }
                    />
                )}

                {/* INPUT AREA - ONLY FOR CREATOR */}
                {isCreator ? (
                    <View style={styles.inputWrapper}>
                        <View style={styles.inputContainer}>
                            <TextInput
                                style={styles.input}
                                placeholder="Message your community..."
                                placeholderTextColor="#777"
                                value={input}
                                onChangeText={setInput}
                                multiline
                            />
                            <TouchableOpacity
                                style={[styles.sendBtn, !input.trim() && styles.sendBtnDisabled]}
                                onPress={handleSend}
                                disabled={sending || !input.trim()}
                            >
                                {sending ? (
                                    <ActivityIndicator color="#000" size="small" />
                                ) : (
                                    <Ionicons name="send" size={20} color="#000" />
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                ) : (
                    <View style={styles.listenerWarning}>
                        <Ionicons name="megaphone-outline" size={16} color="#777" />
                        <Text style={styles.listenerText}>Only the podcaster can post in this community.</Text>
                    </View>
                )}
            </LinearGradient>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: "#000" },
    shell: { flex: 1 },
    header: {
        height: 110,
        backgroundColor: "rgba(26, 26, 26, 0.4)",
        paddingTop: 50,
        paddingHorizontal: 16,
        flexDirection: "row",
        alignItems: "center",
        borderBottomWidth: 1,
        borderColor: "rgba(255,255,255,0.08)",
    },
    headerBtn: {
        width: 44,
        height: 44,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "rgba(255,255,255,0.05)",
        borderRadius: 22,
    },
    headerInfo: {
        flex: 1,
        alignItems: "center",
    },
    communityName: {
        color: "#fff",
        fontSize: 20,
        fontWeight: "900",
        letterSpacing: -0.5,
    },
    statusRow: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 4,
    },
    activeDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: "#E6F14A",
        marginRight: 6,
        shadowColor: "#E6F14A",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 4,
    },
    statusText: {
        color: "#E6F14A",
        fontSize: 12,
        fontWeight: "800",
        textTransform: "uppercase",
        letterSpacing: 1,
    },
    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    messageList: {
        padding: 20,
        paddingBottom: 40,
    },
    messageBubble: {
        maxWidth: "85%",
        padding: 14,
        borderRadius: 24,
        marginBottom: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    myMessage: {
        alignSelf: "flex-end",
        backgroundColor: "#E6F14A",
        borderBottomRightRadius: 4,
    },
    theirMessage: {
        alignSelf: "flex-start",
        backgroundColor: "rgba(255,255,255,0.08)",
        borderBottomLeftRadius: 4,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.12)",
    },
    messageText: {
        fontSize: 16,
        lineHeight: 22,
    },
    myMessageText: {
        color: "#000",
        fontWeight: "600",
    },
    theirMessageText: {
        color: "#fff",
        fontWeight: "500",
    },
    messageTime: {
        fontSize: 10,
        marginTop: 6,
    },
    myMessageTime: {
        color: "rgba(0,0,0,0.5)",
        alignSelf: "flex-end",
    },
    theirMessageTime: {
        color: "rgba(255,255,255,0.5)",
        alignSelf: "flex-start",
    },
    emptyContainer: {
        flex: 1,
        alignItems: "center",
        marginTop: 120,
    },
    emptyText: {
        color: "#fff",
        fontSize: 18,
        fontWeight: "800",
        marginTop: 20,
    },
    emptySubtext: {
        color: "#666",
        fontSize: 14,
        marginTop: 8,
        textAlign: "center",
        paddingHorizontal: 40,
        lineHeight: 20,
    },
    inputWrapper: {
        paddingHorizontal: 20,
        paddingBottom: Platform.OS === "ios" ? 40 : 25,
        paddingTop: 15,
        backgroundColor: "rgba(15,15,15,0.8)",
        borderTopWidth: 1,
        borderTopColor: "rgba(255,255,255,0.05)",
    },
    inputContainer: {
        flexDirection: "row",
        alignItems: "flex-end",
        backgroundColor: "rgba(255,255,255,0.08)",
        borderRadius: 28,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
    },
    input: {
        flex: 1,
        color: "#fff",
        fontSize: 16,
        maxHeight: 120,
        paddingTop: 8,
        paddingBottom: 8,
    },
    sendBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: "#E6F14A",
        justifyContent: "center",
        alignItems: "center",
        marginLeft: 12,
    },
    sendBtnDisabled: {
        backgroundColor: "#1a1a1a",
    },
    listenerWarning: {
        paddingVertical: 24,
        paddingHorizontal: 30,
        backgroundColor: "rgba(15,15,15,0.9)",
        alignItems: "center",
        flexDirection: 'row',
        justifyContent: 'center',
        borderTopWidth: 1,
        borderTopColor: "rgba(255,255,255,0.05)",
    },
    listenerText: {
        color: "#888",
        fontSize: 14,
        fontWeight: '700',
        marginLeft: 10
    }
});
