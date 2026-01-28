import React, { useState, useCallback, useEffect, useRef } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  Pressable,
  TextInput,
  RefreshControl,
  Image,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { getApiUrl } from "@/lib/query-client";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  
  return debouncedValue;
}

interface TicketmasterVenue {
  id: string;
  name: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
  imageUrl?: string;
  ticketmasterUrl?: string;
}

export default function VenuesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();

  const [venues, setVenues] = useState<TicketmasterVenue[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  
  const debouncedQuery = useDebounce(searchQuery, 400);

  const searchVenues = useCallback(async (query: string) => {
    if (!query.trim()) {
      setVenues([]);
      setHasSearched(false);
      return;
    }

    setIsLoading(true);
    setHasSearched(true);
    
    try {
      const url = new URL("/api/ticketmaster/venues", getApiUrl());
      url.searchParams.set("keyword", query);
      url.searchParams.set("size", "50");
      
      const response = await fetch(url.toString());
      const data = await response.json();
      
      if (data.venues) {
        setVenues(data.venues);
      } else {
        setVenues([]);
      }
    } catch (error) {
      console.error("Failed to search venues:", error);
      setVenues([]);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);
  
  useEffect(() => {
    if (debouncedQuery.trim()) {
      searchVenues(debouncedQuery);
    } else {
      setVenues([]);
      setHasSearched(false);
    }
  }, [debouncedQuery, searchVenues]);

  const handleRefresh = () => {
    if (searchQuery.trim()) {
      setIsRefreshing(true);
      searchVenues(searchQuery);
    }
  };

  const handleVenuePress = (venue: TicketmasterVenue) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("VenueDetail", { venueId: venue.id, venueName: venue.name });
  };

  const formatLocation = (venue: TicketmasterVenue) => {
    const parts = [];
    if (venue.city) parts.push(venue.city);
    if (venue.state) parts.push(venue.state);
    if (venue.country && venue.country !== "United States Of America") {
      parts.push(venue.country);
    }
    return parts.join(", ");
  };

  const renderItem = ({ item, index }: { item: TicketmasterVenue; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 40).springify()}>
      <Pressable
        style={styles.venueCard}
        onPress={() => handleVenuePress(item)}
        testID={`venue-card-${index}`}
      >
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.venueImage} />
        ) : (
          <View style={[styles.venueImage, styles.placeholderImage]}>
            <Feather name="map-pin" size={28} color={Colors.dark.primary} />
          </View>
        )}
        <View style={styles.venueDetails}>
          <ThemedText style={styles.venueName} numberOfLines={2}>{item.name}</ThemedText>
          <ThemedText style={styles.venueLocation} numberOfLines={1}>
            {formatLocation(item)}
          </ThemedText>
          {item.address ? (
            <ThemedText style={styles.venueAddress} numberOfLines={1}>
              {item.address}
            </ThemedText>
          ) : null}
        </View>
        <Feather name="chevron-right" size={20} color={Colors.dark.textSecondary} />
      </Pressable>
    </Animated.View>
  );

  const renderEmptyState = () => {
    if (isLoading) return null;
    
    if (!hasSearched) {
      return (
        <EmptyState
          image={require("../../assets/images/empty-venues.png")}
          title="Search venues"
          message="Enter a city or venue name to discover music venues"
        />
      );
    }
    
    return (
      <EmptyState
        image={require("../../assets/images/empty-venues.png")}
        title="No venues found"
        message="Try a different search term"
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
            placeholder="Search by city or venue name..."
            placeholderTextColor={Colors.dark.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            autoCapitalize="words"
            autoCorrect={false}
            testID="input-venue-search"
          />
          {searchQuery.length > 0 ? (
            <Pressable 
              onPress={() => setSearchQuery("")} 
              style={styles.searchButton} 
              testID="button-venue-clear"
            >
              <Feather name="x" size={20} color={Colors.dark.textSecondary} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {isLoading && !isRefreshing ? (
        <View
          style={[
            styles.skeletonContainer,
            {
              paddingTop: headerHeight + Spacing["4xl"] + 48,
              paddingBottom: tabBarHeight + Spacing.xl,
            },
          ]}
        >
          <SkeletonLoader type="concert" count={6} />
        </View>
      ) : (
        <FlatList
          data={venues}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingTop: headerHeight + Spacing["4xl"] + 48,
            paddingBottom: tabBarHeight + Spacing.xl,
            paddingHorizontal: Spacing.lg,
            flexGrow: 1,
          }}
          scrollIndicatorInsets={{ bottom: insets.bottom }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={Colors.dark.primary}
              progressViewOffset={headerHeight + 80}
            />
          }
          ListEmptyComponent={renderEmptyState}
          testID="venues-list"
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
  searchButton: {
    padding: Spacing.xs,
  },
  skeletonContainer: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  venueCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    overflow: "hidden",
  },
  venueImage: {
    width: 80,
    height: 80,
    backgroundColor: Colors.dark.backgroundTertiary,
  },
  placeholderImage: {
    justifyContent: "center",
    alignItems: "center",
  },
  venueDetails: {
    flex: 1,
    padding: Spacing.md,
    gap: 2,
  },
  venueName: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.dark.text,
  },
  venueLocation: {
    fontSize: 14,
    color: Colors.dark.primary,
    fontWeight: "500",
  },
  venueAddress: {
    fontSize: 13,
    color: Colors.dark.textSecondary,
  },
});
