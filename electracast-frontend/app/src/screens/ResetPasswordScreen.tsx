import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
    ActivityIndicator,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import Toast from 'react-native-toast-message';
import { RootStackParamList } from "../../App";
import { API_BASE_URL } from "../config/api";

type Props = NativeStackScreenProps<RootStackParamList, "ResetPassword">;

export default function ResetPasswordScreen({ route, navigation }: Props) {
    const { email, code } = route.params;
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleReset = async () => {
        if (!newPassword || !confirmPassword) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Please fill all fields'
            });
            return;
        }

        if (newPassword !== confirmPassword) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Passwords do not match'
            });
            return;
        }

        if (newPassword.length < 6) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Password must be at least 6 characters'
            });
            return;
        }

        setLoading(true);
        try {
            const res = await axios.post(`${API_BASE_URL}/api/auth/reset-password`, {
                email,
                code,
                newPassword,
            });

            if (res.data.success) {
                Toast.show({
                    type: 'success',
                    text1: 'Success',
                    text2: 'Password updated successfully!'
                });
                navigation.navigate("Login");
            }
        } catch (err: any) {
            console.error("Reset password error:", err);
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: err.response?.data?.message || "Failed to reset password"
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
                <View style={styles.glassCard}>
                    <Text style={styles.title}>Create New Password</Text>
                    <Text style={styles.subtitle}>
                        Your new password must be different from previous used passwords.
                    </Text>

                    <View style={styles.inputWrapper}>
                        <Ionicons name="lock-closed-outline" size={20} color="rgba(255,255,255,0.4)" style={styles.inputIcon} />
                        <TextInput
                            placeholder="New Password"
                            placeholderTextColor="rgba(255,255,255,0.3)"
                            style={styles.input}
                            value={newPassword}
                            onChangeText={setNewPassword}
                            secureTextEntry={!showPassword}
                        />
                        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                            <Ionicons
                                name={showPassword ? "eye-off-outline" : "eye-outline"}
                                size={20}
                                color="rgba(255,255,255,0.4)"
                            />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.inputWrapper}>
                        <Ionicons name="lock-closed-outline" size={20} color="rgba(255,255,255,0.4)" style={styles.inputIcon} />
                        <TextInput
                            placeholder="Confirm New Password"
                            placeholderTextColor="rgba(255,255,255,0.3)"
                            style={styles.input}
                            value={confirmPassword}
                            onChangeText={setConfirmPassword}
                            secureTextEntry={!showPassword}
                        />
                    </View>

                    <TouchableOpacity
                        style={styles.button}
                        onPress={handleReset}
                        disabled={loading}
                        activeOpacity={0.8}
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
                                <Text style={styles.buttonText}>Reset Password</Text>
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
    glassCard: {
        width: "100%",
        backgroundColor: "rgba(255, 255, 255, 0.05)",
        borderRadius: 32,
        padding: 32,
        alignItems: "center",
        borderWidth: 1,
        borderColor: "rgba(255, 255, 255, 0.1)",
    },
    title: { fontSize: 26, fontWeight: "800", color: "#fff", marginBottom: 12, textAlign: "center" },
    subtitle: {
        fontSize: 15,
        color: "rgba(255, 255, 255, 0.6)",
        textAlign: "center",
        lineHeight: 22,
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
        marginBottom: 16,
    },
    inputIcon: { marginRight: 12 },
    input: { flex: 1, color: "#fff", fontSize: 16, fontWeight: "600" },
    button: { width: "100%", height: 56, borderRadius: 16, overflow: "hidden", marginTop: 24 },
    buttonGradient: { flex: 1, alignItems: "center", justifyContent: "center" },
    buttonText: { color: "#000", fontWeight: "800", fontSize: 18 },
});
