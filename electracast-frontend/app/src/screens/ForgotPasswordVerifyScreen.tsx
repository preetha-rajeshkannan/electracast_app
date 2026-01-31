import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useRef, useState } from "react";
import {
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

type Props = NativeStackScreenProps<RootStackParamList, "ForgotPasswordVerify">;

export default function ForgotPasswordVerifyScreen({ route, navigation }: Props) {
    const email = route?.params?.email ?? "";
    const [otp, setOtp] = useState(["", "", "", "", "", ""]);
    const inputsRef = useRef<TextInput[]>([]);

    const handleChange = (text: string, index: number) => {
        const newOtp = [...otp];
        newOtp[index] = text;
        setOtp(newOtp);
        if (text && index < 5) {
            inputsRef.current[index + 1]?.focus();
        }
    };

    const handleVerify = async () => {
        const code = otp.join("");
        if (code.length < 6) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Please enter full OTP'
            });
            return;
        }

        try {
            const res = await axios.post(`${API_BASE_URL}/api/auth/verify-reset-code`, {
                email: email.toLowerCase(),
                code,
            });

            if (res.data.success) {
                // Code is correct, now go to ResetPassword screen
                navigation.navigate("ResetPassword", { email, code });
            }
        } catch (err: any) {
            console.error("Verify error:", err);
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: err.response?.data?.message || "Verification failed. Please check the code."
            });
        }
    };

    const handleResend = async () => {
        try {
            await axios.post(`${API_BASE_URL}/api/auth/forgot-password`, {
                email: email.toLowerCase(),
            });
            Toast.show({
                type: 'success',
                text1: 'Success',
                text2: 'Verification code resent!'
            });
        } catch (err: any) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Failed to resend code'
            });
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
                    <View style={styles.iconCircle}>
                        <Image
                            source={require("../../../assets/images/mail.png")}
                            style={styles.checkIcon}
                            resizeMode="contain"
                        />
                    </View>

                    <Text style={styles.title}>Verify Code</Text>

                    <Text style={styles.subtitle}>
                        Enter the 6-digit code sent to{"\n"}
                        <Text style={styles.emailHighlight}>{email || "your@email.com"}</Text>
                    </Text>

                    <View style={styles.otpContainer}>
                        {otp.map((digit, index) => (
                            <TextInput
                                key={index}
                                ref={(el) => {
                                    if (el) inputsRef.current[index] = el;
                                }}
                                value={digit}
                                onChangeText={(text) =>
                                    handleChange(text.replace(/[^0-9]/g, ""), index)
                                }
                                keyboardType="numeric"
                                maxLength={1}
                                placeholder="-"
                                placeholderTextColor="rgba(255,255,255,0.2)"
                                style={[
                                    styles.otpInput,
                                    digit ? styles.otpInputFilled : null
                                ]}
                            />
                        ))}
                    </View>

                    <TouchableOpacity
                        style={styles.button}
                        onPress={handleVerify}
                        activeOpacity={0.8}
                    >
                        <LinearGradient
                            colors={["#FACC15", "#E9DF1A"]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.buttonGradient}
                        >
                            <Text style={styles.buttonText}>Verify OTP</Text>
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity onPress={handleResend} style={styles.resendContainer}>
                        <Text style={styles.resend}>
                            Didn’t receive code?{" "}
                            <Text style={styles.resendAction}>Resend</Text>
                        </Text>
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
    checkIcon: { width: 28, height: 28, tintColor: "#FACC15" },
    title: { fontSize: 28, fontWeight: "800", color: "#fff", marginBottom: 12, textAlign: "center" },
    subtitle: {
        fontSize: 16,
        color: "rgba(255, 255, 255, 0.6)",
        textAlign: "center",
        lineHeight: 24,
        marginBottom: 40,
    },
    emailHighlight: { color: "#FACC15", fontWeight: "700" },
    otpContainer: { flexDirection: "row", justifyContent: "space-between", width: "100%", marginBottom: 40 },
    otpInput: {
        width: 42,
        height: 56,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: "rgba(255, 255, 255, 0.1)",
        color: "#fff",
        fontSize: 22,
        fontWeight: "700",
        textAlign: "center",
        backgroundColor: "rgba(255, 255, 255, 0.03)",
    },
    otpInputFilled: { borderColor: "#FACC15", backgroundColor: "rgba(250, 204, 21, 0.05)" },
    button: { width: "100%", height: 56, borderRadius: 16, overflow: "hidden", marginBottom: 24 },
    buttonGradient: { flex: 1, alignItems: "center", justifyContent: "center" },
    buttonText: { color: "#000", fontWeight: "800", fontSize: 18 },
    resendContainer: { padding: 8 },
    resend: { fontSize: 15, color: "rgba(255, 255, 255, 0.5)", fontWeight: "500" },
    resendAction: { color: "#FACC15", fontWeight: "700", textDecorationLine: "underline" },
});
