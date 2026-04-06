import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  Pressable,
} from "react-native";
import { LogoLoader } from "@/components/LogoLoader";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { EmptyState } from "@/components/EmptyState";
import { getApiUrl } from "@/lib/query-client";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { User } from "@/types";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type FollowListRouteProp = RouteProp<RootStackParamList, "FollowList">;

interface UserFromAPI {
  id: string;
  username: string;
  displayName?: string;
  avatarUrl?: string;
  bio?: string;
  location?: string;
  createdAt: string;
}

export default function FollowListScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<FollowListRouteProp>();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  
  const { userId, type } = route.params;
  
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadUsers = useCallback(async () => {
    try {
      setIsLoading(true);
      const endpoint = type === "followers" ? "followers" : "following";
      const response = await fetch(`${getApiUrl()}/api/users/${userId}/${endpoint}`);
      
      if (response.ok) {
        const data = await response.json();
        const mappedUsers: User[] = data.users.map((u: UserFromAPI) => ({
          id: u.id,
          username: u.username,
          displayName: u.displayName || u.username,
          avatarUrl: u.avatarUrl,
          bio: u.bio || "",
          location: u.location || "",
          createdAt: u.createdAt,
        }));
        setUsers(mappedUsers);
      }
    } catch (error) {
      console.error("Failed to load users:", error);
    } finally {
      setIsLoading(false);
    }
  }, [userId, type]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleUserPress = (selectedUser: User) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("UserProfile", { user: selectedUser });
  };

  const renderItem = ({ item, index }: { item: User; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 30).springify()}>
      <Pressable
        style={styles.userCard}
        onPress={() => handleUserPress(item)}
        testID={`user-item-${index}`}
      >
        <View style={styles.userAvatarPlaceholder}>
          <Feather name="user" size={24} color={Colors.dark.textSecondary} />
        </View>
        <View style={styles.userInfo}>
          <ThemedText style={styles.userName}>{item.displayName}</ThemedText>
          <ThemedText style={styles.userUsername}>@{item.username}</ThemedText>
        </View>
        <Feather name="chevron-right" size={20} color={Colors.dark.textSecondary} />
      </Pressable>
    </Animated.View>
  );

  const renderEmptyState = () => (
    <EmptyState
      image={require("../../assets/images/empty-profile.png")}
      title={type === "followers" ? "No followers yet" : "Not following anyone"}
      message={
        type === "followers"
          ? "When people follow this user, they'll appear here."
          : "When this user follows people, they'll appear here."
      }
    />
  );

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}>
        <LogoLoader fullScreen />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}>
      <FlatList
        data={users}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.md,
          paddingHorizontal: Spacing.lg,
          paddingBottom: insets.bottom + Spacing.xl,
          flexGrow: 1,
        }}
        ListEmptyComponent={renderEmptyState}
        testID="follow-list"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  userAvatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.dark.backgroundTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  userInfo: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  userName: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.dark.text,
  },
  userUsername: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
    marginTop: 2,
  },
});
