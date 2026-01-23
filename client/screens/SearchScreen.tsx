import React, { useState, useCallback, useMemo } from "react";
import { View, FlatList, StyleSheet, TextInput } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { SegmentedControl } from "@/components/SegmentedControl";
import { ConcertEventCard } from "@/components/ConcertEventCard";
import { UserSearchCard } from "@/components/UserSearchCard";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { MOCK_CONCERTS, SAMPLE_REVIEWS } from "@/lib/storage";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { ConcertEvent, User } from "@/types";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

export default function SearchScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();

  const [searchTab, setSearchTab] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const mockUsers: User[] = useMemo(() => {
    return SAMPLE_REVIEWS.map((r) => r.user).filter(
      (u): u is User => u !== undefined
    );
  }, []);

  const handleSearch = useCallback((text: string) => {
    setSearchQuery(text);
    if (text.length > 0) {
      setIsSearching(true);
      setTimeout(() => setIsSearching(false), 300);
    }
  }, []);

  const filteredConcerts = useMemo(() => {
    if (!searchQuery) return MOCK_CONCERTS;
    const query = searchQuery.toLowerCase();
    return MOCK_CONCERTS.filter(
      (c) =>
        c.artistName.toLowerCase().includes(query) ||
        c.venueName.toLowerCase().includes(query) ||
        c.city?.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  const filteredUsers = useMemo(() => {
    if (!searchQuery) return mockUsers;
    const query = searchQuery.toLowerCase();
    return mockUsers.filter(
      (u) =>
        u.username.toLowerCase().includes(query) ||
        u.displayName.toLowerCase().includes(query)
    );
  }, [searchQuery, mockUsers]);

  const handleConcertPress = (concert: ConcertEvent) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("CreateReview", { concert });
  };

  const handleUserPress = (user: User) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("UserProfile", { user });
  };

  const renderConcertItem = ({
    item,
    index,
  }: {
    item: ConcertEvent;
    index: number;
  }) => (
    <Animated.View entering={FadeInDown.delay(index * 30).springify()}>
      <ConcertEventCard concert={item} onPress={() => handleConcertPress(item)} />
    </Animated.View>
  );

  const renderUserItem = ({ item, index }: { item: User; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 30).springify()}>
      <UserSearchCard user={item} onPress={() => handleUserPress(item)} />
    </Animated.View>
  );

  const renderConcertsEmpty = () => (
    <EmptyState
      image={require("../../assets/images/empty-concerts.png")}
      title="No concerts found"
      message="Try searching for a different artist or venue"
    />
  );

  const renderUsersEmpty = () => (
    <EmptyState
      image={require("../../assets/images/empty-users.png")}
      title="No users found"
      message="Try searching for a different username"
    />
  );

  return (
    <View style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}>
      <View style={[styles.searchContainer, { top: headerHeight + Spacing.sm }]}>
        <View style={styles.searchBar}>
          <Feather
            name="search"
            size={20}
            color={Colors.dark.textSecondary}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder={
              searchTab === 0 ? "Search concerts..." : "Search users..."
            }
            placeholderTextColor={Colors.dark.textSecondary}
            value={searchQuery}
            onChangeText={handleSearch}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            testID="input-search"
          />
          {searchQuery.length > 0 ? (
            <Feather
              name="x"
              size={20}
              color={Colors.dark.textSecondary}
              onPress={() => setSearchQuery("")}
              style={styles.clearIcon}
            />
          ) : null}
        </View>

        <View style={styles.segmentWrapper}>
          <SegmentedControl
            segments={["Concerts", "Users"]}
            selectedIndex={searchTab}
            onChange={setSearchTab}
          />
        </View>
      </View>

      {isSearching ? (
        <View
          style={[
            styles.skeletonContainer,
            {
              paddingTop: headerHeight + 130,
              paddingBottom: tabBarHeight + Spacing.xl,
            },
          ]}
        >
          <SkeletonLoader
            type={searchTab === 0 ? "concert" : "user"}
            count={5}
          />
        </View>
      ) : searchTab === 0 ? (
        <FlatList
          data={filteredConcerts}
          renderItem={renderConcertItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingTop: headerHeight + 130,
            paddingBottom: tabBarHeight + Spacing.xl,
            paddingHorizontal: Spacing.lg,
            flexGrow: 1,
          }}
          scrollIndicatorInsets={{ bottom: insets.bottom }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={renderConcertsEmpty}
          testID="concerts-list"
        />
      ) : (
        <FlatList
          data={filteredUsers}
          renderItem={renderUserItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingTop: headerHeight + 130,
            paddingBottom: tabBarHeight + Spacing.xl,
            paddingHorizontal: Spacing.lg,
            flexGrow: 1,
          }}
          scrollIndicatorInsets={{ bottom: insets.bottom }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={renderUsersEmpty}
          testID="users-list"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    position: "absolute",
    left: Spacing.lg,
    right: Spacing.lg,
    zIndex: 10,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
  },
  searchIcon: {
    marginRight: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: Colors.dark.text,
    height: "100%",
  },
  clearIcon: {
    padding: Spacing.xs,
  },
  segmentWrapper: {
    marginTop: Spacing.xs,
  },
  skeletonContainer: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
});
