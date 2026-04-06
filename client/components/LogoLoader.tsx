import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  Easing,
} from "react-native-reanimated";
import { Colors } from "@/constants/theme";

const logoImage = require("../../assets/images/splash-icon.png");

interface LogoLoaderProps {
  fullScreen?: boolean;
  size?: number;
}

export function LogoLoader({ fullScreen = false, size = 96 }: LogoLoaderProps) {
  const scale = useSharedValue(1);
  const translateY = useSharedValue(0);
  const glowOpacity = useSharedValue(0.4);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.1, { duration: 700, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: 700, easing: Easing.in(Easing.quad) })
      ),
      -1,
      false
    );

    translateY.value = withRepeat(
      withSequence(
        withTiming(-10, { duration: 800, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 800, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );

    glowOpacity.value = withDelay(
      100,
      withRepeat(
        withSequence(
          withTiming(0.9, { duration: 700, easing: Easing.out(Easing.quad) }),
          withTiming(0.4, { duration: 700, easing: Easing.in(Easing.quad) })
        ),
        -1,
        false
      )
    );
  }, []);

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: translateY.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  return (
    <View style={[styles.wrapper, fullScreen ? styles.fullScreen : styles.centered]}>
      <View style={styles.logoContainer}>
        <Animated.View style={[styles.glow, { width: size * 1.4, height: size * 1.4, borderRadius: (size * 1.4) / 2 }, glowStyle]} />
        <Animated.Image
          source={logoImage}
          style={[styles.logo, { width: size, height: size, borderRadius: size / 2 }, logoStyle]}
          resizeMode="contain"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    justifyContent: "center",
    alignItems: "center",
  },
  fullScreen: {
    flex: 1,
    backgroundColor: Colors.dark.backgroundRoot,
  },
  centered: {
    flex: 1,
  },
  logoContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
  glow: {
    position: "absolute",
    backgroundColor: Colors.dark.primary,
  },
  logo: {
    overflow: "hidden",
  },
});
