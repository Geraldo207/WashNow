import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// 🔥 FIREBASE: Import Firestore functions
import { acceptTerms, getCurrentUserData } from "../services/firestore/users";

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export default function TermsAndConditionsScreen() {
  const router = useRouter();
  const { email, firstName, lastName, phone } = useLocalSearchParams<{
    email: string;
    firstName: string;
    lastName: string;
    phone: string;
  }>();

  const [accepted, setAccepted] = useState(false);
  const [scrolledToBottom, setScrolledToBottom] = useState(false); // 🔥 FIREBASE: Track scroll
  const [isSaving, setIsSaving] = useState(false); // 🔥 FIREBASE: Loading state

  // Animated values
  const backOpacity = useRef(new Animated.Value(0)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoY = useRef(new Animated.Value(-20)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentY = useRef(new Animated.Value(20)).current;
  const bottomOpacity = useRef(new Animated.Value(0)).current;
  const bottomY = useRef(new Animated.Value(20)).current;

  // ---------------------------------------------------------------------------
  // Mount animations
  // ---------------------------------------------------------------------------

  useEffect(() => {
    Animated.parallel([
      Animated.timing(backOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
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
      Animated.sequence([
        Animated.delay(100),
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.delay(200),
        Animated.parallel([
          Animated.timing(contentOpacity, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(contentY, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(300),
        Animated.parallel([
          Animated.timing(bottomOpacity, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(bottomY, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]).start();
  }, []);

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------

  // 🔥 FIREBASE: Handle scroll to enable acceptance
  const handleScroll = (event: any) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const isBottom =
      layoutMeasurement.height + contentOffset.y >= contentSize.height - 50;
    if (isBottom && !scrolledToBottom) {
      setScrolledToBottom(true);
    }
  };

  // 🔥 FIREBASE: Updated handleContinue to save terms acceptance
  const handleContinue = async () => {
    if (!accepted) return;
    if (!scrolledToBottom) {
      Alert.alert(
        "Please Read",
        "Please scroll to the bottom to read the full terms",
      );
      return;
    }

    setIsSaving(true);

    try {
      // 🔥 FIREBASE: Get current user and save terms acceptance
      const userData = await getCurrentUserData();

      if (userData?.id) {
        await acceptTerms(userData.id);
        console.log("✅ Terms accepted for user:", userData.id);
      } else {
        console.warn(
          "⚠️ No user found in Firestore, terms will be saved later",
        );
      }

      // Navigate to PIN setup screen
      router.push({
        pathname: "/setuppin",
        params: {
          phone: phone,
          email: email,
          firstName: firstName,
          lastName: lastName,
        },
      });
    } catch (error: any) {
      console.error("Error accepting terms:", error);
      Alert.alert(
        "Error",
        error.message || "Failed to save acceptance. Please try again.",
        [{ text: "OK" }],
      );
    } finally {
      setIsSaving(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <View style={styles.root}>
      {/* Back Button */}
      <Animated.View style={[styles.backWrapper, { opacity: backOpacity }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <View style={styles.arrowIcon} />
        </TouchableOpacity>
      </Animated.View>

      {/* Logo */}
      <Animated.View
        style={[
          styles.logoWrapper,
          { opacity: logoOpacity, transform: [{ translateY: logoY }] },
        ]}
      >
        <Image
          source={require("../assets/images/logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />
      </Animated.View>

      {/* Title & subtitle */}
      <Animated.View style={[styles.titleWrapper, { opacity: titleOpacity }]}>
        <Text style={styles.title}>Terms & Conditions</Text>
        <Text style={styles.subtitle}>
          Please review and accept our terms to continue
        </Text>
      </Animated.View>

      {/* Scrollable terms content */}
      <Animated.View
        style={[
          styles.contentWrapper,
          { opacity: contentOpacity, transform: [{ translateY: contentY }] },
        ]}
      >
        <ScrollView
          style={styles.termsScroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.termsScrollContent}
          onScroll={handleScroll}
          scrollEventThrottle={16}
        >
          <Text style={styles.placeholderText}>
            [Terms and conditions content will be added here]
          </Text>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>1. Acceptance of Terms</Text>
            <Text style={styles.sectionBody}>
              By using WashNow, you agree to be bound by these Terms &
              Conditions.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>2. Service Description</Text>
            <Text style={styles.sectionBody}>
              WashNow provides mobile and bay car wash services. Service
              quality, duration, and pricing are as described in the app.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>3. User Responsibilities</Text>
            <Text style={styles.sectionBody}>
              You agree to provide accurate information and ensure vehicle
              access at scheduled times.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>4. Payment Terms</Text>
            <Text style={styles.sectionBody}>
              Payments are processed securely. Cancellations within 2 hours of
              service may incur fees.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>5. Cancellation Policy</Text>
            <Text style={styles.sectionBody}>
              Free cancellation up to 2 hours before appointment. Late
              cancellations: GH₵20 fee for mobile, GH₵10 for bay.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>6. Privacy Policy</Text>
            <Text style={styles.sectionBody}>
              Your data is protected. We use it only for service delivery and
              communication. See full privacy policy for details.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>7. Limitation of Liability</Text>
            <Text style={styles.sectionBody}>
              WashNow is not liable for pre-existing vehicle damage. We document
              vehicle condition before and after service.
            </Text>
          </View>

          {/* 🔥 FIREBASE: Bottom indicator text */}
          <Text style={styles.bottomScrollText}>
            Scroll to the bottom to accept terms
          </Text>
        </ScrollView>
      </Animated.View>

      {/* Bottom — checkbox + button */}
      <Animated.View
        style={[
          styles.bottomSection,
          { opacity: bottomOpacity, transform: [{ translateY: bottomY }] },
        ]}
      >
        {/* Checkbox row */}
        <TouchableOpacity
          style={styles.checkboxRow}
          onPress={() => setAccepted((prev) => !prev)}
          activeOpacity={0.7}
          disabled={!scrolledToBottom}
        >
          <View style={[styles.checkbox, accepted && styles.checkboxChecked]}>
            {accepted && <View style={styles.checkmark} />}
          </View>
          <Text
            style={[
              styles.checkboxLabel,
              !scrolledToBottom && styles.checkboxLabelDisabled,
            ]}
          >
            I have read and agree to the{" "}
            <Text style={styles.checkboxLink}>Terms & Conditions</Text> and{" "}
            <Text style={styles.checkboxLink}>Privacy Policy</Text>
          </Text>
        </TouchableOpacity>

        {/* Continue button */}
        <TouchableOpacity
          onPress={handleContinue}
          disabled={!accepted || !scrolledToBottom || isSaving}
          activeOpacity={0.85}
          style={[
            styles.continueButton,
            (!accepted || !scrolledToBottom) && styles.continueButtonDisabled,
          ]}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text
              style={[
                styles.continueButtonText,
                (!accepted || !scrolledToBottom) &&
                  styles.continueButtonTextDisabled,
              ]}
            >
              Accept & Continue
            </Text>
          )}
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },

  // Back
  backWrapper: {
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 16,
  },
  backButton: {
    alignSelf: "flex-start",
    padding: 4,
  },
  arrowIcon: {
    width: 10,
    height: 10,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: "#374151",
    transform: [{ rotate: "45deg" }],
  },

  // Logo
  logoWrapper: {
    alignItems: "center",
    paddingBottom: 12,
  },
  logo: {
    height: 180,
    width: 260,
  },

  // Title
  titleWrapper: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  title: {
    fontSize: 24,
    color: "#000000",
    fontWeight: "400",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#4b5563",
  },

  // Terms scroll
  contentWrapper: {
    flex: 1,
    paddingHorizontal: 24,
    marginBottom: 6,
  },
  termsScroll: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.8)",
    borderWidth: 2,
    borderColor: "#e5e7eb",
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  termsScrollContent: {
    padding: 24,
    paddingBottom: 40,
  },
  placeholderText: {
    fontSize: 14,
    color: "#6b7280",
    fontStyle: "italic",
    textAlign: "center",
    paddingVertical: 32,
  },
  section: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000000",
    marginBottom: 4,
  },
  sectionBody: {
    fontSize: 14,
    color: "#4b5563",
    lineHeight: 20,
  },
  // 🔥 FIREBASE: Scroll bottom indicator
  bottomScrollText: {
    fontSize: 12,
    color: "#06b6d4",
    textAlign: "center",
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
  },

  // Bottom
  bottomSection: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    paddingTop: 16,
    backgroundColor: "#f9fafb",
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 24,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: "#d1d5db",
    borderRadius: 4,
    marginTop: 2,
    marginRight: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    backgroundColor: "#06b6d4",
    borderColor: "#06b6d4",
  },
  checkmark: {
    width: 10,
    height: 6,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: "#ffffff",
    transform: [{ rotate: "-45deg" }],
    marginTop: -2,
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 14,
    color: "#374151",
    lineHeight: 20,
  },
  checkboxLabelDisabled: {
    color: "#9ca3af",
  },
  checkboxLink: {
    color: "#06b6d4",
    textDecorationLine: "underline",
  },

  // Continue button
  continueButton: {
    height: 48,
    borderRadius: 8,
    backgroundColor: "#06b6d4",
    alignItems: "center",
    justifyContent: "center",
  },
  continueButtonDisabled: {
    backgroundColor: "#d1d5db",
  },
  continueButtonText: {
    fontSize: 16,
    color: "#ffffff",
    fontWeight: "500",
  },
  continueButtonTextDisabled: {
    color: "#6b7280",
  },
});
