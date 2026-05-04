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
import { saveUserToFirestore } from "../services/firestore/users";

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export default function NameEntryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ phone: string; email: string }>();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [errors, setErrors] = useState({ firstName: "", lastName: "" });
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
  const firstNameErrorOpacity = useRef(new Animated.Value(0)).current;
  const firstNameErrorY = useRef(new Animated.Value(-5)).current;
  const lastNameErrorOpacity = useRef(new Animated.Value(0)).current;
  const lastNameErrorY = useRef(new Animated.Value(-5)).current;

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
  // Error animations
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (errors.firstName) {
      firstNameErrorOpacity.setValue(0);
      firstNameErrorY.setValue(-5);
      Animated.parallel([
        Animated.timing(firstNameErrorOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(firstNameErrorY, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [errors.firstName]);

  useEffect(() => {
    if (errors.lastName) {
      lastNameErrorOpacity.setValue(0);
      lastNameErrorY.setValue(-5);
      Animated.parallel([
        Animated.timing(lastNameErrorOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(lastNameErrorY, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [errors.lastName]);

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------

  const validateName = (name: string, field: string) => {
    if (!name.trim()) {
      return `${field} is required`;
    }
    if (name.trim().length < 2) {
      return `${field} must be at least 2 characters`;
    }
    if (!/^[a-zA-Z\s'-]+$/.test(name)) {
      return `${field} can only contain letters`;
    }
    return "";
  };

  // 🔥 FIREBASE: Updated handleContinue to save user to Firestore
  const handleContinue = async () => {
    const firstNameError = validateName(firstName, "First name");
    const lastNameError = validateName(lastName, "Last name");

    if (firstNameError || lastNameError) {
      setErrors({ firstName: firstNameError, lastName: lastNameError });
      return;
    }

    setErrors({ firstName: "", lastName: "" });
    setIsSaving(true);

    try {
      // 🔥 FIREBASE: Save user to Firestore
      const userId = await saveUserToFirestore({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: params.phone,
        email: params.email || null,
      });

      console.log("✅ User saved to Firestore with ID:", userId);

      // Navigate to terms screen
      router.push({
        pathname: "/termsandconditions",
        params: {
          phone: params.phone,
          email: params.email,
          name: `${firstName.trim()} ${lastName.trim()}`,
        },
      });
    } catch (error: any) {
      console.error("Error saving user:", error);
      Alert.alert(
        "Error",
        error.message || "Failed to save your information. Please try again.",
        [{ text: "OK" }],
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleFirstNameChange = (value: string) => {
    setFirstName(value);
    if (errors.firstName) setErrors({ ...errors, firstName: "" });
  };

  const handleLastNameChange = (value: string) => {
    setLastName(value);
    if (errors.lastName) setErrors({ ...errors, lastName: "" });
  };

  const isButtonDisabled = !firstName || !lastName || isSaving;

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
          <Text style={styles.title}>What's your name?</Text>
          <Text style={styles.subtitle}>
            Let us know how to properly address you
          </Text>
        </Animated.View>

        {/* Inputs */}
        <Animated.View
          style={[
            styles.inputSection,
            { opacity: inputOpacity, transform: [{ translateY: inputY }] },
          ]}
        >
          {/* First Name */}
          <TextInput
            style={[styles.input, errors.firstName ? styles.inputError : null]}
            placeholder="First name"
            placeholderTextColor="#6B7280"
            value={firstName}
            onChangeText={handleFirstNameChange}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="next"
            editable={!isSaving}
          />
          {!!errors.firstName && (
            <Animated.Text
              style={[
                styles.errorText,
                {
                  opacity: firstNameErrorOpacity,
                  transform: [{ translateY: firstNameErrorY }],
                },
              ]}
            >
              {errors.firstName}
            </Animated.Text>
          )}

          {/* Last Name */}
          <TextInput
            style={[
              styles.input,
              styles.inputSpacing,
              errors.lastName ? styles.inputError : null,
            ]}
            placeholder="Last name"
            placeholderTextColor="#6B7280"
            value={lastName}
            onChangeText={handleLastNameChange}
            onSubmitEditing={handleContinue}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
            editable={!isSaving}
          />
          {!!errors.lastName && (
            <Animated.Text
              style={[
                styles.errorText,
                {
                  opacity: lastNameErrorOpacity,
                  transform: [{ translateY: lastNameErrorY }],
                },
              ]}
            >
              {errors.lastName}
            </Animated.Text>
          )}
        </Animated.View>

        {/* Spacer */}
        <View style={styles.spacer} />

        {/* Continue button + info note */}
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

          <Text style={styles.infoText}>
            Your name will be used for bookings and communications with service
            providers.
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

  // Logo — larger size, reduced bottom padding to avoid pushing fields down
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
    color: "#4B5563",
  },

  // Inputs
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
  inputSpacing: {
    marginTop: 16,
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
  infoText: {
    fontSize: 12,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 18,
    marginTop: 16,
  },
});
