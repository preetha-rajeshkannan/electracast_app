import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
    FlatList,
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RootStackParamList } from "../../App";

/* -------- TYPES -------- */

export type PodcasterItem = {
    id: number;
    username: string;
    profileImage: string;
};

type Props = NativeStackScreenProps<
    RootStackParamList,
    "AllPodcasters"
>;

/* -------- SCREEN -------- */

const AllPodcasters = ({ route, navigation }: Props) => {
    const { podcasters } = route.params;

    const renderItem = ({ item }: { item: PodcasterItem }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() =>
                navigation.navigate("PodcasterPublicProfile", { userId: item.id } as any)
            }
        >
            <View style={styles.avatarWrapper}>
                <Image source={{ uri: item.profileImage }} style={styles.image} />
                <LinearGradient
                    colors={["transparent", "rgba(230,241,74,0.1)"]}
                    style={styles.avatarOverlay}
                />
            </View>
            <Text style={styles.username} numberOfLines={1}>
                {item.username}
            </Text>
            <Text style={styles.podcasterTag}>Creator</Text>
        </TouchableOpacity>
    );

    return (
        <View style={styles.root}>
            <LinearGradient
                colors={["#0f0f0f", "#1a1a1a", "#2a2a00"]}
                style={StyleSheet.absoluteFill}
            />
            <SafeAreaView style={styles.container}>
                {/* HEADER */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()}>
                        <Ionicons name="arrow-back" size={24} color="#fff" />
                    </TouchableOpacity>

                    <Text style={styles.headerTitle}>All Podcasters</Text>

                    <View style={{ width: 24 }} />
                </View>

                {/* GRID */}
                <FlatList
                    data={podcasters}
                    keyExtractor={(item) => String(item.id)}
                    renderItem={renderItem}
                    numColumns={2}
                    columnWrapperStyle={styles.row}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                />
            </SafeAreaView>
        </View>
    );
};

export default AllPodcasters;

/* -------- STYLES -------- */

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: "#0f0f0f",
    },
    container: {
        flex: 1,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        paddingVertical: 15,
    },
    headerTitle: {
        color: "#fff",
        fontSize: 24,
        fontWeight: "900",
        letterSpacing: -0.5,
    },
    listContent: {
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    row: {
        justifyContent: "space-between",
    },
    card: {
        width: "47%",
        marginBottom: 30,
        alignItems: "center",
    },
    avatarWrapper: {
        position: "relative",
        borderRadius: 85,
        padding: 3,
        backgroundColor: "rgba(255,255,255,0.05)",
        elevation: 8,
        shadowColor: "#E6F14A",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
    },
    image: {
        width: 150,
        height: 150,
        borderRadius: 75,
        backgroundColor: "#111",
    },
    avatarOverlay: {
        ...StyleSheet.absoluteFillObject,
        borderRadius: 85,
        borderWidth: 1,
        borderColor: "rgba(230,241,74,0.1)",
    },
    username: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "800",
        marginTop: 15,
        textAlign: "center",
    },
    podcasterTag: {
        color: "#E6F14A",
        fontSize: 12,
        fontWeight: "900",
        textTransform: "uppercase",
        marginTop: 4,
        letterSpacing: 1,
        opacity: 0.8,
    },
});
