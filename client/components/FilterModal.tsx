import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Modal,
  StyleSheet,
  TextInput,
  Pressable,
  ScrollView,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { ThemedText } from "./ThemedText";
import { Button } from "./Button";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";

const isWeb = Platform.OS === "web";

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
  const [startDate, setStartDate] = useState<Date | undefined>(
    initialValues?.startDate ? new Date(initialValues.startDate) : undefined
  );
  const [endDate, setEndDate] = useState<Date | undefined>(
    initialValues?.endDate ? new Date(initialValues.endDate) : undefined
  );
  const [year, setYear] = useState<number | undefined>(initialValues?.year);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 31 }, (_, i) => currentYear - i);

  const formatDate = (date: Date | undefined): string => {
    if (!date) return "";
    try {
      if (isNaN(date.getTime())) return "";
      return date.toISOString().split("T")[0];
    } catch {
      return "";
    }
  };

  const formatDisplayDate = (date: Date | undefined): string => {
    if (!date) return "Select date";
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  useEffect(() => {
    if (visible && initialValues) {
      setCity(initialValues.city || "");
      setVenue(initialValues.venue || "");
      setStartDate(initialValues.startDate ? new Date(initialValues.startDate) : undefined);
      setEndDate(initialValues.endDate ? new Date(initialValues.endDate) : undefined);
      setYear(initialValues.year);
    }
  }, [visible, initialValues]);

  const handleApply = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onApply({
      city: city.trim() || undefined,
      venue: venue.trim() || undefined,
      startDate: formatDate(startDate) || undefined,
      endDate: formatDate(endDate) || undefined,
      year: year,
    });
    onClose();
  };

  const handleClear = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCity("");
    setVenue("");
    setStartDate(undefined);
    setEndDate(undefined);
    setYear(undefined);
    setShowStartPicker(false);
    setShowEndPicker(false);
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
                  <ThemedText style={styles.label}>Start Date</ThemedText>
                  {isWeb ? (
                    <View style={styles.dateButton}>
                      <Feather name="calendar" size={18} color={Colors.dark.textSecondary} />
                      <input
                        type="date"
                        data-testid="input-start-date"
                        value={startDate ? formatDate(startDate) : ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val) {
                            setStartDate(new Date(val + "T12:00:00"));
                          } else {
                            setStartDate(undefined);
                          }
                        }}
                        style={{
                          flex: 1,
                          backgroundColor: "transparent",
                          border: "none",
                          color: Colors.dark.text,
                          fontSize: 16,
                          outline: "none",
                          cursor: "pointer",
                        }}
                      />
                      {startDate ? (
                        <Pressable
                          onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            setStartDate(undefined);
                          }}
                          hitSlop={8}
                        >
                          <Feather name="x" size={16} color={Colors.dark.textSecondary} />
                        </Pressable>
                      ) : null}
                    </View>
                  ) : (
                    <>
                      <Pressable
                        style={styles.dateButton}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setShowStartPicker(true);
                        }}
                        testID="button-start-date"
                      >
                        <Feather name="calendar" size={18} color={Colors.dark.textSecondary} />
                        <ThemedText style={[styles.dateText, !startDate && styles.dateTextPlaceholder]}>
                          {formatDisplayDate(startDate)}
                        </ThemedText>
                        {startDate ? (
                          <Pressable
                            onPress={() => {
                              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                              setStartDate(undefined);
                            }}
                            hitSlop={8}
                          >
                            <Feather name="x" size={16} color={Colors.dark.textSecondary} />
                          </Pressable>
                        ) : null}
                      </Pressable>
                      {showStartPicker ? (
                        <View style={styles.pickerContainer}>
                          <DateTimePicker
                            value={startDate || new Date()}
                            mode="date"
                            display={Platform.OS === "ios" ? "spinner" : "default"}
                            onChange={(event: DateTimePickerEvent, selectedDate?: Date) => {
                              if (Platform.OS === "android") {
                                setShowStartPicker(false);
                              }
                              if (selectedDate) {
                                setStartDate(selectedDate);
                              }
                            }}
                            themeVariant="dark"
                            textColor={Colors.dark.text}
                            testID="picker-start-date"
                          />
                          {Platform.OS === "ios" ? (
                            <Pressable
                              style={styles.doneButton}
                              onPress={() => setShowStartPicker(false)}
                            >
                              <ThemedText style={styles.doneButtonText}>Done</ThemedText>
                            </Pressable>
                          ) : null}
                        </View>
                      ) : null}
                    </>
                  )}
                </View>

                <View style={styles.field}>
                  <ThemedText style={styles.label}>End Date</ThemedText>
                  {isWeb ? (
                    <View style={styles.dateButton}>
                      <Feather name="calendar" size={18} color={Colors.dark.textSecondary} />
                      <input
                        type="date"
                        data-testid="input-end-date"
                        value={endDate ? formatDate(endDate) : ""}
                        min={startDate ? formatDate(startDate) : undefined}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val) {
                            setEndDate(new Date(val + "T12:00:00"));
                          } else {
                            setEndDate(undefined);
                          }
                        }}
                        style={{
                          flex: 1,
                          backgroundColor: "transparent",
                          border: "none",
                          color: Colors.dark.text,
                          fontSize: 16,
                          outline: "none",
                          cursor: "pointer",
                        }}
                      />
                      {endDate ? (
                        <Pressable
                          onPress={() => {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            setEndDate(undefined);
                          }}
                          hitSlop={8}
                        >
                          <Feather name="x" size={16} color={Colors.dark.textSecondary} />
                        </Pressable>
                      ) : null}
                    </View>
                  ) : (
                    <>
                      <Pressable
                        style={styles.dateButton}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setShowEndPicker(true);
                        }}
                        testID="button-end-date"
                      >
                        <Feather name="calendar" size={18} color={Colors.dark.textSecondary} />
                        <ThemedText style={[styles.dateText, !endDate && styles.dateTextPlaceholder]}>
                          {formatDisplayDate(endDate)}
                        </ThemedText>
                        {endDate ? (
                          <Pressable
                            onPress={() => {
                              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                              setEndDate(undefined);
                            }}
                            hitSlop={8}
                          >
                            <Feather name="x" size={16} color={Colors.dark.textSecondary} />
                          </Pressable>
                        ) : null}
                      </Pressable>
                      {showEndPicker ? (
                        <View style={styles.pickerContainer}>
                          <DateTimePicker
                            value={endDate || new Date()}
                            mode="date"
                            display={Platform.OS === "ios" ? "spinner" : "default"}
                            onChange={(event: DateTimePickerEvent, selectedDate?: Date) => {
                              if (Platform.OS === "android") {
                                setShowEndPicker(false);
                              }
                              if (selectedDate) {
                                setEndDate(selectedDate);
                              }
                            }}
                            themeVariant="dark"
                            textColor={Colors.dark.text}
                            minimumDate={startDate}
                            testID="picker-end-date"
                          />
                          {Platform.OS === "ios" ? (
                            <Pressable
                              style={styles.doneButton}
                              onPress={() => setShowEndPicker(false)}
                            >
                              <ThemedText style={styles.doneButtonText}>Done</ThemedText>
                            </Pressable>
                          ) : null}
                        </View>
                      ) : null}
                    </>
                  )}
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
  dateButton: {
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
  dateText: {
    flex: 1,
    fontSize: 16,
    color: Colors.dark.text,
  },
  dateTextPlaceholder: {
    color: Colors.dark.textSecondary,
  },
  pickerContainer: {
    backgroundColor: Colors.dark.backgroundTertiary,
    borderRadius: BorderRadius.sm,
    marginTop: Spacing.sm,
    overflow: "hidden",
  },
  doneButton: {
    alignItems: "center",
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.dark.border,
  },
  doneButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.dark.primary,
  },
});
