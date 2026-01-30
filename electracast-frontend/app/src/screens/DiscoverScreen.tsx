import { NativeStackScreenProps } from "@react-navigation/native-stack";
import React from "react";
import {
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { RootStackParamList } from "../../App";

type Props = NativeStackScreenProps<RootStackParamList, "Discover">;

export default function DiscoverScreen({ navigation }: Props) {
  return (
    <ImageBackground
      source={require("../../../assets/images/discover.jpg")}
      style={styles.background}
      resizeMode="cover"
    >
      {/* Dark overlay */}
      <View style={styles.overlay}>
        {/* CENTERED CONTENT */}
        <View style={styles.content}>
          <Text style={styles.title}>Discover Amazing Podcasts</Text>

          <Text style={styles.description}>
            Discover top-quality podcasts across every category. Browse
            effortlessly, enjoy personalized recommendations, and dive
            into episodes that inspire and entertain.
          </Text>

          {/* next aligned right, BELOW text */}
          <TouchableOpacity
            onPress={() => navigation.replace("ListenerHome", {})}
            style={styles.nextContainer}
            activeOpacity={0.7}
            accessibilityLabel="Continue to home"
            accessibilityRole="button"
          >
            <Text style={styles.nextText}>Next ››</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ImageBackground>
  );
}



const styles = StyleSheet.create({
  background: {
    flex: 1,
  },

  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",

    // 🔥 TRUE CENTERING
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },

  content: {
    width: "100%",
    maxWidth: 320, // keeps text readable on big screens
  },

  title: {
    fontSize: 22,
    fontWeight: "800",
    color: "#fff",
    marginBottom: 12,
  },

  description: {
    fontSize: 14,
    lineHeight: 20,
    color: "#e0e0e0",
    marginBottom: 10,
  },

  // 🔥 right-aligned next
  nextContainer: {
    alignSelf: "flex-end",
  },

  nextText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#ffffffcc",
    letterSpacing: 0.3,
  },
});

