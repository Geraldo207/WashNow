import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import Animated, {
    FadeIn,
    FadeInDown,
    FadeInUp,
} from "react-native-reanimated";

export default function SignInScreen() {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // ── Handlers ─────────────────────────────────────
  const handleBack = () => {
    router.back();
  };

  const handleSignIn = async () => {
    // Validation
    if (!phoneNumber || phoneNumber.length < 9) {
      Alert.alert("Invalid Phone", "Please enter a valid phone number");
      return;
    }

    if (!pin || pin.length !== 4) {
      Alert.alert("Invalid PIN", "Please enter your 4-digit PIN");
      return;
    }

    setIsLoading(true);

    try {
      // TODO: Replace with actual authentication API call
      // Example:
      // const response = await fetch('/api/auth/signin', {
      //   method: 'POST',
      //   body: JSON.stringify({ phone: `+233${phoneNumber}`, pin })
      // });

      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Mock success - navigate to home
      router.replace("/homescreen");
    } catch (error) {
      Alert.alert("Sign In Failed", "Invalid phone number or PIN");
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPin = () => {
    // Navigate to PIN reset flow (OTP)
    router.push({
      pathname: "/otp",
      params: {
        phone: `+233${phoneNumber}`,
        mode: "reset-pin",
      },
    });
  };

  const formatPhoneNumber = (text: string) => {
    // Remove non-digits
    const cleaned = text.replace(/\D/g, "");
    // Limit to 9 digits (Ghana phone without country code)
    return cleaned.slice(0, 9);
  };

  // ── Render ────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {/* ── Header ── */}
      <Animated.View entering={FadeInDown.duration(600)} style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBack}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#000000" />
        </TouchableOpacity>
      </Animated.View>

      {/* ── Content ── */}
      <View style={styles.content}>
        {/* Title */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(200)}
          style={styles.titleSection}
        >
          <Text style={styles.title}>Welcome Back!</Text>
          <Text style={styles.subtitle}>Sign in to continue to WashNow</Text>
        </Animated.View>

        {/* Form */}
        <Animated.View
          entering={FadeInUp.duration(600).delay(400)}
          style={styles.form}
        >
          {/* Phone Number Input */}
          <View style={styles.inputWrapper}>
            <Text style={styles.label}>Phone Number</Text>
            <View style={styles.phoneInputContainer}>
              <View style={styles.countryCode}>
                <Text style={styles.countryCodeText}>+233</Text>
              </View>
              <TextInput
                style={styles.phoneInput}
                placeholder="24 412 3456"
                placeholderTextColor="#9ca3af"
                keyboardType="phone-pad"
                value={phoneNumber}
                onChangeText={(text) => setPhoneNumber(formatPhoneNumber(text))}
                maxLength={9}
              />
            </View>
          </View>

          {/* PIN Input */}
          <View style={styles.inputWrapper}>
            <Text style={styles.label}>PIN</Text>
            <View style={styles.pinInputContainer}>
              <TextInput
                style={styles.pinInput}
                placeholder="Enter 4-digit PIN"
                placeholderTextColor="#9ca3af"
                keyboardType="number-pad"
                secureTextEntry={!showPin}
                value={pin}
                onChangeText={(text) => setPin(text.slice(0, 4))}
                maxLength={4}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowPin(!showPin)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={showPin ? "eye-off" : "eye"}
                  size={20}
                  color="#6b7280"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Forgot PIN Link */}
          <TouchableOpacity
            style={styles.forgotPinButton}
            onPress={handleForgotPin}
            activeOpacity={0.7}
          >
            <Text style={styles.forgotPinText}>Forgot PIN?</Text>
          </TouchableOpacity>

          {/* Sign In Button */}
          <TouchableOpacity
            style={[
              styles.signInButton,
              (!phoneNumber || !pin || isLoading) &&
                styles.signInButtonDisabled,
            ]}
            onPress={handleSignIn}
            disabled={!phoneNumber || !pin || isLoading}
            activeOpacity={0.85}
          >
            {isLoading ? (
              <View style={styles.loadingContainer}>
                <Animated.View
                  entering={FadeIn.duration(300)}
                  style={styles.loadingDot}
                />
                <Animated.View
                  entering={FadeIn.duration(300).delay(150)}
                  style={styles.loadingDot}
                />
                <Animated.View
                  entering={FadeIn.duration(300).delay(300)}
                  style={styles.loadingDot}
                />
              </View>
            ) : (
              <Text style={styles.signInButtonText}>Sign In</Text>
            )}
          </TouchableOpacity>
        </Animated.View>

        {/* Spacer */}
        <View style={styles.spacer} />

        {/* Sign Up Link */}
        <Animated.View
          entering={FadeInUp.duration(600).delay(600)}
          style={styles.signUpRow}
        >
          <Text style={styles.signUpText}>Don't have an account? </Text>
          <TouchableOpacity
            onPress={() => router.push("/phonenumber")}
            activeOpacity={0.7}
          >
            <Text style={styles.signUpLink}>Sign Up</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </KeyboardAvoidingView>
  );
}

// ── Styles ────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },

  // Header
  header: {
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
  },

  // Content
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },

  // Title Section
  titleSection: {
    marginBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: "700",
    color: "#000000",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#6b7280",
  },

  // Form
  form: {
    gap: 24,
  },

  // Input Wrapper
  inputWrapper: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
  },

  // Phone Input
  phoneInputContainer: {
    flexDirection: "row",
    borderWidth: 2,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    overflow: "hidden",
  },
  countryCode: {
    backgroundColor: "#f3f4f6",
    paddingHorizontal: 16,
    paddingVertical: 16,
    justifyContent: "center",
    borderRightWidth: 2,
    borderRightColor: "#e5e7eb",
  },
  countryCodeText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#374151",
  },
  phoneInput: {
    flex: 1,
    paddingHorizontal: 16,
    fontSize: 16,
    color: "#000000",
  },

  // PIN Input
  pinInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  pinInput: {
    flex: 1,
    paddingVertical: 16,
    fontSize: 16,
    color: "#000000",
    letterSpacing: 8,
  },
  eyeButton: {
    padding: 8,
  },

  // Forgot PIN
  forgotPinButton: {
    alignSelf: "flex-end",
  },
  forgotPinText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#06b6d4",
  },

  // Sign In Button
  signInButton: {
    backgroundColor: "#06b6d4",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#06b6d4",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
    marginTop: 8,
  },
  signInButtonDisabled: {
    backgroundColor: "#e5e7eb",
    shadowOpacity: 0,
    elevation: 0,
  },
  signInButtonText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
  },

  // Loading
  loadingContainer: {
    flexDirection: "row",
    gap: 8,
  },
  loadingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#ffffff",
  },

  // Spacer
  spacer: {
    flex: 1,
  },

  // Sign Up Row
  signUpRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 32,
  },
  signUpText: {
    fontSize: 15,
    color: "#6b7280",
  },
  signUpLink: {
    fontSize: 15,
    fontWeight: "700",
    color: "#06b6d4",
  },
});
