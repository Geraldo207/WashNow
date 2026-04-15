import { router } from "expo-router";
import React from "react";
import {
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { FadeIn, FadeInUp } from "react-native-reanimated";

const { width, height } = Dimensions.get("window");

export default function GetStartedScreen() {
  return (
    <View style={styles.container}>
      {/* Full-screen hero image */}
      <Animated.Image
        entering={FadeIn.duration(800)}
        source={require("../assets/images/getstarted.png")}
        style={styles.heroImage}
        resizeMode="cover"
      />

      {/* Dark overlay for better button contrast */}
      <View style={styles.overlay} />

      {/* Car silhouette icon at top */}
      <Animated.View
        entering={FadeIn.duration(600).delay(400)}
        style={styles.iconContainer}
      >
        <View style={styles.carSilhouette}>
          {/* Simple car outline using borders */}
          <View style={styles.carBody} />
          <View style={styles.carTop} />
        </View>
      </Animated.View>

      {/* Bottom section with button */}
      <Animated.View
        entering={FadeInUp.duration(800).delay(600)}
        style={styles.bottomSection}
      >
        {/* Get Started Button */}
        <TouchableOpacity
          style={styles.getStartedButton}
          onPress={() => router.push("/phonenumber")}
          activeOpacity={0.9}
        >
          <Text style={styles.getStartedText}>GET STARTED</Text>
        </TouchableOpacity>

        {/* Sign In Link */}
        <View style={styles.signInRow}>
          <Text style={styles.signInText}>Already have an account? </Text>
          <TouchableOpacity
            onPress={() => router.push("/signin")}
            activeOpacity={0.7}
          >
            <Text style={styles.signInLink}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },

  // Hero Image - full screen
  heroImage: {
    width: width,
    height: height,
    position: "absolute",
    top: 0,
    left: 0,
  },

  // Dark overlay for contrast
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.3)",
  },

  // Car silhouette icon
  iconContainer: {
    position: "absolute",
    top: 120,
    alignSelf: "center",
  },
  carSilhouette: {
    position: "relative",
    width: 80,
    height: 40,
  },
  carBody: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 20,
    borderWidth: 2,
    borderColor: "#ffffff",
    borderRadius: 10,
  },
  carTop: {
    position: "absolute",
    top: 0,
    left: 15,
    right: 15,
    height: 20,
    borderWidth: 2,
    borderColor: "#ffffff",
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
    borderBottomWidth: 0,
  },

  // Bottom section
  bottomSection: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 32,
    paddingBottom: 60,
    alignItems: "center",
  },

  // Get Started Button
  getStartedButton: {
    width: "100%",
    height: 64,
    backgroundColor: "#ffffff",
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  getStartedText: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 1.5,
  },

  // Sign In Row
  signInRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  signInText: {
    color: "rgba(255, 255, 255, 0.7)",
    fontSize: 14,
  },
  signInLink: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
});
