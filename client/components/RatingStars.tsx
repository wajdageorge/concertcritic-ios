import React from "react";
import { View, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { Colors, Spacing } from "@/constants/theme";

interface RatingStarsProps {
  rating: number;
  size?: number;
  editable?: boolean;
  onRatingChange?: (rating: number) => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function RatingStars({
  rating,
  size = 20,
  editable = false,
  onRatingChange,
}: RatingStarsProps) {
  const scales = [
    useSharedValue(1),
    useSharedValue(1),
    useSharedValue(1),
    useSharedValue(1),
    useSharedValue(1),
  ];

  const handlePress = (starIndex: number) => {
    if (!editable || !onRatingChange) return;
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    scales[starIndex].value = withSpring(1.3, { damping: 10 }, () => {
      scales[starIndex].value = withSpring(1);
    });
    onRatingChange(starIndex + 1);
  };

  return (
    <View style={styles.container}>
      {[1, 2, 3, 4, 5].map((star, index) => {
        const animatedStyle = useAnimatedStyle(() => ({
          transform: [{ scale: scales[index].value }],
        }));

        const isFilled = star <= rating;

        return (
          <AnimatedPressable
            key={star}
            onPress={() => handlePress(index)}
            disabled={!editable}
            style={[styles.star, animatedStyle]}
          >
            <Feather
              name={isFilled ? "star" : "star"}
              size={size}
              color={isFilled ? Colors.dark.starRating : Colors.dark.border}
              style={isFilled ? styles.filledStar : undefined}
            />
          </AnimatedPressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  star: {
    padding: 2,
  },
  filledStar: {
    textShadowColor: Colors.dark.starRating,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
});
