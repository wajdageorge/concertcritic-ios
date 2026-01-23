import React, { useState, useEffect } from "react";
import {
  View,
  Modal,
  StyleSheet,
  TextInput,
  Pressable,
  ScrollView,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ThemedText } from "./ThemedText";
import { Button } from "./Button";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";

export interface FilterValues {
  city?: string;
  startDate?: string;
  endDate?: string;
  venue?: string;
  year?: number;
}

interface FilterModalProps {
  visible: boolean;
  onClose: () => void;
  onApply: (filters: FilterValues) => void;
  initialValues?: FilterValues;
  showDateFilters?: boolean;
  showVenueFilter?: boolean;
  showYearFilter?: boolean;
  title?: string;
}

export function FilterModal({
  visible,
  onClose,
  onApply,
  initialValues,
  showDateFilters = true,
  showVenueFilter = false,
  showYearFilter = false,
  title = "Filters",
}: FilterModalProps) {
  const [city, setCity] = useState(initialValues?.city || "");
  const [venue, setVenue] = useState(initialValues?.venue || "");
  const [startDate, setStartDate] = useState(initialValues?.startDate || "");
  const [endDate, setEndDate] = useState(initialValues?.endDate || "");
  const [year, setYear] = useState<number | undefined>(initialValues?.year);

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 31 }, (_, i) => currentYear - i);

  useEffect(() => {
    if (visible && initialValues) {
      setCity(initialValues.city || "");
      setVenue(initialValues.venue || "");
      setStartDate(initialValues.startDate || "");
      setEndDate(initialValues.endDate || "");
      setYear(initialValues.year);
    }
  }, [visible, initialValues]);

  const handleApply = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onApply({
      city: city.trim() || undefined,
      venue: venue.trim() || undefined,
      startDate: startDate.trim() || undefined,
      endDate: endDate.trim() || undefined,
      year: year,
    });
    onClose();
  };

  const handleClear = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCity("");
    setVenue("");
    setStartDate("");
    setEndDate("");
    setYear(undefined);
    onApply({});
    onClose();
  };

  const hasFilters = city || venue || startDate || endDate || year;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.content} onPress={(e) => e.stopPropagation()}>
          <View style={styles.header}>
            <ThemedText style={styles.title}>{title}</ThemedText>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <Feather name="x" size={24} color={Colors.dark.text} />
            </Pressable>
          </View>

          <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
            <View style={styles.field}>
              <ThemedText style={styles.label}>City</ThemedText>
              <View style={styles.inputContainer}>
                <Feather name="map-pin" size={18} color={Colors.dark.textSecondary} />
                <TextInput
                  style={styles.input}
                  value={city}
                  onChangeText={setCity}
                  placeholder="Enter city name"
                  placeholderTextColor={Colors.dark.textSecondary}
                  testID="input-filter-city"
                />
              </View>
            </View>

            {showVenueFilter ? (
              <View style={styles.field}>
                <ThemedText style={styles.label}>Venue</ThemedText>
                <View style={styles.inputContainer}>
                  <Feather name="home" size={18} color={Colors.dark.textSecondary} />
                  <TextInput
                    style={styles.input}
                    value={venue}
                    onChangeText={setVenue}
                    placeholder="Enter venue name"
                    placeholderTextColor={Colors.dark.textSecondary}
                    testID="input-filter-venue"
                  />
                </View>
              </View>
            ) : null}

            {showDateFilters ? (
              <>
                <View style={styles.field}>
                  <ThemedText style={styles.label}>Start Date (YYYY-MM-DD)</ThemedText>
                  <View style={styles.inputContainer}>
                    <Feather name="calendar" size={18} color={Colors.dark.textSecondary} />
                    <TextInput
                      style={styles.input}
                      value={startDate}
                      onChangeText={setStartDate}
                      placeholder="2025-01-01"
                      placeholderTextColor={Colors.dark.textSecondary}
                      keyboardType="numbers-and-punctuation"
                      testID="input-start-date"
                    />
                  </View>
                </View>

                <View style={styles.field}>
                  <ThemedText style={styles.label}>End Date (YYYY-MM-DD)</ThemedText>
                  <View style={styles.inputContainer}>
                    <Feather name="calendar" size={18} color={Colors.dark.textSecondary} />
                    <TextInput
                      style={styles.input}
                      value={endDate}
                      onChangeText={setEndDate}
                      placeholder="2025-12-31"
                      placeholderTextColor={Colors.dark.textSecondary}
                      keyboardType="numbers-and-punctuation"
                      testID="input-end-date"
                    />
                  </View>
                </View>
              </>
            ) : null}

            {showYearFilter ? (
              <View style={styles.field}>
                <ThemedText style={styles.label}>Year</ThemedText>
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false}
                  style={styles.yearScroll}
                  contentContainerStyle={styles.yearScrollContent}
                >
                  <Pressable
                    style={[styles.yearOption, !year && styles.yearOptionActive]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setYear(undefined);
                    }}
                    testID="filter-year-any"
                  >
                    <ThemedText style={[styles.yearText, !year && styles.yearTextActive]}>
                      Any
                    </ThemedText>
                  </Pressable>
                  {years.map((y) => (
                    <Pressable
                      key={y}
                      style={[styles.yearOption, year === y && styles.yearOptionActive]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setYear(y);
                      }}
                      testID={`filter-year-${y}`}
                    >
                      <ThemedText style={[styles.yearText, year === y && styles.yearTextActive]}>
                        {y}
                      </ThemedText>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}
          </ScrollView>

          <View style={styles.footer}>
            {hasFilters ? (
              <Pressable style={styles.clearButton} onPress={handleClear}>
                <ThemedText style={styles.clearButtonText}>Clear All</ThemedText>
              </Pressable>
            ) : null}
            <View style={styles.applyButtonContainer}>
              <Button onPress={handleApply} testID="button-apply-filters">
                Apply Filters
              </Button>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "flex-end",
  },
  content: {
    backgroundColor: Colors.dark.backgroundSecondary,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingTop: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing["3xl"],
    maxHeight: "80%",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: Colors.dark.text,
  },
  closeButton: {
    padding: Spacing.xs,
  },
  form: {
    marginBottom: Spacing.lg,
  },
  field: {
    marginBottom: Spacing.lg,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.dark.textSecondary,
    marginBottom: Spacing.sm,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.backgroundTertiary,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    paddingHorizontal: Spacing.md,
    height: Spacing.inputHeight,
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: Colors.dark.text,
    height: "100%",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  clearButton: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  clearButtonText: {
    fontSize: 16,
    color: Colors.dark.textSecondary,
  },
  applyButtonContainer: {
    flex: 1,
  },
  yearScroll: {
    maxHeight: 44,
  },
  yearScrollContent: {
    gap: Spacing.sm,
  },
  yearOption: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.dark.backgroundTertiary,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  yearOptionActive: {
    backgroundColor: Colors.dark.primary,
    borderColor: Colors.dark.primary,
  },
  yearText: {
    fontSize: 14,
    fontWeight: "500",
    color: Colors.dark.textSecondary,
  },
  yearTextActive: {
    color: Colors.dark.backgroundRoot,
    fontWeight: "600",
  },
});
