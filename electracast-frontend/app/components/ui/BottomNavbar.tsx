import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { useUnread } from "../../src/contexts/UnreadContext";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrapper, { paddingBottom: insets.bottom || 10 }]}>
      <View style={styles.container}>
        <Tab
          label="Home"
          icon={activeTab === "Home" ? "home" : "home-outline"}
          active={activeTab === "Home"}
          onPress={() => onTabPress("Home")}
        />

        <Tab
          label="Search"
          icon={activeTab === "Search" ? "search" : "search-outline"}
          active={activeTab === "Search"}
          onPress={() => onTabPress("Search")}
        />

        <Tab
          label="Chat"
          icon={activeTab === "Chat" ? "chatbubble" : "chatbubble-outline"}
          active={activeTab === "Chat"}
          onPress={() => onTabPress("Chat")}
          showBadge={totalUnread > 0}
        />

        <Tab
          label="Library"
          icon={activeTab === "Library" ? "library" : "library-outline"}
          active={activeTab === "Library"}
          onPress={() => onTabPress("Library")}
        />
      </View>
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
  <TouchableOpacity style={styles.tab} onPress={onPress} activeOpacity={0.7}>
    <View style={styles.iconContainer}>
      <Ionicons
        name={icon}
        size={26}
        color={active ? "#dded61ff" : "#888888"}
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
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#000000",
    zIndex: 1000,
    elevation: 0,
  },

  container: {
    width: "100%",
    height: 65,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
  },

  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
  },

  iconContainer: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },

  label: {
    fontSize: 11,
    marginTop: 6,
    color: "#888888",
    fontWeight: "500",
  },

  activeLabel: {
    color: "#FFFFFF",
  },

  redDot: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#FF3B30",
  },
});
