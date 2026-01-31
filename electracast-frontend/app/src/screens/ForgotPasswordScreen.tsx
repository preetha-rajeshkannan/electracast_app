import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
    ActivityIndicator,
    Image,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import Toast from 'react-native-toast-message';
import { RootStackParamList } from "../../App";
import { API_BASE_URL } from "../config/api";

type Props = NativeStackScreenProps<RootStackParamList, "ForgotPassword">;

export default function ForgotPasswordScreen({ navigation }: Props) {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async () => {
        if (!email) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Please enter your email address'
            });
            return;
        }

        setLoading(true);
        try {
            const res = await axios.post(`${API_BASE_URL}/api/auth/forgot-password`, {
                email: email.toLowerCase(),
            });

            if (res.data.success) {
                Toast.show({
                    type: 'success',
                    text1: 'Success',
                    text2: 'OTP has been sent to your email'
                });
                navigation.navigate("ForgotPasswordVerify", { email: email.toLowerCase() });
            }
        } catch (err: any) {
            console.error("Forgot password error:", err);
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: err.response?.data?.message || "Failed to process request"
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.screen}>
            <LinearGradient
                colors={["#000000", "#0f0f0f", "#1a1500"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.container}
            >
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                    accessibilityLabel="Go back"
                    accessibilityRole="button"
                >
                    <Ionicons name="chevron-back" size={28} color="#fff" />
                </TouchableOpacity>

                <View style={styles.glassCard}>
                    <View style={styles.iconCircle}>
                        <Image
                            source={require("../../../assets/images/mail.png")}
                            style={styles.lockIcon}
                            resizeMode="contain"
                        />
                    </View>

                    <Text style={styles.title}>Forgot Password?</Text>
                    <Text style={styles.subtitle}>
                        Don't worry! Enter your email below to receive a 6-digit verification code.
                    </Text>

                    <View style={styles.inputWrapper}>
                        <Ionicons name="mail-outline" size={20} color="rgba(255,255,255,0.4)" style={styles.inputIcon} />
                        <TextInput
                            placeholder="Email Address"
                            placeholderTextColor="rgba(255,255,255,0.3)"
                            style={styles.input}
                            value={email}
                            onChangeText={setEmail}
                            autoCapitalize="none"
                            keyboardType="email-address"
                            accessibilityLabel="Email address"
                            accessibilityHint="Enter your email to receive reset code"
                            textContentType="emailAddress"
                            autoComplete="email"
                        />
                    </View>

                    <TouchableOpacity
                        style={styles.button}
                        onPress={handleSubmit}
                        disabled={loading}
                        activeOpacity={0.8}
                        accessibilityLabel={loading ? "Sending code" : "Send code"}
                        accessibilityRole="button"
                    >
                        <LinearGradient
                            colors={["#FACC15", "#E9DF1A"]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.buttonGradient}
                        >
                            {loading ? (
                                <ActivityIndicator color="#000" />
                            ) : (
                                <Text style={styles.buttonText}>Send Code</Text>
                            )}
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            </LinearGradient>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: "#000" },
    container: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 },
    backButton: {
        position: "absolute",
        top: 60,
        left: 20,
        zIndex: 10,
        padding: 8,
    },
    glassCard: {
        width: "100%",
        backgroundColor: "rgba(255, 255, 255, 0.05)",
        borderRadius: 32,
        padding: 32,
        alignItems: "center",
        borderWidth: 1,
        borderColor: "rgba(255, 255, 255, 0.1)",
    },
    iconCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: "rgba(250, 204, 21, 0.1)",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 24,
        borderWidth: 1,
        borderColor: "rgba(250, 204, 21, 0.2)",
    },
    lockIcon: { width: 28, height: 28, tintColor: "#FACC15" },
    title: { fontSize: 28, fontWeight: "800", color: "#fff", marginBottom: 12, textAlign: "center" },
    subtitle: {
        fontSize: 16,
        color: "rgba(255, 255, 255, 0.6)",
        textAlign: "center",
        lineHeight: 24,
        marginBottom: 40,
    },
    inputWrapper: {
        width: "100%",
        height: 56,
        borderRadius: 12,
        backgroundColor: "rgba(255, 255, 255, 0.03)",
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        borderWidth: 1.5,
        borderColor: "rgba(255, 255, 255, 0.1)",
        marginBottom: 24,
    },
    inputIcon: { marginRight: 12 },
    input: { flex: 1, color: "#fff", fontSize: 16, fontWeight: "600" },
    button: { width: "100%", height: 56, borderRadius: 16, overflow: "hidden" },
    buttonGradient: { flex: 1, alignItems: "center", justifyContent: "center" },
    buttonText: { color: "#000", fontWeight: "800", fontSize: 18 },
});
