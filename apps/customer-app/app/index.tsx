import { router } from "expo-router";
import React, { useEffect } from "react";
import { Dimensions, StyleSheet, View } from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

const { width, height } = Dimensions.get("window");

export default function SplashScreen() {
  // ── Animated values ──────────────────────────────
  const blob1Scale = useSharedValue(1);
  const blob1Opacity = useSharedValue(0.3);
  const blob2Scale = useSharedValue(1);
  const blob2Opacity = useSharedValue(0.3);
  const logoY = useSharedValue(0);
  const taglineOpacity = useSharedValue(0.7);

  // ── Auto-navigate after 3 seconds ────────────────
  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace("/get-started");
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  // ── Start animations on mount ─────────────────────
  useEffect(() => {
    // Blob 1 — scale + opacity pulse
    blob1Scale.value = withRepeat(
      withSequence(
        withTiming(1.2, { duration: 2000 }),
        withTiming(1, { duration: 2000 }),
      ),
      -1,
      false,
    );
    blob1Opacity.value = withRepeat(
      withSequence(
        withTiming(0.5, { duration: 2000 }),
        withTiming(0.3, { duration: 2000 }),
      ),
      -1,
      false,
    );

    // Blob 2 — scale + opacity pulse (delayed)
    blob2Scale.value = withDelay(
      1000,
      withRepeat(
        withSequence(
          withTiming(1.3, { duration: 2500 }),
          withTiming(1, { duration: 2500 }),
        ),
        -1,
        false,
      ),
    );
    blob2Opacity.value = withDelay(
      1000,
      withRepeat(
        withSequence(
          withTiming(0.6, { duration: 2500 }),
          withTiming(0.3, { duration: 2500 }),
        ),
        -1,
        false,
      ),
    );

    // Logo float up and down
    logoY.value = withDelay(
      800,
      withRepeat(
        withSequence(
          withTiming(-10, { duration: 1000 }),
          withTiming(0, { duration: 1000 }),
        ),
        -1,
        false,
      ),
    );

    // Tagline breathing opacity
    taglineOpacity.value = withDelay(
      400,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1000 }),
          withTiming(0.7, { duration: 1000 }),
        ),
        -1,
        false,
      ),
    );
  }, []);

  // ── Animated styles ───────────────────────────────
  const blob1Style = useAnimatedStyle(() => ({
    transform: [{ scale: blob1Scale.value }],
    opacity: blob1Opacity.value,
  }));

  const blob2Style = useAnimatedStyle(() => ({
    transform: [{ scale: blob2Scale.value }],
    opacity: blob2Opacity.value,
  }));

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: logoY.value }],
  }));

  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
  }));

  // ── Render ────────────────────────────────────────
  return (
    <View style={styles.container}>
      {/* Background blobs */}
      <View style={StyleSheet.absoluteFill}>
        <Animated.View style={[styles.blob1, blob1Style]} />
        <Animated.View style={[styles.blob2, blob2Style]} />
      </View>

      {/* Main content */}
      <View style={styles.content}>
        {/* Logo */}
        <Animated.View
          entering={FadeIn.duration(800)}
          style={styles.logoWrapper}
        >
          <Animated.Image
            source={require("../assets/images/logo.png")}
            style={[styles.logo, logoStyle]}
            resizeMode="contain"
          />
        </Animated.View>

        {/* Tagline */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(400)}
          style={styles.taglineWrapper}
        >
          <Animated.Text style={[styles.tagline, taglineStyle]}>
            Mobile or Bay, Either Way, Today
          </Animated.Text>
        </Animated.View>

        {/* Loading dots */}
        <Animated.View
          entering={FadeIn.duration(400).delay(1000)}
          style={styles.dotsRow}
        >
          {[0, 1, 2].map((i) => (
            <BouncingDot key={i} delay={i * 200} />
          ))}
        </Animated.View>
      </View>
    </View>
  );
}

// ── Bouncing Dot Component ────────────────────────────
function BouncingDot({ delay }: { delay: number }) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.5);

  useEffect(() => {
    scale.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1.5, { duration: 500 }),
          withTiming(1, { duration: 500 }),
        ),
        -1,
        false,
      ),
    );
    opacity.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 500 }),
          withTiming(0.5, { duration: 500 }),
        ),
        -1,
        false,
      ),
    );
  }, []);

  const dotStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return <Animated.View style={[styles.dot, dotStyle]} />;
}

// ── Styles ────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f172a", // slate-900
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  // Background blobs
  blob1: {
    position: "absolute",
    top: height * 0.25,
    left: width * 0.25,
    width: 256,
    height: 256,
    borderRadius: 128,
    backgroundColor: "rgba(59, 130, 246, 0.2)", // blue-500/20
  },
  blob2: {
    position: "absolute",
    bottom: height * 0.25,
    right: width * 0.25,
    width: 256,
    height: 256,
    borderRadius: 128,
    backgroundColor: "rgba(6, 182, 212, 0.2)", // cyan-500/20
  },

  // Content
  content: {
    zIndex: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 24,
    paddingHorizontal: 24,
  },

  // Logo
  logoWrapper: {
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 256,
    height: undefined,
    aspectRatio: 1,
  },

  // Tagline
  taglineWrapper: {
    alignItems: "center",
  },
  tagline: {
    color: "#ffffff",
    fontSize: 18,
    letterSpacing: 1,
    textAlign: "center",
    fontWeight: "400",
  },

  // Dots
  dotsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 32,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#60a5fa", // blue-400
  },
});
