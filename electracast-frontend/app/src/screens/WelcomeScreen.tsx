import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../App";

type Props = NativeStackScreenProps<RootStackParamList, "Welcome">;

export default function WelcomeScreen({ navigation }: Props) {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const loadUser = async () => {
      const storedUser = await AsyncStorage.getItem("user");
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    };
    loadUser();
  }, []);

  if (!user) {
    return (
      <LinearGradient
        colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]}
        style={styles.container}
      >
        <Text style={{ color: "#fff" }}>Loading...</Text>
      </LinearGradient>
    );
  }

  const handleContinue = () => {
    if (user.role === "listener") {
      navigation.replace("Discover");
      return;
    }

    if (!user.profileCompleted) {
      navigation.replace("ProfileSetup");
    } else if (!user.themeCompleted) {
      navigation.replace("ThemeSetup");
    } else if (!user.metadataCompleted) {
      navigation.replace("MetadataSetup");
    } else {
      navigation.replace("PodcasterHome");
    }
  };

  return (
    <LinearGradient
      colors={["#000000", "#0a0a0a", "#1a1200"]}
      style={styles.container}
    >
      <View style={styles.glassCard}>
        <View style={styles.iconContainer}>
          <LinearGradient
            colors={["#FACC15", "#E9DF1A"]}
            style={styles.iconInner}
          >
            <Text style={styles.check}>✓</Text>
          </LinearGradient>
        </View>

        <Text style={styles.title}>Welcome to ElectraCast!</Text>
        <Text style={styles.subtitle}>
          Your account is verified. Let's get your podcast journey started.
        </Text>

        <TouchableOpacity
          style={styles.button}
          onPress={handleContinue}
          activeOpacity={0.8}
          accessibilityLabel="Get Started"
          accessibilityHint="Continue to set up your profile"
          accessibilityRole="button"
        >
          <LinearGradient
            colors={["#FACC15", "#E9DF1A"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.buttonGradient}
          >
            <Text style={styles.buttonText}>Get Started</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  glassCard: {
    width: "100%",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 32,
    padding: 32,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.5,
    shadowRadius: 40,
    elevation: 10,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(250, 204, 21, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
    padding: 8,
  },
  iconInner: {
    width: "100%",
    height: "100%",
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  check: {
    color: "#000",
    fontSize: 32,
    fontWeight: "900",
  },
  title: {
    color: "#fff",
    fontSize: 26,
    fontWeight: "900",
    marginBottom: 12,
    textAlign: "center",
  },
  subtitle: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 16,
    marginBottom: 40,
    textAlign: "center",
    lineHeight: 24,
    fontWeight: "500",
  },
  button: {
    width: "100%",
    height: 56,
    borderRadius: 16,
    overflow: "hidden",
  },
  buttonGradient: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    fontWeight: "800",
    color: "#000",
    fontSize: 18,
    letterSpacing: 0.5,
  },
});
