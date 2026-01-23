import React from "react";
import { View, Pressable, StyleSheet } from "react-native";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";

interface SegmentedControlProps {
  segments: string[];
  selectedIndex: number;
  onChange: (index: number) => void;
}

export function SegmentedControl({
  segments,
  selectedIndex,
  onChange,
}: SegmentedControlProps) {
  const handlePress = (index: number) => {
    if (index !== selectedIndex) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onChange(index);
    }
  };

  const indicatorStyle = useAnimatedStyle(() => {
    const segmentWidth = 100 / segments.length;
    return {
      width: `${segmentWidth}%` as any,
      transform: [
        {
          translateX: withSpring(selectedIndex * (segmentWidth * 3.2), {
            damping: 15,
            stiffness: 150,
          }),
        },
      ],
    };
  });

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.indicator, indicatorStyle]} />
      {segments.map((segment, index) => (
        <Pressable
          key={segment}
          onPress={() => handlePress(index)}
          style={styles.segment}
          testID={`segment-${segment.toLowerCase()}`}
        >
          <ThemedText
            style={[
              styles.segmentText,
              index === selectedIndex && styles.selectedText,
            ]}
          >
            {segment}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: Colors.dark.backgroundSecondary,
    borderRadius: BorderRadius.xs,
    padding: 3,
    position: "relative",
  },
  indicator: {
    position: "absolute",
    top: 3,
    left: 3,
    bottom: 3,
    backgroundColor: Colors.dark.primary,
    borderRadius: BorderRadius.xs - 2,
  },
  segment: {
    flex: 1,
    paddingVertical: Spacing.sm,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: "500",
    color: Colors.dark.textSecondary,
  },
  selectedText: {
    color: Colors.dark.text,
    fontWeight: "600",
  },
});
