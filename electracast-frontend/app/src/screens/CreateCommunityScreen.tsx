import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { RootStackParamList } from "../../App";
import { API_BASE_URL } from "../config/api";

type Props = NativeStackScreenProps<RootStackParamList, "CreateCommunity">;

export default function CreateCommunityScreen({ navigation }: Props) {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [loading, setLoading] = useState(false);
    const [profile, setProfile] = useState<any>(null);

    useEffect(() => {
        const fetchProfileAndCheckCommunity = async () => {
            try {
                const token = await AsyncStorage.getItem("token");
                const res = await axios.get(`${API_BASE_URL}/api/podcaster/profile-page`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                setProfile(res.data);

                // Restriction check: Check if user already has a community
                const userStr = await AsyncStorage.getItem("user");
                const user = userStr ? JSON.parse(userStr) : null;
                const pId = user?.podcasterId || user?.id;

                if (pId) {
                    const commRes = await axios.get(`${API_BASE_URL}/api/community/by-creator/${pId}`, {
                        headers: { Authorization: `Bearer ${token}` },
                    });

                    const existingComm = commRes.data.community || commRes.data.communities?.[0];
                    if (existingComm) {
                        Alert.alert(
                            "Already Established",
                            "You already have a community. You can only maintain one at a time.",
                            [{ text: "OK", onPress: () => navigation.goBack() }]
                        );
                    }
                }
            } catch (err) {
                console.error("Failed to fetch data", err);
            }
        };
        fetchProfileAndCheckCommunity();
    }, []);

    const handleCreate = async () => {
        if (!name.trim()) return;

        try {
            setLoading(true);
            const token = await AsyncStorage.getItem("token");
            const res = await axios.post(
                `${API_BASE_URL}/api/community/create`,
                { name, description },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            if (res.data.communityId) {
                Alert.alert(
                    "Success 🎉",
                    "Your community has been launched successfully!",
                    [
                        {
                            text: "Great",
                            onPress: () => {
                                navigation.reset({
                                    index: 0,
                                    routes: [{ name: "Conversations" }],
                                });
                            }
                        }
                    ]
                );
            }
        } catch (err) {
            console.error("Failed to create community", err);
            Alert.alert("Error", "Failed to launch community. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const coverUri = profile?.coverImage || "https://via.placeholder.com/600x400";
    const logoUri = profile?.logo || "https://via.placeholder.com/150";

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.screen}
        >
            <LinearGradient colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]} style={styles.shell}>
                <ScrollView showsVerticalScrollIndicator={false}>
                    {/* HEADER */}
                    <View style={styles.header}>
                        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                            <Ionicons name="chevron-back" size={26} color="#fff" />
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>Establish Community</Text>
                        <View style={{ width: 40 }} />
                    </View>

                    {/* PREVIEW CARD */}
                    <View style={styles.previewContainer}>
                        <View style={styles.card}>
                            <Image source={{ uri: coverUri }} style={styles.previewCover} />
                            <LinearGradient
                                colors={["transparent", "rgba(0,0,0,0.8)"]}
                                style={styles.cardOverlay}
                            />
                            <View style={styles.cardContent}>
                                <Image source={{ uri: logoUri }} style={styles.previewLogo} />
                                <View style={{ flex: 1, marginLeft: 12 }}>
                                    <Text style={styles.previewName} numberOfLines={1}>
                                        {name || "Community Name"}
                                    </Text>
                                    <Text style={styles.previewTag}>Hosted by @{profile?.username || "podcaster"}</Text>
                                </View>
                            </View>
                        </View>
                        <Text style={styles.infoText}>
                            Your community will use your existing podcast branding to maintain consistency.
                        </Text>
                    </View>

                    {/* FORM */}
                    <View style={styles.form}>
                        <Text style={styles.inputLabel}>Community Name</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="e.g. The Tech Vanguard"
                            placeholderTextColor="#555"
                            value={name}
                            onChangeText={setName}
                        />

                        <Text style={styles.inputLabel}>Description</Text>
                        <TextInput
                            style={[styles.input, styles.textArea]}
                            placeholder="What is this community about?"
                            placeholderTextColor="#555"
                            value={description}
                            onChangeText={setDescription}
                            multiline
                            numberOfLines={4}
                        />

                        <TouchableOpacity
                            style={[styles.submitBtn, !name && styles.submitBtnDisabled]}
                            onPress={handleCreate}
                            disabled={loading || !name}
                        >
                            {loading ? (
                                <ActivityIndicator color="#000" />
                            ) : (
                                <>
                                    <Text style={styles.submitBtnText}>Launch Community</Text>
                                    <Ionicons name="rocket" size={20} color="#000" style={{ marginLeft: 8 }} />
                                </>
                            )}
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </LinearGradient>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: "#000" },
    shell: { flex: 1 },
    header: {
        height: 60,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        marginTop: 50,
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "rgba(255,255,255,0.05)",
        justifyContent: "center",
        alignItems: "center",
    },
    headerTitle: {
        color: "#fff",
        fontSize: 20,
        fontWeight: "900",
        letterSpacing: -0.5,
    },
    previewContainer: {
        padding: 20,
        alignItems: "center",
    },
    card: {
        width: "100%",
        height: 160,
        borderRadius: 24,
        overflow: "hidden",
        backgroundColor: "#111",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
    },
    previewCover: {
        width: "100%",
        height: "100%",
        opacity: 0.6,
    },
    cardOverlay: {
        ...StyleSheet.absoluteFillObject,
    },
    cardContent: {
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        padding: 16,
        flexDirection: "row",
        alignItems: "center",
    },
    previewLogo: {
        width: 50,
        height: 50,
        borderRadius: 25,
        borderWidth: 2,
        borderColor: "#E6F14A",
    },
    previewName: {
        color: "#fff",
        fontSize: 18,
        fontWeight: "900",
    },
    previewTag: {
        color: "#aaa",
        fontSize: 12,
        fontWeight: "600",
    },
    infoText: {
        color: "#666",
        fontSize: 13,
        textAlign: "center",
        marginTop: 16,
        paddingHorizontal: 20,
        lineHeight: 18,
    },
    form: {
        padding: 24,
    },
    inputLabel: {
        color: "#E6F14A",
        fontSize: 14,
        fontWeight: "800",
        marginBottom: 8,
        marginLeft: 4,
        textTransform: "uppercase",
        letterSpacing: 1,
    },
    input: {
        backgroundColor: "rgba(255,255,255,0.05)",
        borderRadius: 16,
        padding: 16,
        color: "#fff",
        fontSize: 16,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
    },
    textArea: {
        height: 120,
        textAlignVertical: "top",
    },
    submitBtn: {
        backgroundColor: "#E6F14A",
        height: 60,
        borderRadius: 30,
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        marginTop: 10,
        elevation: 8,
        shadowColor: "#E6F14A",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
    },
    submitBtnDisabled: {
        backgroundColor: "#444",
        shadowOpacity: 0,
    },
    submitBtnText: {
        color: "#000",
        fontSize: 18,
        fontWeight: "900",
    },
});
