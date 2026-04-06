import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  TextInput,
  RefreshControl,
  Text,
  Pressable,
  Image,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SegmentedControl } from "@/components/SegmentedControl";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { FilterModal, type FilterValues } from "@/components/FilterModal";
import { ThemedText } from "@/components/ThemedText";
import { useAuth } from "@/context/AuthContext";
import { getApiUrl } from "@/lib/query-client";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { UpcomingEvent } from "@/types";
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
  imageUrl?: string;
}

export default function DiscoverScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearchQuery = useDebounce(searchQuery, 400);

  const [upcomingEvents, setUpcomingEvents] = useState<UpcomingEvent[]>([]);
  const [upcomingLoading, setUpcomingLoading] = useState(false);
  const [upcomingRefreshing, setUpcomingRefreshing] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filters, setFilters] = useState<FilterValues>({});

  const [venues, setVenues] = useState<TicketmasterVenue[]>([]);
  const [venueLoading, setVenueLoading] = useState(false);
  const [venueRefreshing, setVenueRefreshing] = useState(false);
  const [venueHasSearched, setVenueHasSearched] = useState(false);

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  const fetchUpcomingEvents = useCallback(async (keyword?: string, filterValues?: FilterValues, refreshing = false) => {
    if (refreshing) {
      setUpcomingRefreshing(true);
    } else {
      setUpcomingLoading(true);
    }
    try {
      const url = new URL("/api/ticketmaster/events", getApiUrl());
      if (keyword?.trim()) url.searchParams.set("keyword", keyword);
      const cityValue = filterValues?.city || (!keyword?.trim() && user?.location ? user.location : undefined);
      if (cityValue) url.searchParams.set("city", cityValue);
      if (filterValues?.startDate) url.searchParams.set("startDate", filterValues.startDate);
      if (filterValues?.endDate) url.searchParams.set("endDate", filterValues.endDate);

      const response = await fetch(url.toString());
      const data = await response.json();
      setUpcomingEvents(data.events || []);
    } catch (error) {
      console.error("Failed to fetch upcoming events:", error);
      setUpcomingEvents([]);
    } finally {
      setUpcomingLoading(false);
      setUpcomingRefreshing(false);
    }
  }, [user?.location]);

  const searchVenues = useCallback(async (query: string, refreshing = false) => {
    if (!query.trim()) {
      setVenues([]);
      setVenueHasSearched(false);
      return;
    }
    setVenueHasSearched(true);
    if (refreshing) {
      setVenueRefreshing(true);
    } else {
      setVenueLoading(true);
    }
    try {
      const url = new URL("/api/ticketmaster/venues", getApiUrl());
      url.searchParams.set("keyword", query);
      url.searchParams.set("size", "50");
      const response = await fetch(url.toString());
      const data = await response.json();
      setVenues(data.venues || []);
    } catch (error) {
      console.error("Failed to search venues:", error);
      setVenues([]);
    } finally {
      setVenueLoading(false);
      setVenueRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 0) {
      fetchUpcomingEvents(debouncedSearchQuery || undefined, filters);
    } else {
      if (debouncedSearchQuery.trim()) {
        searchVenues(debouncedSearchQuery);
      } else {
        setVenues([]);
        setVenueHasSearched(false);
      }
    }
  }, [activeTab, filters, debouncedSearchQuery, fetchUpcomingEvents, searchVenues]);

  const handleSegmentChange = (index: number) => {
    setActiveTab(index);
    setSearchQuery("");
    setVenues([]);
    setVenueHasSearched(false);
    if (index === 0) {
      fetchUpcomingEvents(undefined, filters);
    }
  };

  const handleApplyFilters = (newFilters: FilterValues) => {
    setFilters(newFilters);
    fetchUpcomingEvents(searchQuery, newFilters);
  };

  const handleUpcomingEventPress = (item: UpcomingEvent) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("EventDetail", { event: item });
  };

  const handleVenuePress = (venue: TicketmasterVenue) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("VenueDetail", { venueId: venue.id, venueName: venue.name });
  };

  const formatEventDate = (dateString: string, timeString?: string) => {
    const date = new Date(dateString);
    const options: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric" };
    let formatted = date.toLocaleDateString("en-US", options);
    if (timeString) {
      const [hours, minutes] = timeString.split(":");
      const hour = parseInt(hours, 10);
      const ampm = hour >= 12 ? "PM" : "AM";
      const hour12 = hour % 12 || 12;
      formatted += ` at ${hour12}:${minutes} ${ampm}`;
    }
    return formatted;
  };

  const formatVenueLocation = (venue: TicketmasterVenue) => {
    const parts: string[] = [];
    if (venue.city) parts.push(venue.city);
    if (venue.state) parts.push(venue.state);
    if (venue.country && venue.country !== "United States Of America") parts.push(venue.country);
    return parts.join(", ");
  };

  const renderUpcomingItem = ({ item, index }: { item: UpcomingEvent; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 30).springify()}>
      <Pressable
        style={styles.upcomingCard}
        onPress={() => handleUpcomingEventPress(item)}
        testID={`upcoming-event-${index}`}
      >
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.eventImage} />
        ) : (
          <View style={[styles.eventImage, styles.placeholderImage]}>
            <Feather name="music" size={32} color={Colors.dark.textSecondary} />
          </View>
        )}
        <View style={styles.eventInfo}>
          <Text style={styles.artistName} numberOfLines={1}>{item.artistName}</Text>
          <Text style={styles.eventDate}>{formatEventDate(item.date, item.time)}</Text>
          <Text style={styles.venueName} numberOfLines={1}>{item.venueName}</Text>
          <Text style={styles.cityName} numberOfLines={1}>{item.city}</Text>
          {item.priceRange ? (
            <Text style={styles.priceRange}>{item.priceRange}</Text>
          ) : null}
        </View>
        <Feather name="chevron-right" size={20} color={Colors.dark.textSecondary} />
      </Pressable>
    </Animated.View>
  );

  const renderVenueItem = ({ item, index }: { item: TicketmasterVenue; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 40).springify()}>
      <Pressable
        style={styles.venueCard}
        onPress={() => handleVenuePress(item)}
        testID={`venue-card-${index}`}
      >
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.venueImage} />
        ) : (
          <View style={[styles.venueImage, styles.venuePlaceholder]}>
            <Feather name="map-pin" size={28} color={Colors.dark.primary} />
          </View>
        )}
        <View style={styles.venueDetails}>
          <ThemedText style={styles.venueCardName} numberOfLines={2}>{item.name}</ThemedText>
          <ThemedText style={styles.venueLocation} numberOfLines={1}>
            {formatVenueLocation(item)}
          </ThemedText>
          {item.address ? (
            <ThemedText style={styles.venueAddress} numberOfLines={1}>{item.address}</ThemedText>
          ) : null}
        </View>
        <Feather name="chevron-right" size={20} color={Colors.dark.textSecondary} />
      </Pressable>
    </Animated.View>
  );

  const handleRefresh = () => {
    if (activeTab === 0) {
      fetchUpcomingEvents(searchQuery, filters, true);
    } else if (searchQuery.trim()) {
      searchVenues(searchQuery, true);
    }
  };

  const controls = (
    <View style={[styles.controlsContainer, { top: headerHeight + Spacing.sm }]}>
      <SegmentedControl
        segments={["Upcoming", "Venues"]}
        selectedIndex={activeTab}
        onChange={handleSegmentChange}
      />
      <View style={styles.searchRow}>
        <View style={styles.searchBar}>
          <Feather
            name="search"
            size={20}
            color={Colors.dark.textSecondary}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder={activeTab === 0 ? "Search upcoming events..." : "Search by city or venue name..."}
            placeholderTextColor={Colors.dark.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            autoCapitalize={activeTab === 0 ? "none" : "words"}
            autoCorrect={false}
            testID="input-discover-search"
          />
          {searchQuery.length > 0 ? (
            <Pressable onPress={() => setSearchQuery("")} style={styles.clearButton} testID="button-clear-search">
              <Feather name="x" size={18} color={Colors.dark.textSecondary} />
            </Pressable>
          ) : null}
        </View>
        {activeTab === 0 ? (
          <Pressable
            style={[styles.filterButton, activeFilterCount > 0 && styles.filterButtonActive]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowFilterModal(true);
            }}
            testID="button-filter"
          >
            <Feather name="sliders" size={20} color={activeFilterCount > 0 ? Colors.dark.backgroundRoot : Colors.dark.text} />
            {activeFilterCount > 0 ? (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
              </View>
            ) : null}
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  const listContentStyle = {
    paddingTop: headerHeight + Spacing["5xl"] + 80,
    paddingBottom: tabBarHeight + Spacing.xl,
    paddingHorizontal: Spacing.lg,
    flexGrow: 1,
  } as const;

  if (activeTab === 0) {
    return (
      <View style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}>
        {controls}
        {upcomingLoading && !upcomingRefreshing ? (
          <View style={[styles.skeletonContainer, { paddingTop: headerHeight + Spacing["5xl"] + 80, paddingBottom: tabBarHeight + Spacing.xl }]}>
            <SkeletonLoader type="concert" count={5} />
          </View>
        ) : (
          <FlatList<UpcomingEvent>
            data={upcomingEvents}
            renderItem={renderUpcomingItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={listContentStyle}
            scrollIndicatorInsets={{ bottom: insets.bottom }}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={upcomingRefreshing}
                onRefresh={handleRefresh}
                tintColor={Colors.dark.primary}
                progressViewOffset={headerHeight + 120}
              />
            }
            ListEmptyComponent={
              upcomingLoading ? null : (
                <EmptyState
                  image={require("../../assets/images/empty-search.png")}
                  title="No upcoming events"
                  message="Check back later for new concerts"
                />
              )
            }
            testID="discover-upcoming-list"
          />
        )}
        <FilterModal
          visible={showFilterModal}
          onClose={() => setShowFilterModal(false)}
          onApply={handleApplyFilters}
          initialValues={filters}
          showDateFilters={true}
          showYearFilter={false}
          showVenueFilter={false}
          title="Filter Events"
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}>
      {controls}
      {venueLoading && !venueRefreshing ? (
        <View style={[styles.skeletonContainer, { paddingTop: headerHeight + Spacing["5xl"] + 80, paddingBottom: tabBarHeight + Spacing.xl }]}>
          <SkeletonLoader type="concert" count={5} />
        </View>
      ) : (
        <FlatList<TicketmasterVenue>
          data={venues}
          renderItem={renderVenueItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={listContentStyle}
          scrollIndicatorInsets={{ bottom: insets.bottom }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={venueRefreshing}
              onRefresh={handleRefresh}
              tintColor={Colors.dark.primary}
              progressViewOffset={headerHeight + 120}
            />
          }
          ListEmptyComponent={
            venueLoading ? null : venueHasSearched ? (
              <EmptyState
                image={require("../../assets/images/empty-venues.png")}
                title="No venues found"
                message="Try a different search term"
              />
            ) : (
              <EmptyState
                image={require("../../assets/images/empty-venues.png")}
                title="Search venues"
                message="Enter a city or venue name to discover music venues"
              />
            )
          }
          testID="discover-venues-list"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  controlsContainer: {
    position: "absolute",
    left: Spacing.lg,
    right: Spacing.lg,
    zIndex: 10,
    gap: Spacing.sm,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  searchBar: {
    flex: 1,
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
  clearButton: {
    padding: Spacing.xs,
  },
  filterButton: {
    width: Spacing.inputHeight,
    height: Spacing.inputHeight,
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    justifyContent: "center",
    alignItems: "center",
  },
  filterButtonActive: {
    backgroundColor: Colors.dark.primary,
    borderColor: Colors.dark.primary,
  },
  filterBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: Colors.dark.primary,
    borderRadius: 8,
    width: 16,
    height: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  filterBadgeText: {
    color: Colors.dark.backgroundRoot,
    fontSize: 10,
    fontWeight: "700",
  },
  skeletonContainer: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  upcomingCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    overflow: "hidden",
  },
  eventImage: {
    width: 100,
    height: 100,
    backgroundColor: Colors.dark.backgroundTertiary,
  },
  placeholderImage: {
    justifyContent: "center",
    alignItems: "center",
  },
  eventInfo: {
    flex: 1,
    padding: Spacing.md,
    gap: 2,
  },
  artistName: {
    fontSize: 17,
    fontWeight: "600" as const,
    color: Colors.dark.text,
  },
  eventDate: {
    fontSize: 14,
    color: Colors.dark.primary,
    fontWeight: "500" as const,
  },
  venueName: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
  },
  cityName: {
    fontSize: 12,
    color: Colors.dark.textSecondary,
  },
  priceRange: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
    marginTop: Spacing.xs,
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
  venuePlaceholder: {
    justifyContent: "center",
    alignItems: "center",
  },
  venueDetails: {
    flex: 1,
    padding: Spacing.md,
    gap: 2,
  },
  venueCardName: {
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
