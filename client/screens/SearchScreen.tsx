import React, { useState, useCallback, useRef, useEffect } from "react";
import { View, FlatList, StyleSheet, TextInput, ActivityIndicator } from "react-native";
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
import { getApiUrl } from "@/lib/query-client";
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
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [users, setUsers] = useState<User[]>([]);
  const [concerts, setConcerts] = useState<ConcertEvent[]>([]);
  const [isSearchingUsers, setIsSearchingUsers] = useState(false);
  const [isSearchingConcerts, setIsSearchingConcerts] = useState(false);

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSearch = useCallback((text: string) => {
    setSearchQuery(text);
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }
    debounceTimer.current = setTimeout(() => {
      setDebouncedQuery(text.trim());
    }, 400);
  }, []);

  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!debouncedQuery) {
      setUsers([]);
      setConcerts([]);
      return;
    }

    if (searchTab === 1) {
      fetchUsers(debouncedQuery);
    } else {
      fetchConcerts(debouncedQuery);
    }
  }, [debouncedQuery, searchTab]);

  const fetchUsers = async (query: string) => {
    setIsSearchingUsers(true);
    try {
      const baseUrl = getApiUrl();
      const url = new URL("/api/users/search", baseUrl);
      url.searchParams.set("q", query);
      const res = await fetch(url.toString(), { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      } else {
        setUsers([]);
      }
    } catch {
      setUsers([]);
    } finally {
      setIsSearchingUsers(false);
    }
  };

  const fetchConcerts = async (query: string) => {
    setIsSearchingConcerts(true);
    try {
      const baseUrl = getApiUrl();
      const url = new URL("/api/setlist/search", baseUrl);
      url.searchParams.set("artistName", query);
      const res = await fetch(url.toString(), { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        const mapped: ConcertEvent[] = (data.setlists || []).map((s: any) => ({
          id: s.id,
          artistName: s.artistName,
          venueName: s.venueName,
          date: s.date,
          city: s.city,
          setlistId: s.setlistId || s.id,
          tourName: s.tourName,
        }));
        setConcerts(mapped);
      } else {
        setConcerts([]);
      }
    } catch {
      setConcerts([]);
    } finally {
      setIsSearchingConcerts(false);
    }
  };

  const isSearching = searchTab === 0 ? isSearchingConcerts : isSearchingUsers;
  const hasQuery = debouncedQuery.length > 0;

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

  const renderConcertsEmpty = () => {
    if (!hasQuery) {
      return (
        <EmptyState
          image={require("../../assets/images/empty-search.png")}
          title="Search for concerts"
          message="Enter an artist name to find past concerts and setlists"
        />
      );
    }
    return (
      <EmptyState
        image={require("../../assets/images/empty-concerts.png")}
        title="No concerts found"
        message="Try searching for a different artist or venue"
      />
    );
  };

  const renderUsersEmpty = () => {
    if (!hasQuery) {
      return (
        <EmptyState
          image={require("../../assets/images/empty-users.png")}
          title="Search for users"
          message="Find other concert-goers to follow"
        />
      );
    }
    return (
      <EmptyState
        image={require("../../assets/images/empty-users.png")}
        title="No users found"
        message="Try searching for a different username"
      />
    );
  };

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
              searchTab === 0 ? "Search concerts by artist..." : "Search users..."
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
              onPress={() => {
                setSearchQuery("");
                setDebouncedQuery("");
                setUsers([]);
                setConcerts([]);
              }}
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
          data={concerts}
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
          data={users}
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
