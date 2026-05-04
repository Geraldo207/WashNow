import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Image,
  StyleSheet,
  Text,
  View,
} from "react-native";

const { width } = Dimensions.get("window");

export default function WelcomeScreen() {
  const { firstName } = useLocalSearchParams<{ firstName: string }>();

  // ── Animated values ──────────────────────────────
  const checkScale = useRef(new Animated.Value(0)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoY = useRef(new Animated.Value(20)).current;
  const welcomeOpacity = useRef(new Animated.Value(0)).current;
  const welcomeY = useRef(new Animated.Value(20)).current;
  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const dotsOpacity = useRef(new Animated.Value(0)).current;
  const progressWidth = useRef(new Animated.Value(0)).current;

  // Dot breathing animations
  const dot1Opacity = useRef(new Animated.Value(0.4)).current;
  const dot2Opacity = useRef(new Animated.Value(0.4)).current;
  const dot3Opacity = useRef(new Animated.Value(0.4)).current;

  // ── Auto-navigate after 3 seconds ────────────────
  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace("/homescreen");
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  // ── Mount animations ─────────────────────────────
  useEffect(() => {
    // Check icon spring
    Animated.spring(checkScale, {
      toValue: 1,
      stiffness: 200,
      damping: 15,
      delay: 100,
      useNativeDriver: true,
    }).start();

    // Logo fade + slide up
    Animated.sequence([
      Animated.delay(300),
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(logoY, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // Welcome message
    Animated.sequence([
      Animated.delay(500),
      Animated.parallel([
        Animated.timing(welcomeOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(welcomeY, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // Tagline
    Animated.sequence([
      Animated.delay(700),
      Animated.timing(taglineOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    // Dots + progress bar
    Animated.sequence([
      Animated.delay(900),
      Animated.timing(dotsOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    // Progress bar — 3 seconds linear
    Animated.sequence([
      Animated.delay(1100),
      Animated.timing(progressWidth, {
        toValue: width - 96, // max-w-xs equivalent
        duration: 3000,
        useNativeDriver: false,
      }),
    ]).start();

    // Dot breathing loops
    const breatheDot = (dot: Animated.Value, delay: number) => {
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, {
            toValue: 1,
            duration: 750,
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0.4,
            duration: 750,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    };

    breatheDot(dot1Opacity, 0);
    breatheDot(dot2Opacity, 200);
    breatheDot(dot3Opacity, 400);
  }, []);

  // ── Render ────────────────────────────────────────
  return (
    <View style={styles.container}>
      {/* ── Check Icon ── */}
      <Animated.View
        style={[styles.checkWrapper, { transform: [{ scale: checkScale }] }]}
      >
        {/* Glass backdrop */}
        <View style={styles.glassBackdrop} />
        <Ionicons name="checkmark-circle" size={64} color="#000000" />
      </Animated.View>

      {/* ── Logo ── */}
      <Animated.View
        style={[
          styles.logoWrapper,
          {
            opacity: logoOpacity,
            transform: [{ translateY: logoY }],
          },
        ]}
      >
        <Image
          source={require("../assets/images/logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />
      </Animated.View>

      {/* ── Welcome Message ── */}
      <Animated.View
        style={[
          styles.welcomeWrapper,
          {
            opacity: welcomeOpacity,
            transform: [{ translateY: welcomeY }],
          },
        ]}
      >
        <Text style={styles.welcomeTitle}>Welcome, {firstName}! 🎉</Text>
        <Text style={styles.welcomeSubtitle}>You're all set!</Text>
      </Animated.View>

      {/* ── Tagline ── */}
      <Animated.View
        style={[styles.taglineWrapper, { opacity: taglineOpacity }]}
      >
        <Text style={styles.taglineText}>Mobile or Bay, Either Way, Today</Text>
      </Animated.View>

      {/* ── Loading Dots ── */}
      <Animated.View style={[styles.dotsWrapper, { opacity: dotsOpacity }]}>
        <View style={styles.dotsRow}>
          <Animated.View style={[styles.dot, { opacity: dot1Opacity }]} />
          <Animated.View style={[styles.dot, { opacity: dot2Opacity }]} />
          <Animated.View style={[styles.dot, { opacity: dot3Opacity }]} />
        </View>
        <Text style={styles.loadingText}>Getting things ready...</Text>
      </Animated.View>

      {/* ── Progress Bar ── */}
      <Animated.View style={[styles.progressWrapper, { opacity: dotsOpacity }]}>
        <View style={styles.progressTrack}>
          <Animated.View
            style={[styles.progressFill, { width: progressWidth }]}
          />
        </View>
      </Animated.View>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },

  // Check Icon
  checkWrapper: {
    position: "relative",
    backgroundColor: "#FFFFFF",
    borderRadius: 60,
    padding: 24,
    marginBottom: 32,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
  },
  glassBackdrop: {
    position: "absolute",
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    backgroundColor: "#FFFFFF",
    borderRadius: 64,
    zIndex: -1,
  },

  // Logo
  logoWrapper: {
    marginBottom: 22,
  },
  logo: {
    width: 290,
    height: 260,
  },

  // Welcome
  welcomeWrapper: {
    alignItems: "center",
    marginBottom: 16,
  },
  welcomeTitle: {
    fontSize: 28,
    color: "#000000",
    fontWeight: "400",
    textAlign: "center",
    marginBottom: 8,
  },
  welcomeSubtitle: {
    fontSize: 18,
    color: "#000000",
    textAlign: "center",
  },

  // Tagline
  taglineWrapper: {
    marginBottom: 48,
  },
  taglineText: {
    fontSize: 16,
    color: "#000000",
    fontStyle: "italic",
    textAlign: "center",
  },

  // Dots
  dotsWrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 32,
  },
  dotsRow: {
    flexDirection: "row",
    gap: 4,
    marginRight: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#000000",
  },
  loadingText: {
    fontSize: 14,
    color: "#000000",
  },

  // Progress Bar
  progressWrapper: {
    width: width - 96,
  },
  progressTrack: {
    height: 4,
    backgroundColor: "#D1D5DB",
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#000000",
    borderRadius: 2,
  },
});
