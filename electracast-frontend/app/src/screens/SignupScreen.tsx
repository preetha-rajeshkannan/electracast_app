import { Ionicons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import Constants from "expo-constants";
import * as Google from "expo-auth-session/providers/google";
import { makeRedirectUri } from "expo-auth-session";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Toast from 'react-native-toast-message';
import { RootStackParamList } from "../../App";
import { API_BASE_URL } from "../config/api";

type Props = NativeStackScreenProps<RootStackParamList, "Signup">;

WebBrowser.maybeCompleteAuthSession();

export default function SignupScreen({ navigation }: Props) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const isExpoGo = Constants.executionEnvironment === 'storeClient' || Constants.appOwnership === 'expo';

  const redirectUri = isExpoGo
    ? makeRedirectUri({ useProxy: false })
    : makeRedirectUri({ native: "com.electracast.app://" });

  console.log("Google Signup Debug:", {
    isExpoGo,
    appOwnership: Constants.appOwnership,
    executionEnvironment: Constants.executionEnvironment,
    redirectUri
  });

  const [request, response, promptAsync] = Google.useAuthRequest({
    androidClientId: isExpoGo ? undefined : "160940346786-bch3q4mde32eto841uctbn0j70gur3c3.apps.googleusercontent.com",
    clientId: "160940346786-9367cugct8i5fcgqajnb2q9l0urdqddh.apps.googleusercontent.com",
    webClientId: "160940346786-9367cugct8i5fcgqajnb2q9l0urdqddh.apps.googleusercontent.com",
    redirectUri
  });

  React.useEffect(() => {
    if (response?.type === "success") {
      const { authentication } = response;
      handleGoogleLogin(authentication?.accessToken);
    }
  }, [response]);

  const handleGoogleLogin = async (googleToken: string | undefined) => {
    if (!googleToken) return;

    try {
      const res = await axios.post(
        `${API_BASE_URL}/api/auth/google`,
        {
          token: googleToken,
          role: role.toLowerCase(),
        },
        { headers: { "Content-Type": "application/json" } }
      );

      const { token, user } = res.data.data;

      await AsyncStorage.setItem("token", token);
      await AsyncStorage.setItem("user", JSON.stringify(user));

      Toast.show({
        type: 'success',
        text1: 'Welcome!',
        text2: `Signed up as ${user.name || 'User'}`
      });

      // 🔥 LISTENER FLOW
      if (user.role === "listener") {
        navigation.reset({
          index: 0,
          routes: [{ name: "ListenerHome" }],
        });
        return;
      }

      // 🔥 PODCASTER SETUP FLOW
      if (!user.profileCompleted) {
        navigation.reset({
          index: 0,
          routes: [
            {
              name: "ProfileSetup",
              params: { token },
            },
          ],
        });
        return;
      }

      // ✅ SETUP ALREADY COMPLETED → HOME
      navigation.reset({
        index: 0,
        routes: [{ name: "PodcasterHome" }],
      });

    } catch (err: any) {
      console.log("Google Signup Error:", err);
      Toast.show({
        type: 'error',
        text1: 'Google Signup Failed',
        text2: 'Could not sign up with Google'
      });
    }
  };

  // Role switch
  const roles = ["Podcaster", "Listener"];
  const [roleIndex, setRoleIndex] = useState(0);
  const role = roles[roleIndex];

  const handlePrevious = () =>
    setRoleIndex((prev) => (prev === 0 ? roles.length - 1 : prev - 1));
  const handleNext = () =>
    setRoleIndex((prev) => (prev === roles.length - 1 ? 0 : prev + 1));

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Signup function
  // Only updated handleSignup
  const handleSignup = async () => {
    setEmailError("");
    if (!name || !email || !password) {
      if (!email) setEmailError("Email is required");
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Please fill all fields'
      });
      return;
    }

    if (!validateEmail(email)) {
      setEmailError("Please enter a valid email address");
      return;
    }

    if (isLoading) return; // Prevent duplicate submissions

    setIsLoading(true);
    try {
      const res = await axios.post(
        `${API_BASE_URL}/api/auth/signup`,
        { name, email, password, role },
        { headers: { "Content-Type": "application/json" } }
      );
      Toast.show({
        type: 'success',
        text1: 'Success',
        text2: res.data.message || res.data.msg
      });
      // Navigate to OTP verification screen
      navigation.navigate("VerifyEmail", { email });
    } catch (err: any) {
      const serverError = err.response?.data?.message || err.response?.data?.msg || "Server error";
      console.log("Signup Error:", serverError);

      if (
        serverError.toLowerCase().includes("email") ||
        serverError.toLowerCase().includes("user already exists")
      ) {
        setEmailError(serverError);
      } else {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: serverError
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={["#3D3A00", "#1F1D00"]}
        style={styles.background}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
            style={{ overflow: "visible" }}
          >
            {/* Logo with waveforms */}
            <View style={styles.logoWaveWrapper}>
              <Image
                source={require("../../../assets/images/image.png")}
                style={[styles.waveform, { marginRight: -25, top: -15 }]}
                resizeMode="contain"
              />
              <Image
                source={require("../../../assets/images/electracast-logo.png")}
                style={styles.logo}
                resizeMode="contain"
              />
              <Image
                source={require("../../../assets/images/image.png")}
                style={[styles.waveform, { marginLeft: -25, top: 15 }]}
                resizeMode="contain"
              />
            </View>

            {/* Role Switch */}
            <View style={styles.roleButton}>
              <TouchableOpacity
                onPress={handlePrevious}
                style={styles.iconButton}
                disabled={roleIndex === 0}
                accessibilityLabel="Previous role"
                accessibilityRole="button"
              >
                <Image
                  source={require("../../../assets/images/previous.png")}
                  style={[
                    styles.roleIcon,
                    { tintColor: roleIndex === 0 ? "#868654ff" : "#D2CF2F" },
                  ]}
                />
              </TouchableOpacity>

              <Text style={styles.roleText}>{role}</Text>

              <TouchableOpacity
                onPress={handleNext}
                style={styles.iconButton}
                disabled={roleIndex === roles.length - 1}
                accessibilityLabel="Next role"
                accessibilityRole="button"
              >
                <Image
                  source={require("../../../assets/images/next-button.png")}
                  style={[
                    styles.roleIcon,
                    {
                      tintColor:
                        roleIndex === roles.length - 1 ? "#868654ff" : "#D2CF2F",
                    },
                  ]}
                />
              </TouchableOpacity>
            </View>

            {/* Inputs */}

            <View style={styles.inputContainer}>
              <TextInput
                placeholder="Username"
                placeholderTextColor="#bbb"
                style={styles.input}
                value={name}
                onChangeText={setName}
                accessibilityLabel="Username"
                accessibilityHint="Enter your username"
                textContentType="username"
                autoComplete="username"
              />

              <TextInput
                placeholder="Email Address"
                placeholderTextColor="#bbb"
                style={[styles.input, emailError ? styles.inputError : null]}
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (emailError) setEmailError("");
                }}
                accessibilityLabel="Email address"
                accessibilityHint="Enter your email address"
                keyboardType="email-address"
                textContentType="emailAddress"
                autoComplete="email"
                autoCapitalize="none"
              />
              {emailError ? (
                <Text style={styles.errorText}>{emailError}</Text>
              ) : null}
              <TextInput
                placeholder="Password"
                placeholderTextColor="#bbb"
                secureTextEntry
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                accessibilityLabel="Password"
                accessibilityHint="Create a password"
                textContentType="newPassword"
                autoComplete="password-new"
              />
            </View>

            {/* Signup Button */}
            <TouchableOpacity
              style={[styles.createButton, isLoading && styles.createButtonDisabled]}
              onPress={handleSignup}
              disabled={isLoading}
              accessibilityLabel={isLoading ? "Creating account" : "Create account"}
              accessibilityRole="button"
            >
              {isLoading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator color="#111" size="small" />
                  <Text style={styles.createButtonText}>Creating Account...</Text>
                </View>
              ) : (
                <Text style={styles.createButtonText}>Create Account</Text>
              )}
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.orContainer}>
              <View style={styles.line} />
              <Text style={styles.orText}>or</Text>
              <View style={styles.line} />
            </View>

            {/* Social Login */}
            <View style={styles.socialRow}>
              <TouchableOpacity
                style={styles.googleButton}
                accessibilityLabel="Continue with Google"
                accessibilityRole="button"
                disabled={!request}
                onPress={() => {
                  promptAsync();
                }}
              >
                <Image
                  source={require("../../../assets/images/google.png")}
                  style={styles.googleIcon}
                />
                <Text style={styles.socialTextWhite}>Google</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.appleButton}
                accessibilityLabel="Continue with Apple"
                accessibilityRole="button"
              >
                <Ionicons name="logo-apple" size={22} color="#000" />
                <Text style={styles.socialTextWhite}>Apple</Text>
              </TouchableOpacity>
            </View>
            {/* Footer */}
            <TouchableOpacity
              onPress={() => navigation.navigate("Login")}
              accessibilityLabel="Sign in to existing account"
              accessibilityRole="link"
            >
              <Text style={styles.SignUpText}>
                Already have an account? Sign In
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  background: { flex: 1, paddingHorizontal: 35, paddingTop: 100 },
  logoWrapper: { alignItems: "center", marginBottom: 10 },
  logoWaveWrapper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    position: "relative",
    marginHorizontal: -35,
  },
  logo: {
    width: 171,
    height: 174,
    zIndex: 2,
  },
  waveform: {
    width: 200,
    height: 142,
    position: "relative",
    zIndex: 1,
  },

  roleButton: {
    flexDirection: "row",
    backgroundColor: "#43431D",
    paddingVertical: 2,
    paddingHorizontal: 15,
    borderRadius: 12,
    alignSelf: "center",
    alignItems: "center",
    marginTop: 60,
    marginBottom: 20,
  },
  roleText: {
    color: "#D2CF2F",
    fontWeight: "700",
    fontSize: 16,
    marginHorizontal: 12,
  },
  iconButton: { padding: 8 },
  roleIcon: { width: 20, height: 20, resizeMode: "contain" },

  inputContainer: { marginTop: 10, width: "100%" },
  input: {
    backgroundColor: "rgba(255,255,255,0.1)",
    borderColor: "#f5efef",
    borderWidth: 2,
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 13,
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 15,
  },
  inputError: {
    borderColor: "#FF3B30",
  },
  errorText: {
    color: "#FF3B30",
    fontSize: 12,
    marginTop: -10,
    marginBottom: 10,
    marginLeft: 5,
    fontWeight: "600",
  },


  createButton: {
    backgroundColor: "rgba(233, 223, 26, 0.8)",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
  },
  createButtonDisabled: {
    backgroundColor: "rgba(233, 223, 26, 0.4)",
    opacity: 0.7,
  },
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  createButtonText: { color: "#111", fontSize: 16, fontWeight: "800" },

  orContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 20,
  },
  line: { flex: 1, height: 1, backgroundColor: "#555" },
  orText: { marginHorizontal: 10, color: "#bbb", fontSize: 16 },

  socialRow: { flexDirection: "row", justifyContent: "center" },
  googleButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: 130,
    height: 46,
    paddingVertical: 10,
    paddingHorizontal: 31,
    marginRight: 31,
    borderWidth: 1,
    borderColor: "gray",
    borderRadius: 2,

    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  googleIcon: {
    width: 20,
    height: 20,
    marginRight: 10,
  },

  appleButton: {
    flexDirection: "row",
    paddingVertical: 10,
    paddingHorizontal: 31,
    alignItems: "center",
    justifyContent: "center",
    width: 130,
    height: 46,
    borderWidth: 1,
    borderRadius: 2,
    borderColor: "gray",
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  socialTextWhite: { color: "#FFF", marginLeft: 10, fontWeight: "600" },

  SignUpText: {
    marginTop: 25,
    alignSelf: "center",
    color: "#f5f4f0ff",
    textDecorationLine: "underline",
    fontWeight: "600",
  },
});
