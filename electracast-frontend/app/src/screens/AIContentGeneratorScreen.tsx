import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
    ActivityIndicator,
    Clipboard,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import Toast from 'react-native-toast-message';
import { RootStackParamList } from "../../App";
import BottomNavbarPodcaster from "../../components/ui/BottomNavbarPodcaster";
import { generatePodcastContent } from "../services/geminiService";

type Props = NativeStackScreenProps<RootStackParamList, "AIContentGenerator">;

export default function AIContentGeneratorScreen({ navigation }: Props) {
    const [description, setDescription] = useState("");
    const [isGenerating, setIsGenerating] = useState(false);
    const [isGenerated, setIsGenerated] = useState(false);

    const [generatedContent, setGeneratedContent] = useState({
        title: "",
        description: "",
        hashtags: "",
    });

    const handleGenerate = async () => {
        if (!description.trim()) {
            Toast.show({
                type: 'error',
                text1: 'Input Required',
                text2: 'Please describe your episode first.'
            });
            return;
        }

        setIsGenerating(true);
        setIsGenerated(false);

        try {
            const result = await generatePodcastContent(description);
            setGeneratedContent(result);
            setIsGenerated(true);
        } catch (error: any) {
            console.error("Content generation failed:", error);
            Toast.show({
                type: 'error',
                text1: 'Generation Failed',
                text2: error.message || "An unexpected error occurred. Please check your API key and try again."
            });
        } finally {
            setIsGenerating(false);
        }
    };

    const copyToClipboard = (text: string, label: string) => {
        Clipboard.setString(text);
        Toast.show({
            type: 'success',
            text1: 'Copied!',
            text2: `${label} has been copied to your clipboard.`
        });
    };

    return (
        <View style={styles.screen}>
            <LinearGradient
                colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]}
                style={styles.container}
            >
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.scrollContent}
                >
                    {/* HEADER */}
                    <View style={styles.header}>
                        <TouchableOpacity onPress={() => navigation.goBack()}>
                            <Ionicons name="chevron-back" size={26} color="#fff" />
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>AI Content Generator</Text>
                        <View style={{ width: 26 }} />
                    </View>

                    {/* INPUT SECTION */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Episode Information</Text>
                        <Text style={styles.label}>Describe Your Episode</Text>
                        <TextInput
                            style={styles.textArea}
                            multiline
                            placeholder="What is your episode about? (e.g. The future of AI in music production)"
                            placeholderTextColor="rgba(255,255,255,0.2)"
                            value={description}
                            onChangeText={setDescription}
                            editable={!isGenerating}
                        />

                        <TouchableOpacity
                            style={[styles.generateBtn, isGenerating && styles.generateBtnDisabled]}
                            onPress={handleGenerate}
                            activeOpacity={0.8}
                            disabled={isGenerating}
                        >
                            {isGenerating ? (
                                <ActivityIndicator color="#000" />
                            ) : (
                                <Text style={styles.generateBtnText}>Generate Content</Text>
                            )}
                        </TouchableOpacity>
                    </View>

                    {/* RESULTS SECTION */}
                    {isGenerated && !isGenerating && (
                        <View style={styles.resultsContainer}>
                            <ResultCard
                                label="Generated Title"
                                content={generatedContent.title}
                                onCopy={() => copyToClipboard(generatedContent.title, "Title")}
                            />
                            <ResultCard
                                label="Generated Description"
                                content={generatedContent.description}
                                onCopy={() => copyToClipboard(generatedContent.description, "Description")}
                            />
                            <ResultCard
                                label="Generated Hashtags"
                                content={generatedContent.hashtags}
                                onCopy={() => copyToClipboard(generatedContent.hashtags, "Hashtags")}
                            />
                        </View>
                    )}
                </ScrollView>

                <BottomNavbarPodcaster
                    activeTab="Create"
                    onTabPress={(tab: any) => {
                        if (tab === "Create") return;
                        if (tab === "Home") navigation.navigate("PodcasterHome");
                        if (tab === "Chat") navigation.navigate("Conversations");
                        if (tab === "User") navigation.navigate("PodcasterProfile");
                    }}
                />
            </LinearGradient>
        </View>
    );
}

const ResultCard = ({ label, content, onCopy }: { label: string; content: string; onCopy: () => void }) => (
    <View style={styles.resultCard}>
        <View style={styles.resultHeader}>
            <Text style={styles.resultLabel}>{label}</Text>
            <TouchableOpacity onPress={onCopy}>
                <Ionicons name="copy-outline" size={20} color="rgba(255,255,255,0.6)" />
            </TouchableOpacity>
        </View>
        <Text style={styles.resultContent}>{content}</Text>
    </View>
);

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: "#000",
    },
    container: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 120,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        marginTop: 60,
        marginBottom: 30,
    },
    headerTitle: {
        color: "#fff",
        fontSize: 20,
        fontWeight: "900",
        letterSpacing: -0.5,
    },
    section: {
        paddingHorizontal: 24,
    },
    sectionTitle: {
        color: "#fff",
        fontSize: 18,
        fontWeight: "700",
        marginBottom: 4,
    },
    label: {
        color: "#888",
        fontSize: 14,
        fontWeight: "500",
        marginBottom: 12,
    },
    textArea: {
        backgroundColor: "rgba(255,255,255,0.05)",
        borderRadius: 16,
        padding: 16,
        color: "#fff",
        fontSize: 16,
        height: 150,
        textAlignVertical: "top",
        borderWidth: 1,
        borderColor: "#E6F14A",
        marginBottom: 20,
    },
    generateBtn: {
        backgroundColor: "#E6F14A",
        height: 48,
        borderRadius: 12,
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 30,
    },
    generateBtnDisabled: {
        opacity: 0.6,
    },
    generateBtnText: {
        color: "#000",
        fontSize: 14,
        fontWeight: "700",
    },
    resultsContainer: {
        paddingHorizontal: 24,
        gap: 16,
    },
    resultCard: {
        backgroundColor: "rgba(255,255,255,0.03)",
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: "rgba(230, 241, 74, 0.1)",
        marginBottom: 16,
    },
    resultHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 8,
    },
    resultLabel: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "700",
    },
    resultContent: {
        color: "#aaa",
        fontSize: 14,
        lineHeight: 20,
    },
});
