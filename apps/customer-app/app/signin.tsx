import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { sendOTP } from "../services/phoneAuth";

export default function SignInScreen() {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const formattedPhone = useMemo(() => {
    const cleaned = phoneNumber.replace(/\D/g, "").slice(0, 9);
    const first = cleaned.slice(0, 2);
    const second = cleaned.slice(2, 5);
    const third = cleaned.slice(5, 9);
    return [first, second, third].filter(Boolean).join(" ");
  }, [phoneNumber]);

  const pinDots = useMemo(() => [0, 1, 2, 3], []);

  const handleSignIn = async () => {
    if (phoneNumber.length !== 9) {
      Alert.alert("Invalid phone number", "Enter your 9-digit Ghana number.");
      return;
    }

    if (pin.length !== 4) {
      Alert.alert("Invalid PIN", "Enter your 4-digit account PIN.");
      return;
    }

    setIsLoading(true);

    try {
      const fullPhoneNumber = `+233${phoneNumber}`;
      const result = await sendOTP(fullPhoneNumber);

      if (!result.success) {
        Alert.alert(
          "Verification failed",
          result.error || "Could not send a verification code.",
        );
        return;
      }

      router.push({
        pathname: "/otp",
        params: {
          phone: fullPhoneNumber,
          mode: "sign-in-pin",
          pin,
        },
      });
    } catch {
      Alert.alert("Sign in failed", "Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPin = () => {
    if (phoneNumber.length !== 9) {
      Alert.alert(
        "Enter your phone number first",
        "We need your account phone number to start PIN recovery.",
      );
      return;
    }

    router.push({
      pathname: "/otp",
      params: {
        phone: `+233${phoneNumber}`,
        mode: "reset-pin",
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.topGlow} />

        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={20} color="#000000" />
          </TouchableOpacity>
          <Text style={styles.headerMeta}>Returning customer</Text>
        </View>

        <View style={styles.hero}>
          <Text style={styles.heroTitle}>Welcome back to WashNow</Text>
          <Text style={styles.heroSubtitle}>
            Enter your number and PIN to confirm your account before we send the
            verification code.
          </Text>
        </View>

        <View style={styles.formCard}>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Phone number</Text>
            <View style={styles.inputShell}>
              <View style={styles.prefixPill}>
                <Text style={styles.prefixText}>+233</Text>
              </View>
              <TextInput
                style={styles.input}
                value={formattedPhone}
                onChangeText={(text) =>
                  setPhoneNumber(text.replace(/\D/g, "").slice(0, 9))
                }
                placeholder="24 412 3456"
                placeholderTextColor="#6B7280"
                keyboardType="phone-pad"
                maxLength={11}
                editable={!isLoading}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>PIN</Text>
              <TouchableOpacity onPress={handleForgotPin} activeOpacity={0.8}>
                <Text style={styles.forgotText}>Forgot PIN?</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.inputShell}>
              <TextInput
                style={styles.input}
                value={pin}
                onChangeText={(text) => setPin(text.replace(/\D/g, "").slice(0, 4))}
                placeholder="Enter 4-digit PIN"
                placeholderTextColor="#6B7280"
                keyboardType="number-pad"
                secureTextEntry={!showPin}
                maxLength={4}
                editable={!isLoading}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowPin((value) => !value)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={showPin ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color="#6B7280"
                />
              </TouchableOpacity>
            </View>

            <View style={styles.pinDotsRow}>
              {pinDots.map((index) => (
                <View
                  key={index}
                  style={[
                    styles.pinDot,
                    index < pin.length && styles.pinDotFilled,
                  ]}
                />
              ))}
            </View>
          </View>

          <View style={styles.securityBanner}>
            <Ionicons name="shield-checkmark-outline" size={18} color="#276EF1" />
            <Text style={styles.securityBannerText}>
              We use a verification step before sign-in to help protect your
              account.
            </Text>
          </View>
        </View>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[
              styles.primaryButton,
              (phoneNumber.length !== 9 || pin.length !== 4 || isLoading) &&
                styles.primaryButtonDisabled,
            ]}
            onPress={handleSignIn}
            activeOpacity={0.85}
            disabled={phoneNumber.length !== 9 || pin.length !== 4 || isLoading}
          >
            <Text style={styles.primaryButtonText}>
              {isLoading ? "Sending code..." : "Continue"}
            </Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={styles.signupRow}>
            <Text style={styles.signupText}>Need a new account?</Text>
            <TouchableOpacity
              onPress={() => router.push("/phonenumber")}
              activeOpacity={0.8}
            >
              <Text style={styles.signupLink}>Create one here</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  keyboardView: {
    flex: 1,
  },
  topGlow: {
    position: "absolute",
    top: -110,
    right: -40,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "transparent",
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#000000",
  },
  headerMeta: {
    color: "#6B7280",
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  hero: {
    paddingHorizontal: 24,
    paddingTop: 14,
    paddingBottom: 20,
  },
  heroTitle: {
    color: "#000000",
    fontSize: 32,
    fontWeight: "800",
    lineHeight: 38,
    marginBottom: 10,
  },
  heroSubtitle: {
    color: "#6B7280",
    fontSize: 15,
    lineHeight: 22,
  },
  formCard: {
    marginHorizontal: 24,
    backgroundColor: "#FFFFFF",
    borderRadius: 26,
    borderWidth: 1,
    borderColor: "#000000",
    padding: 18,
    gap: 18,
  },
  fieldGroup: {
    gap: 8,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "700",
  },
  forgotText: {
    color: "#276EF1",
    fontSize: 13,
    fontWeight: "700",
  },
  inputShell: {
    minHeight: 56,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: "#000000",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  prefixPill: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#000000",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  prefixText: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "700",
  },
  input: {
    flex: 1,
    color: "#000000",
    fontSize: 16,
    paddingVertical: 15,
  },
  eyeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  pinDotsRow: {
    flexDirection: "row",
    gap: 10,
    paddingTop: 4,
  },
  pinDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#000000",
  },
  pinDotFilled: {
    backgroundColor: "#000000",
  },
  securityBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#000000",
    padding: 14,
  },
  securityBannerText: {
    flex: 1,
    color: "#4B5563",
    fontSize: 13,
    lineHeight: 20,
  },
  footer: {
    marginTop: "auto",
    paddingHorizontal: 24,
    paddingTop: 18,
    paddingBottom: 24,
    gap: 16,
  },
  primaryButton: {
    height: 56,
    borderRadius: 18,
    backgroundColor: "#000000",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  primaryButtonDisabled: {
    opacity: 0.45,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  signupRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  signupText: {
    color: "#6B7280",
    fontSize: 14,
  },
  signupLink: {
    color: "#276EF1",
    fontSize: 14,
    fontWeight: "700",
  },
});
