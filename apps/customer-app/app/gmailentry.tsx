import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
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

// 🔥 FIREBASE: Import Firestore functions
import {
  getCurrentUserData,
  updateUserEmail,
} from "../services/firestore/users";

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export default function GmailEntryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ phone: string }>();

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false); // 🔥 FIREBASE: Loading state

  // Animated values
  const backOpacity = useRef(new Animated.Value(0)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoY = useRef(new Animated.Value(-20)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const inputOpacity = useRef(new Animated.Value(0)).current;
  const inputY = useRef(new Animated.Value(20)).current;
  const buttonOpacity = useRef(new Animated.Value(0)).current;
  const buttonY = useRef(new Animated.Value(20)).current;
  const errorOpacity = useRef(new Animated.Value(0)).current;
  const errorY = useRef(new Animated.Value(-5)).current;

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
          Animated.timing(inputOpacity, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(inputY, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(300),
        Animated.parallel([
          Animated.timing(buttonOpacity, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(buttonY, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]).start();
  }, []);

  // ---------------------------------------------------------------------------
  // Error animation
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (error) {
      errorOpacity.setValue(0);
      errorY.setValue(-5);
      Animated.parallel([
        Animated.timing(errorOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(errorY, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [error]);

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------

  const validateEmail = (value: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(value);
  };

  // 🔥 FIREBASE: Updated handleContinue to save email to Firestore
  const handleContinue = async () => {
    if (!email) {
      setError("Please enter your email address");
      return;
    }

    if (!validateEmail(email)) {
      setError("Please enter a valid email address");
      return;
    }

    setError("");
    setIsSaving(true);

    try {
      // 🔥 FIREBASE: Get current user and save email
      const userData = await getCurrentUserData();

      if (userData?.id) {
        await updateUserEmail(userData.id, email);
        console.log("✅ Email saved to Firestore:", email);
      } else {
        console.warn(
          "⚠️ No user found in Firestore yet, email will be saved later",
        );
      }

      // Navigate to name entry screen
      router.push({
        pathname: "/nameentry",
        params: { phone: params.phone, email },
      });
    } catch (error: any) {
      console.error("Error saving email:", error);
      Alert.alert(
        "Error",
        "Failed to save email. You can continue and add it later in profile settings.",
        [{ text: "OK" }],
      );
      // Still continue even if email save fails
      router.push({
        pathname: "/nameentry",
        params: { phone: params.phone, email },
      });
    } finally {
      setIsSaving(false);
    }
  };

  // 🔥 FIREBASE: Handle skip - don't save email
  const handleSkip = () => {
    router.push({
      pathname: "/nameentry",
      params: { phone: params.phone },
    });
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (error) setError("");
  };

  const isButtonDisabled = !email || isSaving;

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

        {/* Title & subtitle */}
        <Animated.View style={[styles.titleWrapper, { opacity: titleOpacity }]}>
          <Text style={styles.title}>What's your email?</Text>
          <Text style={styles.subtitle}>
            We'll send receipts and booking confirmations here
          </Text>
        </Animated.View>

        {/* Email input */}
        <Animated.View
          style={[
            styles.inputSection,
            { opacity: inputOpacity, transform: [{ translateY: inputY }] },
          ]}
        >
          <TextInput
            style={[styles.input, error ? styles.inputError : null]}
            placeholder="Email address"
            placeholderTextColor="#6B7280"
            value={email}
            onChangeText={handleEmailChange}
            onSubmitEditing={handleContinue}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            editable={!isSaving}
          />
          {!!error && (
            <Animated.Text
              style={[
                styles.errorText,
                { opacity: errorOpacity, transform: [{ translateY: errorY }] },
              ]}
            >
              {error}
            </Animated.Text>
          )}
        </Animated.View>

        {/* Spacer */}
        <View style={styles.spacer} />

        {/* Continue button + privacy note */}
        <Animated.View
          style={[
            styles.bottomSection,
            { opacity: buttonOpacity, transform: [{ translateY: buttonY }] },
          ]}
        >
          <TouchableOpacity
            onPress={handleContinue}
            disabled={isButtonDisabled}
            activeOpacity={0.85}
            style={[
              styles.continueButton,
              isButtonDisabled && styles.continueButtonDisabled,
            ]}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text
                style={[
                  styles.continueButtonText,
                  isButtonDisabled && styles.continueButtonTextDisabled,
                ]}
              >
                Continue
              </Text>
            )}
          </TouchableOpacity>

          {/* 🔥 FIREBASE: Skip button for optional email */}
          <TouchableOpacity
            onPress={handleSkip}
            style={styles.skipButton}
            disabled={isSaving}
          >
            <Text style={styles.skipButtonText}>Skip for now</Text>
          </TouchableOpacity>

          <Text style={styles.privacyText}>
            By continuing, you agree to receive booking updates and promotional
            offers via email. You can opt out anytime.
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
  subtitle: {
    fontSize: 16,
    color: "#4B5563",
  },

  // Input
  inputSection: {
    paddingHorizontal: 24,
  },
  input: {
    height: 56,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#000000",
    borderRadius: 8,
    color: "#000000",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  inputError: {
    borderColor: "#EF4444",
  },
  errorText: {
    fontSize: 14,
    color: "#EF4444",
    marginTop: 8,
  },

  // Spacer
  spacer: {
    flex: 1,
  },

  // Bottom
  bottomSection: {
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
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
  // 🔥 FIREBASE: Skip button style
  skipButton: {
    height: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
  },
  skipButtonText: {
    fontSize: 16,
    color: "#6B7280",
    fontWeight: "500",
  },
  privacyText: {
    fontSize: 12,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 18,
    marginTop: 16,
  },
});
