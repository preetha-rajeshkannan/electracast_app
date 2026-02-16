import { Ionicons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import Constants from "expo-constants";
import * as Google from "expo-auth-session/providers/google";
import { makeRedirectUri, useAuthRequest, ResponseType } from "expo-auth-session";
import * as AppleAuthentication from "expo-apple-authentication";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useState, useEffect } from "react";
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

WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen({ navigation }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");

  const isExpoGo = Constants.executionEnvironment === 'storeClient' || Constants.appOwnership === 'expo';

  // CHECK THIS: Ensure this matches the "Identifier" column in Apple Developer Portal > Certificates, Identifiers & Profiles > Identifiers > Services IDs
  const APPLE_SERVICE_ID = "com.electracast.service";

  // Force using the Expo Auth Proxy URL which must match Apple Developer Portal
  const redirectUri = isExpoGo
    ? makeRedirectUri({ useProxy: false })
    : makeRedirectUri({ native: "com.electracast.app://" });

  console.log("Apple Auth Debug:", {
    redirectUri,
    clientId: APPLE_SERVICE_ID
  });

  const [request, response, promptAsync] = Google.useAuthRequest({
    androidClientId: isExpoGo ? undefined : "160940346786-bch3q4mde32eto841uctbn0j70gur3c3.apps.googleusercontent.com",
    clientId: "160940346786-9367cugct8i5fcgqajnb2q9l0urdqddh.apps.googleusercontent.com",
    webClientId: "160940346786-9367cugct8i5fcgqajnb2q9l0urdqddh.apps.googleusercontent.com",
    redirectUri
  });

  // Apple Discovery for Android
  const appleDiscovery = {
    authorizationEndpoint: 'https://appleid.apple.com/auth/authorize',
    tokenEndpoint: 'https://appleid.apple.com/auth/token',
    revocationEndpoint: 'https://appleid.apple.com/auth/revoke',
  };

  const [appleRequest, appleResponse, applePromptAsync] = useAuthRequest(
    {
      clientId: APPLE_SERVICE_ID,
      scopes: [], // Keep empty to avoid form_post
      redirectUri: redirectUri,
      responseType: ResponseType.Code,
      usePKCE: true, // Re-enable PKCE as it is standard
      extraParams: {
        response_mode: 'query'
      }
    },
    appleDiscovery
  );

  useEffect(() => {
    if (response?.type === "success") {
      const { authentication } = response;
      handleGoogleLogin(authentication?.accessToken);
    }
  }, [response]);

  useEffect(() => {
    if (appleResponse?.type === "success") {
      const { params } = appleResponse;
      // Apple returns 'code' because we used ResponseType.Code
      // Usually, you exchange this code for a token on your backend.
      // But our backend expects 'identityToken'.
      // If we use ResponseType.IdToken, we need 'form_post' which is tricky.
      // For now, let's send 'code' and handle it on backend, OR try to get identityToken.

      // Actually, standard OIDC flow returns code. Backend usually handles code exchange.
      // But our current implementation expects `identityToken`.
      // Let's see what we get.
      console.log("Apple Web Response:", appleResponse);

      // If we can support code exchange on backend, that's best.
      // But for quick fix, let's try to pass what we have.
      // If we need identityToken on frontend, we need to change flow.
      // Android Flow: We removed scopes, so we get IdToken in query params (or fragment)
      // responseType: IdToken -> params.id_token
      if (params.id_token) {
        handleAppleWebLogin(params.id_token);
      } else if (params.code) {
        // Fallback if code is returned
        handleAppleWebLogin(params.code);
      } else {
        console.log("No token/code in Apple response:", appleResponse);
      }
    }
  }, [appleResponse]);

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
        text2: `Logged in as ${user.name || 'User'}`
      });

      handleNavigationAfterLogin(user, token);

    } catch (err: any) {
      console.log("Google Login Error:", err);
      Toast.show({
        type: 'error',
        text1: 'Google Login Failed',
        text2: 'Could not sign in with Google'
      });
    }
  };

  const handleNavigationAfterLogin = (user: any, token: string) => {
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
  };

  const handleAppleWebLogin = async (credential: string) => {
    try {
      // We need to exchange code for token or send code to backend.
      // Our current backend `appleLogin` expects `identityToken`.
      // We should update backend to accept `authorizationCode` as well?
      // Or we can try to exchange it here (not recommended) or just send it.

      // Let's assume we update backend to handle 'authorizationCode' 
      // OR we send it as identityToken and backend figures it out (bad idea).

      // For now, let's send it to a new backend endpoint or modify the existing one.
      // Let's modify the frontend to send `authorizationCode` if `identityToken` is missing.

      const res = await axios.post(
        `${API_BASE_URL}/api/auth/apple`,
        {
          identityToken: credential, // It's a token/code
          authorizationCode: credential, // pass as both to be safe, backend checks
          role: role.toLowerCase(),
          useWebFlow: true,
          email: email // Pass email if user entered it manually (future step)
        },
        { headers: { "Content-Type": "application/json" } }
      );

      const { token, user } = res.data.data;
      await AsyncStorage.setItem("token", token);
      await AsyncStorage.setItem("user", JSON.stringify(user));

      Toast.show({
        type: 'success',
        text1: 'Welcome!',
        text2: `Logged in as ${user.name || 'User'}`
      });

      handleNavigationAfterLogin(user, token);

    } catch (err: any) {
      console.error("Apple Web Login Error:", err);
      Toast.show({
        type: 'error',
        text1: 'Login Failed',
        text2: 'Apple Web Login Failed'
      });
    }
  };

  const handleAppleLogin = async () => {
    try {
      if (Platform.OS !== 'ios') {
        // Android / Web Flow
        const result = await applePromptAsync();
        return;
      }

      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      console.log("Apple Auth Credential:", credential);

      const { identityToken, fullName, email } = credential;

      if (!identityToken) {
        throw new Error("No identity token received from Apple");
      }

      // Prepare name if available
      let name = "";
      if (fullName) {
        if (fullName.givenName && fullName.familyName) {
          name = `${fullName.givenName} ${fullName.familyName}`;
        } else if (fullName.givenName) {
          name = fullName.givenName;
        }
      }

      // Call backend
      const res = await axios.post(
        `${API_BASE_URL}/api/auth/apple`,
        {
          identityToken,
          email, // Apple only sends this on first login
          name,  // Apple only sends this on first login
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
        text2: `Logged in as ${user.name || 'User'}`
      });

      handleNavigationAfterLogin(user, token);

    } catch (e: any) {
      if (e.code === 'ERR_REQUEST_CANCELED') {
        // User canceled the sign-in flow
        console.log("Apple Sign-In canceled by user");
      } else {
        console.error("Apple Sign-In Error:", e);
        Toast.show({
          type: 'error',
          text1: 'Apple Login Failed',
          text2: 'Could not sign in with Apple'
        });
      }
    }
  };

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

      handleNavigationAfterLogin(user, token);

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
                disabled={!request}
                onPress={() => {
                  promptAsync();
                }}
              >
                <Image
                  source={require("../../../assets/images/google.png")}
                  style={styles.googleIcon}
                />
                <Text style={styles.socialText}>Google</Text>
              </TouchableOpacity>

              {Platform.OS === 'ios' ? (
                <AppleAuthentication.AppleAuthenticationButton
                  buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
                  buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
                  cornerRadius={5}
                  style={{ width: 130, height: 46 }}
                  onPress={handleAppleLogin}
                />
              ) : (
                <TouchableOpacity
                  style={styles.appleButton}
                  accessibilityLabel="Continue with Apple"
                  accessibilityRole="button"
                  onPress={handleAppleLogin}
                >
                  <Ionicons name="logo-apple" size={22} color="#000" />
                  <Text style={styles.socialText}>Apple</Text>
                </TouchableOpacity>
              )}
            </View>
            {/* Footer */}
            <View style={{ padding: 20, backgroundColor: '#000', marginTop: 20 }}>
              <Text style={{ color: 'yellow', fontSize: 10 }}>DEBUG INFO:</Text>
              <Text style={{ color: '#fff', fontSize: 10 }}>URI: {redirectUri}</Text>
              <Text style={{ color: '#fff', fontSize: 10 }}>Owner: {Constants.expoConfig?.owner}</Text>
              <Text style={{ color: '#fff', fontSize: 10 }}>Slug: {Constants.expoConfig?.slug}</Text>
              <Text style={{ color: '#fff', fontSize: 10 }}>AppOwnership: {Constants.appOwnership}</Text>
              <Text style={{ color: 'cyan', fontSize: 10 }}>Sent URI: {request?.redirectUri}</Text>
            </View>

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
