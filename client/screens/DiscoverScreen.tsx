import React, { useState, useCallback, useEffect, useRef } from "react";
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
import { ConcertEventCard } from "@/components/ConcertEventCard";
import { SegmentedControl } from "@/components/SegmentedControl";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { FilterModal, type FilterValues } from "@/components/FilterModal";
import { useAuth } from "@/context/AuthContext";
import { getApiUrl } from "@/lib/query-client";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { ConcertEvent, UpcomingEvent } from "@/types";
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

export default function DiscoverScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [searchType, setSearchType] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [upcomingEvents, setUpcomingEvents] = useState<UpcomingEvent[]>([]);
  const [pastConcerts, setPastConcerts] = useState<ConcertEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filters, setFilters] = useState<FilterValues>({});
  
  const debouncedSearchQuery = useDebounce(searchQuery, 400);

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  const fetchUpcomingEvents = useCallback(async (keyword?: string, filterValues?: FilterValues) => {
    setIsLoading(true);
    try {
      const url = new URL("/api/ticketmaster/events", getApiUrl());
      if (keyword?.trim()) {
        url.searchParams.set("keyword", keyword);
      }
      const cityValue = filterValues?.city || (!keyword?.trim() && user?.location ? user.location : undefined);
      if (cityValue) {
        url.searchParams.set("city", cityValue);
      }
      if (filterValues?.startDate) {
        url.searchParams.set("startDate", filterValues.startDate);
      }
      if (filterValues?.endDate) {
        url.searchParams.set("endDate", filterValues.endDate);
      }
      
      const response = await fetch(url.toString());
      const data = await response.json();
      
      if (data.events) {
        setUpcomingEvents(data.events);
      } else {
        setUpcomingEvents([]);
      }
    } catch (error) {
      console.error("Failed to fetch upcoming events:", error);
      setUpcomingEvents([]);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  const searchPastConcerts = useCallback(async (query: string, filterValues?: FilterValues) => {
    if (!query.trim()) {
      setPastConcerts([]);
      setHasSearched(false);
      return;
    }

    setIsLoading(true);
    setHasSearched(true);

    try {
      const url = new URL("/api/setlist/search", getApiUrl());
      url.searchParams.set("artistName", query);
      if (filterValues?.year) {
        url.searchParams.set("year", String(filterValues.year));
      }
      if (filterValues?.city) {
        url.searchParams.set("cityName", filterValues.city);
      }
      
      const response = await fetch(url.toString());
      const data = await response.json();
      
      if (data.setlists) {
        let results = data.setlists;
        if (filterValues?.city) {
          const cityLower = filterValues.city.toLowerCase();
          results = results.filter((c: ConcertEvent) => 
            c.city?.toLowerCase().includes(cityLower)
          );
        }
        setPastConcerts(results);
      } else {
        setPastConcerts([]);
      }
    } catch (error) {
      console.error("Failed to search concerts:", error);
      setPastConcerts([]);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (searchType === 0) {
      fetchUpcomingEvents(debouncedSearchQuery || undefined, filters);
    } else if (debouncedSearchQuery.trim()) {
      searchPastConcerts(debouncedSearchQuery, filters);
    }
  }, [searchType, filters, debouncedSearchQuery, fetchUpcomingEvents, searchPastConcerts]);

  const handleSearch = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (searchType === 0) {
      fetchUpcomingEvents(searchQuery, filters);
    } else {
      searchPastConcerts(searchQuery, filters);
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    if (searchType === 0) {
      fetchUpcomingEvents(searchQuery, filters);
    } else {
      searchPastConcerts(searchQuery, filters);
    }
  };

  const handleSegmentChange = (index: number) => {
    setSearchType(index);
    setSearchQuery("");
    setHasSearched(false);
    if (index === 0) {
      fetchUpcomingEvents(undefined, filters);
    } else {
      setPastConcerts([]);
    }
  };

  const handleApplyFilters = (newFilters: FilterValues) => {
    setFilters(newFilters);
    if (searchType === 0) {
      fetchUpcomingEvents(searchQuery, newFilters);
    } else if (searchQuery.trim()) {
      searchPastConcerts(searchQuery, newFilters);
    }
  };

  const handleConcertPress = (concert: ConcertEvent) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("CreateReview", { concert });
  };

  const formatEventDate = (dateString: string, timeString?: string) => {
    const date = new Date(dateString);
    const options: Intl.DateTimeFormatOptions = { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric' 
    };
    let formatted = date.toLocaleDateString('en-US', options);
    if (timeString) {
      const [hours, minutes] = timeString.split(':');
      const hour = parseInt(hours, 10);
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const hour12 = hour % 12 || 12;
      formatted += ` at ${hour12}:${minutes} ${ampm}`;
    }
    return formatted;
  };

  const handleUpcomingEventPress = (item: UpcomingEvent) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("EventDetail", { event: item });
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
        <View style={styles.ticketButton}>
          <Feather name="external-link" size={16} color={Colors.dark.primary} />
          <Text style={styles.ticketButtonText}>Get Tickets</Text>
        </View>
      </Pressable>
    </Animated.View>
  );

  const renderPastItem = ({ item, index }: { item: ConcertEvent; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 30).springify()}>
      <ConcertEventCard
        concert={item}
        onPress={() => handleConcertPress(item)}
      />
    </Animated.View>
  );

  const renderEmptyState = () => {
    if (searchType === 0) {
      if (isLoading) return null;
      return (
        <EmptyState
          image={require("../../assets/images/empty-search.png")}
          title="No upcoming events"
          message="Check back later for new concerts"
        />
      );
    }
    
    if (!hasSearched) {
      return (
        <EmptyState
          image={require("../../assets/images/empty-search.png")}
          title="Search past concerts"
          message="Enter an artist name to find past concerts and setlists"
        />
      );
    }
    return (
      <EmptyState
        image={require("../../assets/images/empty-search.png")}
        title="No concerts found"
        message="Try searching for a different artist"
      />
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}>
      <View style={[styles.controlsContainer, { top: headerHeight + Spacing.sm }]}>
        <SegmentedControl
          segments={["Upcoming", "Past"]}
          selectedIndex={searchType}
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
              placeholder={searchType === 0 ? "Search upcoming events..." : "Search by artist name..."}
              placeholderTextColor={Colors.dark.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
              testID="input-discover-search"
            />
          </View>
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
        </View>
      </View>

      {isLoading && !isRefreshing ? (
        <View
          style={[
            styles.skeletonContainer,
            {
              paddingTop: headerHeight + Spacing["5xl"] + 80,
              paddingBottom: tabBarHeight + Spacing.xl,
            },
          ]}
        >
          <SkeletonLoader type="concert" count={5} />
        </View>
      ) : searchType === 0 ? (
        <FlatList
          data={upcomingEvents}
          renderItem={renderUpcomingItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingTop: headerHeight + Spacing["5xl"] + 80,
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
              progressViewOffset={headerHeight + 120}
            />
          }
          ListEmptyComponent={renderEmptyState}
          testID="discover-upcoming-list"
        />
      ) : (
        <FlatList
          data={pastConcerts}
          renderItem={renderPastItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingTop: headerHeight + Spacing["5xl"] + 80,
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
              progressViewOffset={headerHeight + 120}
            />
          }
          ListEmptyComponent={renderEmptyState}
          testID="discover-past-list"
        />
      )}

      <FilterModal
        visible={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        onApply={handleApplyFilters}
        initialValues={filters}
        showDateFilters={searchType === 0}
        showYearFilter={searchType === 1}
        showVenueFilter={false}
        title={searchType === 0 ? "Filter Events" : "Filter Past Concerts"}
      />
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
  chevronContainer: {
    paddingRight: Spacing.md,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  filterButton: {
    width: Spacing.inputHeight,
    height: Spacing.inputHeight,
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: "center",
    justifyContent: "center",
  },
  filterButtonActive: {
    backgroundColor: Colors.dark.primary,
    borderColor: Colors.dark.primary,
  },
  filterBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: "#E84855",
    borderRadius: 10,
    width: 18,
    height: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  filterBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.dark.text,
  },
  ticketButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.backgroundTertiary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginRight: Spacing.md,
    gap: Spacing.xs,
  },
  ticketButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: Colors.dark.primary,
  },
});
