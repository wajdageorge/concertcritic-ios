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
  allowHalfStars?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function RatingStars({
  rating,
  size = 20,
  editable = false,
  onRatingChange,
  allowHalfStars = true,
}: RatingStarsProps) {
  const scales = [
    useSharedValue(1),
    useSharedValue(1),
    useSharedValue(1),
    useSharedValue(1),
    useSharedValue(1),
  ];

  const handlePress = (starIndex: number, isLeftHalf: boolean) => {
    if (!editable || !onRatingChange) return;
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    scales[starIndex].value = withSpring(1.3, { damping: 10 }, () => {
      scales[starIndex].value = withSpring(1);
    });
    
    if (allowHalfStars && isLeftHalf) {
      onRatingChange(starIndex + 0.5);
    } else {
      onRatingChange(starIndex + 1);
    }
  };

  const getStarFillState = (starIndex: number): "full" | "half" | "empty" => {
    const starPosition = starIndex + 1;
    if (rating >= starPosition) return "full";
    if (rating >= starPosition - 0.5) return "half";
    return "empty";
  };

  return (
    <View style={styles.container}>
      {[0, 1, 2, 3, 4].map((index) => {
        const animatedStyle = useAnimatedStyle(() => ({
          transform: [{ scale: scales[index].value }],
        }));

        const fillState = getStarFillState(index);

        return (
          <AnimatedPressable
            key={index}
            disabled={!editable}
            style={[styles.star, animatedStyle]}
          >
            <View style={[styles.starContainer, { width: size, height: size }]}>
              <Feather
                name="star"
                size={size}
                color={Colors.dark.border}
                style={styles.starBackground}
              />
              {fillState === "full" ? (
                <View style={[styles.starOverlay, { width: size }]}>
                  <Feather
                    name="star"
                    size={size}
                    color={Colors.dark.starRating}
                    style={styles.filledStar}
                  />
                </View>
              ) : null}
              {fillState === "half" ? (
                <View style={[styles.halfStarOverlay, { width: size / 2 }]}>
                  <Feather
                    name="star"
                    size={size}
                    color={Colors.dark.starRating}
                    style={styles.filledStar}
                  />
                </View>
              ) : null}
              {editable ? (
                <View style={styles.touchTargets}>
                  <Pressable
                    style={[styles.touchHalf, { width: size / 2, height: size }]}
                    onPress={() => handlePress(index, true)}
                    testID={`star-${index}-left`}
                  />
                  <Pressable
                    style={[styles.touchHalf, { width: size / 2, height: size }]}
                    onPress={() => handlePress(index, false)}
                    testID={`star-${index}-right`}
                  />
                </View>
              ) : null}
            </View>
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
  starContainer: {
    position: "relative",
  },
  starBackground: {
    position: "absolute",
  },
  starOverlay: {
    position: "absolute",
    overflow: "hidden",
  },
  halfStarOverlay: {
    position: "absolute",
    overflow: "hidden",
  },
  filledStar: {
    textShadowColor: Colors.dark.starRating,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  touchTargets: {
    position: "absolute",
    flexDirection: "row",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  touchHalf: {
    zIndex: 1,
  },
});
