import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
    Dimensions,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { RootStackParamList } from "../../App";
import BottomNavbarPodcaster from "../../components/ui/BottomNavbarPodcaster";

const { width } = Dimensions.get("window");
const CARD_WIDTH = (width - 60) / 2;

type Props = NativeStackScreenProps<RootStackParamList, "Create">;

const CreateScreen = ({ navigation }: Props) => {
    const insets = useSafeAreaInsets();

    const tools = [
        {
            id: "ai-content",
            title: "AI Content Generator",
            description: "Generate titles, descriptions & hashtags for your next hit.",
            icon: "sparkles",
            color: "#E6F14A",
            onPress: () => navigation.navigate("AIContentGenerator"),
        },
        {
            id: "audiogram",
            title: "Audiogram Creator",
            description: "Create Shareable Audio Waveforms",
            icon: "musical-notes",
            color: "#E6F14A",
            onPress: () => navigation.navigate("AudiogramCreator"),
        },
    ];

    const handleToolPress = (tool: any) => {
        if (tool.onPress) {
            tool.onPress();
        } else {
            console.log("No navigation defined for tool:", tool.id);
        }
    };

    return (
        <View style={styles.root}>
            <LinearGradient
                colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]}
                style={StyleSheet.absoluteFill}
            />
            <SafeAreaView style={[styles.container, { paddingTop: insets.top }]}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => navigation.goBack()}
                        accessibilityLabel="Go back"
                        accessibilityRole="button"
                    >
                        <Ionicons name="chevron-back" size={24} color="#fff" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Create</Text>
                    <View style={{ width: 40 }} />
                </View>

                {/* Section Title */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Create Content</Text>
                    <Text style={styles.sectionSubtitle}>
                        Tools To Help You Create Engaging Content
                    </Text>
                </View>

                {/* Tools Grid */}
                <View style={styles.toolsGrid}>
                    {tools.map((tool) => (
                        <TouchableOpacity
                            key={tool.id}
                            style={styles.toolCard}
                            onPress={() => handleToolPress(tool)}
                            activeOpacity={0.8}
                            accessibilityLabel={`${tool.title}: ${tool.description}`}
                            accessibilityRole="button"
                        >
                            <View style={styles.iconContainer}>
                                <Ionicons name={tool.icon as any} size={24} color={tool.color} />
                            </View>
                            <Text style={styles.toolTitle}>{tool.title}</Text>
                            <Text style={styles.toolDescription}>{tool.description}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                {/* Pro Tip */}
                <View style={styles.proTipContainer}>
                    <Text style={styles.proTipTitle}>Pro Tip</Text>
                    <Text style={styles.proTipText}>
                        Use AI Content Generator To Quickly Create Engaging Titles And
                        Descriptions For Your Episodes, Then Customize Them In The Editor.
                    </Text>
                </View>
            </SafeAreaView>

            <BottomNavbarPodcaster
                activeTab="Create"
                onTabPress={(tab: "Home" | "Create" | "Chat" | "User") => {
                    if (tab === "Create") return;
                    if (tab === "Home") navigation.navigate("PodcasterHome");
                    if (tab === "Chat") (navigation as any).navigate("Conversations");
                    if (tab === "User") (navigation as any).navigate("PodcasterProfile");
                }}
            />
        </View>
    );
};

export default CreateScreen;

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: "#0f0f0f",
    },
    container: {
        flex: 1,
        paddingHorizontal: 20,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 12,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "rgba(255,255,255,0.1)",
        alignItems: "center",
        justifyContent: "center",
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: "700",
        color: "#fff",
    },
    sectionHeader: {
        marginTop: 20,
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: "700",
        color: "#fff",
        marginBottom: 4,
    },
    sectionSubtitle: {
        fontSize: 14,
        color: "#888",
    },
    toolsGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        gap: 16,
    },
    toolCard: {
        width: CARD_WIDTH,
        backgroundColor: "rgba(255,255,255,0.05)",
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: "#E6F14A",
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 12,
        backgroundColor: "rgba(230,241,74,0.15)",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 12,
    },
    toolTitle: {
        fontSize: 14,
        fontWeight: "700",
        color: "#fff",
        marginBottom: 4,
    },
    toolDescription: {
        fontSize: 11,
        color: "#888",
        lineHeight: 16,
    },
    proTipContainer: {
        marginTop: 40,
        padding: 16,
        backgroundColor: "rgba(255,255,255,0.03)",
        borderRadius: 12,
    },
    proTipTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: "#fff",
        marginBottom: 8,
    },
    proTipText: {
        fontSize: 13,
        color: "#888",
        lineHeight: 20,
    },
});
