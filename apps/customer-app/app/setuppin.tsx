import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

// 🔥 FIREBASE: Import Firestore functions
import { getCurrentUserData, saveUserPin } from "../services/firestore/users";

export default function SetupPinScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    phone?: string;
    email?: string;
    firstName?: string;
    lastName?: string;
  }>();

  const [step, setStep] = useState<"create" | "confirm">("create");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const shake = useSharedValue(0);

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
  }));

  useEffect(() => {
    setStep("create");
    setPin("");
    setConfirmPin("");
  }, []);

  // 🔥 FIREBASE: Updated verifyPins to save PIN and navigate to addpayment
  const verifyPins = async (enteredConfirm: string) => {
    if (enteredConfirm === pin) {
      setIsSaving(true);

      try {
        // Get current user from Firebase Auth
        const userData = await getCurrentUserData();

        if (!userData?.id) {
          throw new Error(
            "User not found. Please restart the onboarding process.",
          );
        }

        // Save PIN to Firestore (it gets hashed automatically)
        await saveUserPin(userData.id, pin);
        console.log("✅ PIN saved for user:", userData.id);

        // 🔥 FIXED: Navigate to addpayment.tsx (payment method selection)
        router.push({
          pathname: "/addpayment",
          params: {
            phone: params.phone,
            email: params.email,
            firstName: params.firstName,
            lastName: params.lastName,
          },
        });
      } catch (error: any) {
        console.error("Error saving PIN:", error);
        Alert.alert(
          "Error",
          error.message || "Failed to save PIN. Please try again.",
          [{ text: "OK" }],
        );
        // Reset on error so user can try again
        setPin("");
        setConfirmPin("");
        setStep("create");
      } finally {
        setIsSaving(false);
      }
    } else {
      triggerShake();
      setConfirmPin("");
    }
  };

  const onDigit = (d: string) => {
    if (isSaving) return;

    if (step === "create") {
      if (pin.length >= 4) return;
      const next = pin + d;
      setPin(next);
      if (next.length === 4) {
        setTimeout(() => setStep("confirm"), 200);
      }
    } else {
      if (confirmPin.length >= 4) return;
      const next = confirmPin + d;
      setConfirmPin(next);
      if (next.length === 4) {
        verifyPins(next);
      }
    }
  };

  const onDelete = () => {
    if (isSaving) return;

    if (step === "create") {
      setPin((p) => p.slice(0, -1));
    } else {
      setConfirmPin((p) => p.slice(0, -1));
    }
  };

  const triggerShake = () => {
    Vibration.vibrate(50);
    shake.value = withSequence(
      withTiming(-10, { duration: 50 }),
      withTiming(10, { duration: 50 }),
      withSpring(0),
    );
  };

  const renderDots = (value: string) => {
    return (
      <View style={styles.dotsRow}>
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={[styles.dot, i < value.length ? styles.dotFilled : null]}
          />
        ))}
      </View>
    );
  };

  const keypad = [
    ["1", "2", "3"],
    ["4", "5", "6"],
    ["7", "8", "9"],
    ["", "0", "del"],
  ];

  // 🔥 FIREBASE: Show loading overlay while saving
  if (isSaving) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color="#276EF1" />
        <Text style={styles.loadingText}>Securing your account...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Set a PIN</Text>
        <Text style={styles.headerSubtitle}>
          {step === "create"
            ? "Create a 4-digit PIN to secure your account"
            : "Re-enter your PIN to confirm"}
        </Text>
      </View>

      {/* Content */}
      <Animated.View style={[styles.content, shakeStyle]}>
        {/* Step Label */}
        <Text style={styles.stepLabel}>
          {step === "create" ? "Create PIN" : "Confirm PIN"}
        </Text>

        {/* Dots */}
        {step === "create" ? renderDots(pin) : renderDots(confirmPin)}

        {/* Hint */}
        <Text style={styles.hint}>
          {step === "confirm" && confirmPin.length === 0 && !isSaving
            ? "Enter your PIN again"
            : " "}
        </Text>

        {/* Keypad */}
        <View style={styles.keypad}>
          {keypad.map((row, rIdx) => (
            <View key={rIdx} style={styles.keypadRow}>
              {row.map((key, kIdx) => (
                <TouchableOpacity
                  key={key || `empty-${rIdx}-${kIdx}`}
                  activeOpacity={key ? 0.7 : 1}
                  onPress={() => {
                    if (key === "del") onDelete();
                    else if (key) onDigit(key);
                  }}
                  style={[styles.key, !key ? styles.keyEmpty : null]}
                  disabled={!key || isSaving}
                >
                  {key === "del" ? (
                    <Text style={styles.keyDelete}>⌫</Text>
                  ) : key ? (
                    <Text style={styles.keyText}>{key}</Text>
                  ) : null}
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </View>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

// ── Styles ─────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  loadingContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    color: "#6B7280",
  },

  // Header
  header: {
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 24,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "700",
    color: "#000000",
    marginBottom: 8,
    textAlign: "center",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    paddingHorizontal: 24,
    lineHeight: 20,
  },

  // Content
  content: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 16,
  },

  // Step Label
  stepLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#276EF1",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 32,
  },

  // Dots
  dotsRow: {
    flexDirection: "row",
    gap: 20,
    marginBottom: 12,
  },
  dot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#D1D5DB",
    backgroundColor: "#FFFFFF",
  },
  dotFilled: {
    backgroundColor: "#000000",
    borderColor: "#000000",
  },

  // Hint
  hint: {
    fontSize: 13,
    color: "#EF4444",
    marginBottom: 40,
    height: 20,
  },

  // Keypad
  keypad: {
    width: "100%",
    maxWidth: 320,
    gap: 12,
  },
  keypadRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
  },
  key: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: "#000000",
  },
  keyEmpty: {
    backgroundColor: "transparent",
    borderColor: "transparent",
    shadowOpacity: 0,
    elevation: 0,
  },
  keyText: {
    fontSize: 26,
    fontWeight: "500",
    color: "#000000",
  },
  keyDelete: {
    fontSize: 22,
    color: "#6B7280",
  },
});
