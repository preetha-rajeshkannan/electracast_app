import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import Toast from 'react-native-toast-message';
import { RootStackParamList } from "../../App";
import { API_BASE_URL } from "../config/api";

type Props = NativeStackScreenProps<RootStackParamList, "Login">;

export default function LoginScreen({ navigation }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");

  /** Role switch **/
  const roles = ["Podcaster", "Listener"];
  const [roleIndex, setRoleIndex] = useState(0);
  const role = roles[roleIndex];

  const handlePrevious = () => {
    if (roleIndex > 0) {
      setRoleIndex(roleIndex - 1);
    }
  };

  const handleNext = () => {
    if (roleIndex < roles.length - 1) {
      setRoleIndex(roleIndex + 1);
    }
  };

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleLogin = async () => {
    setEmailError("");

    if (!email || !password) {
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

    try {
      const res = await axios.post(
        `${API_BASE_URL}/api/auth/login`,
        {
          email: email.toLowerCase(),
          password,
          role: role.toLowerCase(),
        },
        { headers: { "Content-Type": "application/json" } }
      );

      const { token, user } = res.data.data;

      await AsyncStorage.setItem("token", token);
      await AsyncStorage.setItem("user", JSON.stringify(user));

      // ✅ SUCCESS TOAST
      Toast.show({
        type: 'success',
        text1: 'Welcome Back! 👋',
        text2: `Logged in as ${user.name || 'User'}`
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
              params: { token }, // ✅ PASS TOKEN
            },
          ],
        });
        return;
      }

      if (!user.themeCompleted) {
        navigation.reset({
          index: 0,
          routes: [{ name: "ThemeSetup" }],
        });
        return;
      }

      if (!user.metadataCompleted) {
        navigation.reset({
          index: 0,
          routes: [{ name: "MetadataSetup" }],
        });
        return;
      }

      // ✅ SETUP ALREADY COMPLETED → HOME
      navigation.reset({
        index: 0,
        routes: [{ name: "PodcasterHome" }],
      });

    } catch (err: any) {
      const serverError = err.response?.data?.message || err.response?.data?.msg || "Invalid credentials";
      console.log("Login Error:", serverError);

      if (serverError.toLowerCase().includes("email") || serverError.toLowerCase().includes("user not found")) {
        setEmailError(serverError);
      } else {
        Toast.show({
          type: 'error',
          text1: 'Login Failed',
          text2: serverError
        });
      }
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
            {/* Logo */}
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
                accessibilityHint="Switch to previous user role"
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
                accessibilityHint="Switch to next user role"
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
                placeholder="Email Address"
                placeholderTextColor="#bbb"
                style={[styles.input, emailError ? styles.inputError : null]}
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (emailError) setEmailError("");
                }}
                autoCapitalize="none"
                accessibilityLabel="Email address"
                accessibilityHint="Enter your email to log in"
                keyboardType="email-address"
                textContentType="emailAddress"
                autoComplete="email"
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
                accessibilityHint="Enter your password to log in"
                textContentType="password"
                autoComplete="password"
              />
            </View>

            {/* Login Button */}
            <TouchableOpacity
              style={styles.loginButton}
              onPress={handleLogin}
              accessibilityLabel="Log in"
              accessibilityRole="button"
            >
              <Text style={styles.loginButtonText}>Log In</Text>
            </TouchableOpacity>

            {/* Forgot password */}
            <TouchableOpacity
              onPress={() => navigation.navigate("ForgotPassword")}
              accessibilityLabel="Forgot password"
              accessibilityRole="link"
            >
              <Text style={styles.forgotText}>Forgot Password?</Text>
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
              >
                <Image
                  source={require("../../../assets/images/google.png")}
                  style={styles.googleIcon}
                />
                <Text style={styles.socialText}>Google</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.appleButton}
                accessibilityLabel="Continue with Apple"
                accessibilityRole="button"
              >
                <Ionicons name="logo-apple" size={22} color="#000" />
                <Text style={styles.socialText}>Apple</Text>
              </TouchableOpacity>
            </View>
            {/* Footer */}
            <TouchableOpacity onPress={() => navigation.navigate("Signup")}>
              <Text style={styles.signupText}>
                Don’t have an account? Sign Up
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

  logoWaveWrapper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 30,
    marginHorizontal: -35,
  },
  logo: { width: 170, height: 170 },
  waveform: { width: 200, height: 140 },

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

  inputContainer: { width: "100%" },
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


  loginButton: {
    backgroundColor: "rgba(233,223,26,0.8)",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
  },
  loginButtonText: { color: "#111", fontSize: 16, fontWeight: "800" },

  forgotText: {
    alignSelf: "center",
    marginTop: 10,
    color: "#ccc",
    textDecorationLine: "underline",
  },

  orContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 20,
  },
  line: { flex: 1, height: 1, backgroundColor: "#555" },
  orText: { marginHorizontal: 10, color: "#bbb" },

  socialRow: { flexDirection: "row", justifyContent: "center" },
  googleButton: {
    flexDirection: "row",
    alignItems: "center",
    width: 130,
    height: 46,
    marginRight: 25,
    borderWidth: 1,
    borderColor: "gray",
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
  },
  googleIcon: { width: 20, height: 20, marginRight: 8 },
  appleButton: {
    flexDirection: "row",
    alignItems: "center",
    width: 130,
    height: 46,
    borderWidth: 1,
    borderColor: "gray",
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
  },
  socialText: { color: "#fff", marginLeft: 8, fontWeight: "600" },

  signupText: {
    marginTop: 25,
    alignSelf: "center",
    color: "#f5f4f0",
    textDecorationLine: "underline",
    fontWeight: "600",
  },
});
