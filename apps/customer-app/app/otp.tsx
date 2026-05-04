import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
// 🔥 FIREBASE: Import Firebase auth functions
import {
  userExistsInFirestore,
  verifyCurrentUserPin,
} from "../services/firestore/users";
import { auth } from "../config/firebase";
import { currentConfirmation, resendOTP, verifyOTP } from "../services/phoneAuth";

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export default function OTPScreen() {
  const router = useRouter();
  // 🔥 FIREBASE: Get phone from params
  const { phone, mode, pin } = useLocalSearchParams<{
    phone: string;
    mode?: string;
    pin?: string;
  }>();

  const [otp, setOtp] = useState<string[]>(Array(6).fill(""));
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState("");

  const inputRefs = useRef<(TextInput | null)[]>([]);
  const verifyingRef = useRef(false);
  const dotLoops = useRef<Animated.CompositeAnimation[]>([]);

  // ---------------------------------------------------------------------------
  // Animated values
  // ---------------------------------------------------------------------------

  const backOpacity = useRef(new Animated.Value(0)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoY = useRef(new Animated.Value(-20)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const otpOpacity = useRef(new Animated.Value(0)).current;
  const otpY = useRef(new Animated.Value(20)).current;
  const footerOpacity = useRef(new Animated.Value(0)).current;
  const verifyingOpacity = useRef(new Animated.Value(0)).current;

  const dot1Y = useRef(new Animated.Value(0)).current;
  const dot2Y = useRef(new Animated.Value(0)).current;
  const dot3Y = useRef(new Animated.Value(0)).current;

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
          Animated.timing(otpOpacity, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(otpY, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(500),
        Animated.timing(footerOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  // ---------------------------------------------------------------------------
  // Countdown timer
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => setTimer((prev) => prev - 1), 1000);
      return () => clearInterval(interval);
    } else {
      setCanResend(true);
    }
  }, [timer]);

  // ---------------------------------------------------------------------------
  // Auto-verify when all 6 digits entered
  // ---------------------------------------------------------------------------

  useEffect(() => {
    const combined = otp.join("");
    if (combined.length === 6) {
      handleVerify(combined);
    }
  }, [otp]);

  // ---------------------------------------------------------------------------
  // Bouncing dots while verifying
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (isVerifying) {
      Animated.timing(verifyingOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();

      const bounceDot = (dot: Animated.Value, delay: number) =>
        Animated.loop(
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(dot, {
              toValue: -6,
              duration: 300,
              useNativeDriver: true,
            }),
            Animated.timing(dot, {
              toValue: 0,
              duration: 300,
              useNativeDriver: true,
            }),
          ]),
        );

      dotLoops.current = [
        bounceDot(dot1Y, 0),
        bounceDot(dot2Y, 150),
        bounceDot(dot3Y, 300),
      ];
      dotLoops.current.forEach((loop) => loop.start());
    } else {
      dotLoops.current.forEach((loop) => loop.stop());
      dotLoops.current = [];
      Animated.timing(verifyingOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
      dot1Y.setValue(0);
      dot2Y.setValue(0);
      dot3Y.setValue(0);
    }
    return () => {
      dotLoops.current.forEach((loop) => loop.stop());
      dotLoops.current = [];
    };
  }, [isVerifying]);

  // ---------------------------------------------------------------------------
  // 🔥 FIREBASE: Firebase verification function
  // ---------------------------------------------------------------------------

  const handleFirebaseVerify = async (code: string) => {
    const result = await verifyOTP(currentConfirmation, code);
    if (!result.success || !result.userId) {
      throw new Error(result.error || "Invalid code. Please try again.");
    }
    return result.userId;
  };

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------

  const handleVerify = async (code?: string) => {
    const finalCode = code ?? otp.join("");
    if (finalCode.length !== 6 || verifyingRef.current) return;

    verifyingRef.current = true;
    setIsVerifying(true);
    setError("");

    try {
      // 🔥 FIREBASE: Verify OTP with Firebase
      const userId = await handleFirebaseVerify(finalCode);

      // 🔥 FIREBASE: Check if user exists in Firestore
      const userExists = await userExistsInFirestore(userId);

      if (mode === "sign-in-pin") {
        const pinIsValid = await verifyCurrentUserPin(pin || "");
        if (!pinIsValid) {
          await auth.signOut();
          throw new Error("Invalid phone number or PIN.");
        }
        router.replace("/homescreen");
      } else if (mode === "reset-pin") {
        router.replace({
          pathname: "/setuppin",
          params: { phone },
        });
      } else if (userExists) {
        // Existing user - go to home screen
        router.replace("/homescreen");
      } else {
        // New user - go to gmail entry screen
        router.push({
          pathname: "/gmailentry",
          params: { phone: phone },
        });
      }
    } catch (error: any) {
      console.error("OTP verification error:", error);
      setError(error.message || "Invalid code. Please try again.");
      setOtp(Array(6).fill(""));
      inputRefs.current[0]?.focus();

      Alert.alert(
        "Verification Failed",
        error.message || "Invalid code. Please try again.",
        [{ text: "OK" }],
      );
    } finally {
      verifyingRef.current = false;
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!canResend) return;

    setCanResend(false);
    setError("");

    try {
      // 🔥 FIREBASE: Resend OTP via Firebase
      const result = await resendOTP(phone as string);

      if (result.success) {
        setTimer(60);
        setOtp(Array(6).fill(""));
        inputRefs.current[0]?.focus();

        Alert.alert(
          "Code Sent",
          "A new verification code has been sent to your phone.",
          [{ text: "OK" }],
        );
      } else {
        setError(result.error || "Failed to resend code");
        setCanResend(true);

        Alert.alert(
          "Resend Failed",
          result.error || "Failed to resend code. Please try again.",
          [{ text: "OK" }],
        );
      }
    } catch (error: any) {
      setError(error.message);
      setCanResend(true);
      Alert.alert("Error", error.message);
    }
  };

  const handleOtpChange = (text: string, index: number) => {
    const digits = text.replace(/[^0-9]/g, "");
    if (!digits) {
      setOtp((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    if (digits.length > 1) {
      setOtp((prev) => {
        const next = [...prev];
        digits
          .slice(0, 6 - index)
          .split("")
          .forEach((digit, offset) => {
            next[index + offset] = digit;
          });
        return next;
      });
      inputRefs.current[Math.min(index + digits.length, 5)]?.focus();
      return;
    }

    const digit = digits;

    setOtp((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === "Backspace" && !otp[index] && index > 0) {
      setOtp((prev) => {
        const next = [...prev];
        next[index - 1] = "";
        return next;
      });
      inputRefs.current[index - 1]?.focus();
    }
  };

  const isButtonDisabled = otp.join("").length !== 6 || isVerifying;

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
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

        {/* Title & phone number */}
        <Animated.View style={[styles.titleWrapper, { opacity: titleOpacity }]}>
          <Text style={styles.title}>
            Enter the 6-digit code sent to you at
          </Text>
          <Text style={styles.phoneNumber}>{phone}</Text>

          {/* Error message */}
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </Animated.View>

        {/* OTP inputs + controls */}
        <Animated.View
          style={[
            styles.otpSection,
            { opacity: otpOpacity, transform: [{ translateY: otpY }] },
          ]}
        >
          {/* Slots */}
          <View style={styles.otpRow}>
            {otp.map((digit, index) => (
              <TextInput
                key={index}
                ref={(ref) => {
                  inputRefs.current[index] = ref;
                }}
                style={[styles.otpSlot, digit ? styles.otpSlotFilled : null]}
                value={digit}
                onChangeText={(text) => handleOtpChange(text, index)}
                onKeyPress={({ nativeEvent }) =>
                  handleKeyPress(nativeEvent.key, index)
                }
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="sms-otp"
                accessibilityLabel={`Digit ${index + 1} of verification code`}
                maxLength={1}
                selectTextOnFocus
                editable={!isVerifying}
                caretHidden
              />
            ))}
          </View>

          {/* Verifying — bouncing dots */}
          {isVerifying && (
            <Animated.View
              style={[styles.verifyingWrapper, { opacity: verifyingOpacity }]}
            >
              <View style={styles.dotsRow}>
                <Animated.View
                  style={[styles.dot, { transform: [{ translateY: dot1Y }] }]}
                />
                <Animated.View
                  style={[styles.dot, { transform: [{ translateY: dot2Y }] }]}
                />
                <Animated.View
                  style={[styles.dot, { transform: [{ translateY: dot3Y }] }]}
                />
              </View>
              <Text style={styles.verifyingText}>Verifying code…</Text>
            </Animated.View>
          )}

          {/* Resend */}
          <View style={styles.resendWrapper}>
            {!canResend ? (
              <Text style={styles.resendCountdown}>
                Resend code in{" "}
                <Text style={styles.resendTimer}>
                  0:{timer.toString().padStart(2, "0")}
                </Text>
              </Text>
            ) : (
              <TouchableOpacity onPress={handleResend} activeOpacity={0.7}>
                <Text style={styles.resendLink}>Resend code</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Continue button */}
          <TouchableOpacity
            onPress={() => handleVerify()}
            disabled={isButtonDisabled}
            activeOpacity={0.85}
            style={[
              styles.continueButton,
              isButtonDisabled && styles.continueButtonDisabled,
            ]}
          >
            <Text
              style={[
                styles.continueButtonText,
                isButtonDisabled && styles.continueButtonTextDisabled,
              ]}
            >
              {isVerifying ? "Verifying…" : "Continue"}
            </Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Footer */}
        <Animated.View style={[styles.footer, { opacity: footerOpacity }]}>
          <Text style={styles.footerText}>
            This helps us keep your account secure by verifying that it's really
            you.
          </Text>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scroll: {
    flexGrow: 1,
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
    borderColor: "#000000",
    transform: [{ rotate: "45deg" }],
  },

  // Logo
  logoWrapper: {
    alignItems: "center",
    paddingBottom: 32,
  },
  logo: {
    height: 180,
    width: 260,
  },

  // Title
  titleWrapper: {
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  title: {
    fontSize: 24,
    color: "#000000",
    fontWeight: "400",
    marginBottom: 8,
  },
  phoneNumber: {
    fontSize: 16,
    color: "#000000",
    marginBottom: 8,
  },
  errorText: {
    fontSize: 14,
    color: "#EF4444",
    marginTop: 8,
  },

  // OTP section
  otpSection: {
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  otpRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginBottom: 24,
  },
  otpSlot: {
    width: 48,
    height: 56,
    borderWidth: 2,
    borderColor: "#000000",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    textAlign: "center",
    fontSize: 24,
    color: "#000000",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  otpSlotFilled: {
    borderColor: "#000000",
    backgroundColor: "#FFFFFF",
  },

  // Verifying dots
  verifyingWrapper: {
    alignItems: "center",
    marginBottom: 24,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#000000",
  },
  verifyingText: {
    fontSize: 14,
    color: "#4B5563",
  },

  // Resend
  resendWrapper: {
    alignItems: "center",
    marginBottom: 24,
  },
  resendCountdown: {
    fontSize: 14,
    color: "#6B7280",
  },
  resendTimer: {
    color: "#000000",
  },
  resendLink: {
    fontSize: 14,
    color: "#000000",
    textDecorationLine: "underline",
  },

  // Continue button
  continueButton: {
    height: 48,
    borderRadius: 8,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  continueButtonDisabled: {
    backgroundColor: "#D1D5DB",
  },
  continueButtonText: {
    fontSize: 16,
    color: "#FFFFFF",
    fontWeight: "500",
  },
  continueButtonTextDisabled: {
    color: "#6B7280",
  },

  // Footer
  footer: {
    marginTop: "auto",
    paddingHorizontal: 24,
    paddingBottom: 32,
    paddingTop: 24,
  },
  footerText: {
    fontSize: 12,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 18,
  },
});
