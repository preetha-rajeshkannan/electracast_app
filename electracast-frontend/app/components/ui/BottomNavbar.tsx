import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { useUnread } from "../../src/contexts/UnreadContext";

type TabKey = "Home" | "Search" | "Chat" | "Library";

interface BottomNavbarProps {
  activeTab: TabKey;
  onTabPress: (tab: TabKey) => void;
  containerStyle?: ViewStyle;
}

const BottomNavbar: React.FC<BottomNavbarProps> = ({
  activeTab,
  onTabPress,
  containerStyle,
}) => {
  const { totalUnread } = useUnread();
  // console.log('[BottomNavbar] totalUnread:', totalUnread, 'showBadge:', totalUnread > 0);

  return (
    <View style={styles.wrapper}>
      {/* GLOW BORDER */}
      <View style={styles.glowBorder} />

      <LinearGradient
        colors={["#3D3A00", "#1F1D00"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.container}
      >
        <Tab
          label="Home"
          icon="home-outline"
          active={activeTab === "Home"}
          onPress={() => onTabPress("Home")}
        />

        <Tab
          label="Search"
          icon="search-outline"
          active={activeTab === "Search"}
          onPress={() => onTabPress("Search")}
        />

        <Tab
          label="Chat"
          icon="chatbubble-outline"
          active={activeTab === "Chat"}
          onPress={() => onTabPress("Chat")}
          showBadge={totalUnread > 0}
        />

        <Tab
          label="Library"
          icon="library-outline"
          active={activeTab === "Library"}
          onPress={() => onTabPress("Library")}
        />
      </LinearGradient>

    </View>
  );
};

export default BottomNavbar;

/* ---------------- TAB ITEM ---------------- */

const Tab = ({
  label,
  icon,
  active,
  onPress,
  showBadge = false,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  active: boolean;
  onPress: () => void;
  showBadge?: boolean;
}) => (
  <TouchableOpacity style={styles.tab} onPress={onPress} activeOpacity={0.85}>
    <View>
      <Ionicons
        name={icon}
        size={22}
        color={active ? "#E6F14A" : "#FFFFFF"}
      />
      {showBadge && <View style={styles.redDot} />}
    </View>
    <Text style={[styles.label, active && styles.activeLabel]}>
      {label}
    </Text>
  </TouchableOpacity>
);

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    bottom: 35,
    left: 0,
    right: 0,
    alignItems: "center",

    // 👇 gives room for top + bottom glow
    height: 90,
    justifyContent: "center",

    // 👇 prevent clipping
    overflow: "visible",
  },


  glowBorder: {
    position: "absolute",
    width: "92%",
    height: 66,
    borderRadius: 40,
    borderWidth: 1.5,
    borderColor: "#E6F14A",

    // soft neon glow

    shadowOpacity: 0.6,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,
  },


  container: {
    width: "90%",
    height: 64,
    borderRadius: 38,

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 28,
  },


  tab: {
    alignItems: "center",
    justifyContent: "center",
  },

  label: {
    fontSize: 11,
    marginTop: 4,
    color: "#FFFFFF",
    opacity: 0.85,
  },

  activeLabel: {
    color: "#E6F14A",
    fontWeight: "600",
  },

  centerTab: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: -4,
  },

  centerLabel: {
    fontSize: 11,
    marginTop: 4,
    color: "#FFFFFF",
    opacity: 0.9,
  },

  redDot: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#FF3B30",
    borderWidth: 2,
    borderColor: "#1F1D00",
  },
});
