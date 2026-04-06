import React, { useState, useMemo, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  FlatList,
  ActivityIndicator,
  ScrollView,
  Image,
  Pressable,
  Alert,
  Platform,
  Modal,
} from "react-native";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import Animated, { FadeInDown } from "react-native-reanimated";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { ConcertEventCard } from "@/components/ConcertEventCard";
import { RatingStars } from "@/components/RatingStars";
import { MediaPicker } from "@/components/MediaPicker";
import { Button } from "@/components/Button";
import { useAuth } from "@/context/AuthContext";
import { storage } from "@/lib/storage";
import { getApiUrl } from "@/lib/query-client";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import type { ConcertEvent, Review, RatingBreakdown } from "@/types";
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

type CreateReviewRouteProp = RouteProp<RootStackParamList, "CreateReview">;

interface RatingInputProps {
  label: string;
  value: number;
  onValueChange: (value: number) => void;
}

function RatingInput({ label, value, onValueChange }: RatingInputProps) {
  const displayValue = Number.isInteger(value) ? value : value.toFixed(1);
  return (
    <View style={styles.ratingInputContainer}>
      <View style={styles.ratingInputHeader}>
        <ThemedText style={styles.ratingInputLabel}>{label}</ThemedText>
        <ThemedText style={styles.ratingInputValue}>{displayValue}/5</ThemedText>
      </View>
      <RatingStars
        rating={value}
        size={32}
        editable
        onRatingChange={onValueChange}
        allowHalfStars
      />
    </View>
  );
}

export default function CreateReviewScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<CreateReviewRouteProp>();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [step, setStep] = useState(route.params?.concert ? 2 : 1);
  const [selectedConcert, setSelectedConcert] = useState<ConcertEvent | null>(
    route.params?.concert || null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [searchResults, setSearchResults] = useState<ConcertEvent[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [showYearPicker, setShowYearPicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [showDatePicker, setShowDatePicker] = useState(false);
  
  const debouncedSearchQuery = useDebounce(searchQuery, 400);
  const debouncedCityFilter = useDebounce(cityFilter, 400);

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 30 }, (_, i) => currentYear - i);

  const formatDisplayDate = (date: Date | undefined): string => {
    if (!date) return "Any Date";
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };
  const [ratings, setRatings] = useState<RatingBreakdown>({
    overall: 0,
    performance: 0,
    soundQuality: 0,
    venue: 0,
    valueForMoney: 0,
  });
  const [content, setContent] = useState("");
  const [mediaItems, setMediaItems] = useState<{ uri: string; type: "image" | "video" }[]>([]);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateRating = (key: keyof RatingBreakdown, value: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRatings((prev) => ({ ...prev, [key]: value }));
  };

  const calculateOverall = () => {
    const { performance, soundQuality, venue, valueForMoney } = ratings;
    const sum = performance + soundQuality + venue + valueForMoney;
    const count = [performance, soundQuality, venue, valueForMoney].filter((r) => r > 0).length;
    if (count === 0) return 0;
    const avg = sum / count;
    return Math.round(avg * 2) / 2;
  };

  React.useEffect(() => {
    const overall = calculateOverall();
    if (overall !== ratings.overall) {
      setRatings((prev) => ({ ...prev, overall }));
    }
  }, [ratings.performance, ratings.soundQuality, ratings.venue, ratings.valueForMoney]);

  const searchConcerts = useCallback(async (query: string, year?: number | null, city?: string, date?: Date) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const url = new URL("/api/setlist/search", getApiUrl());
      url.searchParams.set("artistName", query);
      if (date) {
        const dd = String(date.getDate()).padStart(2, "0");
        const mm = String(date.getMonth() + 1).padStart(2, "0");
        const yyyy = date.getFullYear();
        url.searchParams.set("date", `${dd}-${mm}-${yyyy}`);
      } else if (year) {
        url.searchParams.set("year", String(year));
      }
      if (city?.trim()) {
        url.searchParams.set("cityName", city);
      }

      const response = await fetch(url.toString());
      const data = await response.json();
      setSearchResults(data.setlists || []);
    } catch (error) {
      console.error("Search failed:", error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);
  
  useEffect(() => {
    if (debouncedSearchQuery.trim()) {
      searchConcerts(debouncedSearchQuery, selectedYear, debouncedCityFilter, selectedDate);
    } else {
      setSearchResults([]);
    }
  }, [debouncedSearchQuery, debouncedCityFilter, selectedYear, selectedDate, searchConcerts]);

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <Pressable
          onPress={() => {
            if (step === 2 && !route.params?.concert) {
              setStep(1);
              setSelectedConcert(null);
            } else {
              navigation.goBack();
            }
          }}
          hitSlop={8}
        >
          <ThemedText style={styles.headerButtonText}>Cancel</ThemedText>
        </Pressable>
      ),
      headerRight:
        step === 2
          ? () => (
              <Pressable
                onPress={handleSubmit}
                disabled={isSubmitting || ratings.overall === 0}
                hitSlop={8}
              >
                {isSubmitting ? (
                  <ActivityIndicator color={Colors.dark.primary} size="small" />
                ) : (
                  <ThemedText
                    style={[
                      styles.headerButtonText,
                      styles.postButton,
                      ratings.overall === 0 && styles.postButtonDisabled,
                    ]}
                  >
                    Post
                  </ThemedText>
                )}
              </Pressable>
            )
          : undefined,
      headerTitle: step === 1 ? "Log a Concert" : "Write Review",
    });
  }, [navigation, step, isSubmitting, ratings.overall]);

  const handleConcertSelect = (concert: ConcertEvent) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedConcert(concert);
    setStep(2);
  };

  const getMimeAndExt = (uri: string, type: "image" | "video"): { ext: string; mimeType: string } => {
    const uriLower = uri.toLowerCase();
    if (type === "video") {
      if (uriLower.includes(".mov")) return { ext: "mov", mimeType: "video/quicktime" };
      return { ext: "mp4", mimeType: "video/mp4" };
    }
    if (uriLower.includes(".png")) return { ext: "png", mimeType: "image/png" };
    if (uriLower.includes(".gif")) return { ext: "gif", mimeType: "image/gif" };
    if (uriLower.includes(".webp")) return { ext: "webp", mimeType: "image/webp" };
    if (uriLower.includes(".heic")) return { ext: "heic", mimeType: "image/heic" };
    if (uriLower.includes(".heif")) return { ext: "heif", mimeType: "image/heif" };
    return { ext: "jpg", mimeType: "image/jpeg" };
  };

  const uploadSingleFile = async (item: { uri: string; type: "image" | "video" }, index: number): Promise<string> => {
    const { ext, mimeType } = getMimeAndExt(item.uri, item.type);
    const formData = new FormData();

    if (Platform.OS === "web") {
      const response = await fetch(item.uri);
      const blob = await response.blob();
      formData.append("file", blob, `media_${index}.${ext}`);
    } else {
      formData.append("file", {
        uri: item.uri,
        name: `media_${index}.${ext}`,
        type: mimeType,
      } as any);
    }

    const uploadUrl = `${getApiUrl()}/api/upload`;
    const res = await fetch(uploadUrl, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) {
      const errorText = await res.text().catch(() => "unknown");
      throw new Error(`Upload failed (${res.status}): ${errorText}`);
    }

    const data = await res.json();
    return data.url;
  };

  const uploadMedia = async (items: { uri: string; type: "image" | "video" }[]): Promise<string[]> => {
    if (items.length === 0) return [];

    const urls: string[] = [];
    for (let i = 0; i < items.length; i++) {
      try {
        const url = await uploadSingleFile(items[i], i);
        urls.push(url);
      } catch (error: any) {
        console.error(`Upload failed for file ${i}:`, error.message);
        throw error;
      }
    }
    return urls;
  };

  const handleSubmit = async () => {
    if (!selectedConcert || ratings.overall === 0 || !user) return;

    setIsSubmitting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      let photoUrls: string[] = [];
      if (mediaItems.length > 0) {
        setIsUploadingMedia(true);
        photoUrls = await uploadMedia(mediaItems);
        setIsUploadingMedia(false);
      }

      const reviewData = {
        id: Date.now().toString(),
        userId: user.id,
        artistName: selectedConcert.artistName,
        venueName: selectedConcert.venueName,
        venueId: selectedConcert.venueId,
        concertDate: selectedConcert.date,
        rating: ratings.overall,
        content: content,
        photos: photoUrls,
        setlistId: selectedConcert.setlistId,
        ratings: {
          overall: ratings.overall,
          performance: ratings.performance,
          soundQuality: ratings.soundQuality,
          venue: ratings.venue,
          valueForMoney: ratings.valueForMoney,
        },
      };

      const response = await fetch(`${getApiUrl()}/api/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reviewData),
      });

      if (!response.ok) {
        throw new Error("Failed to create review");
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (error) {
      console.error("Failed to create review:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSubmitting(false);
      setIsUploadingMedia(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (step === 1) {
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
              placeholder="Search by artist name..."
              placeholderTextColor={Colors.dark.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
              testID="input-concert-search"
            />
            {isSearching ? (
              <ActivityIndicator size="small" color={Colors.dark.primary} />
            ) : null}
          </View>
          <View style={styles.searchBar}>
            <Feather
              name="map-pin"
              size={20}
              color={Colors.dark.textSecondary}
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Filter by city (optional)..."
              placeholderTextColor={Colors.dark.textSecondary}
              value={cityFilter}
              onChangeText={setCityFilter}
              autoCapitalize="words"
              autoCorrect={false}
              testID="input-city-filter"
            />
            {cityFilter.length > 0 ? (
              <Pressable onPress={() => setCityFilter("")} hitSlop={8}>
                <Feather name="x" size={18} color={Colors.dark.textSecondary} />
              </Pressable>
            ) : null}
          </View>
          <View style={styles.filterRow}>
            <Pressable
              style={[
                styles.yearFilterButton,
                selectedDate ? styles.yearFilterButtonActive : null,
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowDatePicker(true);
              }}
              testID="button-date-filter"
            >
              <Feather name="calendar" size={16} color={selectedDate ? Colors.dark.text : Colors.dark.textSecondary} />
              <ThemedText style={[styles.yearFilterText, selectedDate ? styles.yearFilterTextActive : null]}>
                {formatDisplayDate(selectedDate)}
              </ThemedText>
            </Pressable>
            {selectedDate ? (
              <Pressable
                style={styles.clearYearButton}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedDate(undefined);
                  setSelectedYear(null);
                }}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                testID="button-clear-date"
                accessibilityRole="button"
                accessibilityLabel="Clear date filter"
              >
                <Feather name="x" size={18} color={Colors.dark.text} />
              </Pressable>
            ) : null}
          </View>
          {Platform.OS === "ios" && showDatePicker ? (
            <Modal
              transparent
              animationType="slide"
              visible={showDatePicker}
              onRequestClose={() => setShowDatePicker(false)}
            >
              <View style={styles.datePickerModal}>
                <View style={styles.datePickerContent}>
                  <View style={styles.datePickerHeader}>
                    <Pressable onPress={() => setShowDatePicker(false)}>
                      <ThemedText style={styles.datePickerCancel}>Cancel</ThemedText>
                    </Pressable>
                    <ThemedText style={styles.datePickerTitle}>Select Date</ThemedText>
                    <Pressable 
                      onPress={() => {
                        setShowDatePicker(false);
                        if (selectedDate) {
                          const year = selectedDate.getFullYear();
                          setSelectedYear(year);
                        }
                      }}
                    >
                      <ThemedText style={styles.datePickerDone}>Done</ThemedText>
                    </Pressable>
                  </View>
                  <DateTimePicker
                    value={selectedDate || new Date()}
                    mode="date"
                    display="spinner"
                    onChange={(event: DateTimePickerEvent, date?: Date) => {
                      if (date) {
                        setSelectedDate(date);
                        setSelectedYear(date.getFullYear());
                      }
                    }}
                    maximumDate={new Date()}
                    themeVariant="dark"
                    textColor={Colors.dark.text}
                    testID="picker-concert-date"
                  />
                </View>
              </View>
            </Modal>
          ) : null}
          {Platform.OS === "android" && showDatePicker ? (
            <DateTimePicker
              value={selectedDate || new Date()}
              mode="date"
              display="default"
              onChange={(event: DateTimePickerEvent, date?: Date) => {
                setShowDatePicker(false);
                if (event.type === "set" && date) {
                  setSelectedDate(date);
                  const year = date.getFullYear();
                  setSelectedYear(year);
                  if (searchQuery.trim()) {
                    searchConcerts(searchQuery, year);
                  }
                }
              }}
              maximumDate={new Date()}
              testID="picker-concert-date-android"
            />
          ) : null}
        </View>

        <FlatList
          data={searchResults}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index * 30).springify()}>
              <ConcertEventCard
                concert={item}
                onPress={() => handleConcertSelect(item)}
              />
            </Animated.View>
          )}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingTop: headerHeight + Spacing["4xl"] + 140,
            paddingBottom: insets.bottom + Spacing.xl,
            paddingHorizontal: Spacing.lg,
          }}
          showsVerticalScrollIndicator={false}
          testID="concert-search-list"
        />
      </View>
    );
  }

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: Colors.dark.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: insets.bottom + Spacing.xl,
        paddingHorizontal: Spacing.lg,
      }}
    >
      {selectedConcert ? (
        <View style={styles.concertCard}>
          <View style={styles.concertHeader}>
            <Feather name="music" size={20} color={Colors.dark.primary} />
            <ThemedText style={styles.concertArtist}>
              {selectedConcert.artistName}
            </ThemedText>
          </View>
          <ThemedText style={styles.concertVenue}>
            {selectedConcert.venueName}
          </ThemedText>
          <ThemedText style={styles.concertDate}>
            {formatDate(selectedConcert.date)}
          </ThemedText>
        </View>
      ) : null}

      <ThemedText style={styles.sectionTitle}>Rate Your Experience</ThemedText>
      <ThemedText style={styles.sectionSubtitle}>
        Share your ratings across different aspects of the show
      </ThemedText>

      <View style={styles.ratingsContainer}>
        <RatingInput
          label="Performance"
          value={ratings.performance}
          onValueChange={(v) => updateRating("performance", v)}
        />
        <RatingInput
          label="Sound Quality"
          value={ratings.soundQuality}
          onValueChange={(v) => updateRating("soundQuality", v)}
        />
        <RatingInput
          label="Venue"
          value={ratings.venue}
          onValueChange={(v) => updateRating("venue", v)}
        />
        <RatingInput
          label="Value for Money"
          value={ratings.valueForMoney}
          onValueChange={(v) => updateRating("valueForMoney", v)}
        />
      </View>

      <View style={styles.overallContainer}>
        <ThemedText style={styles.overallLabel}>Overall Rating</ThemedText>
        <View style={styles.overallRating}>
          <RatingStars rating={ratings.overall} size={28} />
          <ThemedText style={styles.overallValue}>
            {Number.isInteger(ratings.overall) ? ratings.overall : ratings.overall.toFixed(1)}/5
          </ThemedText>
        </View>
      </View>

      <MediaPicker
        media={mediaItems}
        onMediaChange={setMediaItems}
        maxItems={5}
        isUploading={isUploadingMedia}
      />

      <View style={styles.contentSection}>
        <ThemedText style={styles.sectionTitle}>Your Review</ThemedText>
        <TextInput
          style={styles.contentInput}
          placeholder="Share your experience at this concert..."
          placeholderTextColor={Colors.dark.textSecondary}
          value={content}
          onChangeText={setContent}
          multiline
          numberOfLines={6}
          textAlignVertical="top"
          testID="input-review-content"
        />
      </View>

      <Button
        onPress={handleSubmit}
        disabled={isSubmitting || ratings.overall === 0}
        style={styles.submitButton}
        testID="button-post-review"
      >
        {isSubmitting ? (
          <ActivityIndicator color={Colors.dark.text} size="small" />
        ) : (
          "Post Review"
        )}
      </Button>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    zIndex: 10,
    backgroundColor: Colors.dark.backgroundRoot,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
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
  headerButtonText: {
    fontSize: 16,
    color: Colors.dark.text,
  },
  postButton: {
    color: Colors.dark.primary,
    fontWeight: "600",
  },
  postButtonDisabled: {
    opacity: 0.5,
  },
  concertCard: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
    borderLeftWidth: 4,
    borderLeftColor: Colors.dark.primary,
  },
  concertHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  concertArtist: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.dark.text,
  },
  concertVenue: {
    fontSize: 15,
    color: Colors.dark.textSecondary,
    marginTop: 4,
  },
  concertDate: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: Colors.dark.text,
    marginBottom: Spacing.xs,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
    marginBottom: Spacing.lg,
  },
  ratingsContainer: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  ratingInputContainer: {
    marginBottom: Spacing.lg,
    paddingBottom: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  ratingInputHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  ratingInputLabel: {
    fontSize: 15,
    color: Colors.dark.text,
  },
  ratingInputValue: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.dark.textSecondary,
  },
  overallContainer: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
    alignItems: "center",
  },
  overallLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.dark.text,
    marginBottom: Spacing.sm,
  },
  overallRating: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  overallValue: {
    fontSize: 20,
    fontWeight: "700",
    color: Colors.dark.starRating,
  },
  contentSection: {
    marginBottom: Spacing.xl,
  },
  contentInput: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    padding: Spacing.lg,
    fontSize: 16,
    color: Colors.dark.text,
    minHeight: 150,
    lineHeight: 24,
    marginTop: Spacing.md,
  },
  submitButton: {
    backgroundColor: Colors.dark.primary,
    marginTop: Spacing.md,
  },
  filterRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.sm,
    gap: Spacing.sm,
  },
  yearFilterButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    gap: Spacing.xs,
  },
  yearFilterButtonActive: {
    borderColor: Colors.dark.primary,
    backgroundColor: "rgba(74, 195, 224, 0.1)",
  },
  yearFilterText: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
  },
  yearFilterTextActive: {
    color: Colors.dark.text,
  },
  clearYearButton: {
    padding: Spacing.sm,
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.sm,
    zIndex: 10,
  },
  yearPicker: {
    marginTop: Spacing.sm,
    maxHeight: 44,
  },
  yearPickerContent: {
    paddingRight: Spacing.md,
    gap: Spacing.xs,
  },
  yearOption: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  yearOptionActive: {
    backgroundColor: Colors.dark.primary,
    borderColor: Colors.dark.primary,
  },
  yearOptionText: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
  },
  yearOptionTextActive: {
    color: Colors.dark.backgroundRoot,
    fontWeight: "600",
  },
  datePickerModal: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  datePickerContent: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
    paddingBottom: 34,
  },
  datePickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  datePickerTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.dark.text,
  },
  datePickerCancel: {
    fontSize: 16,
    color: Colors.dark.textSecondary,
  },
  datePickerDone: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.dark.primary,
  },
});
