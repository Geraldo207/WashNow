import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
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
import { sendOTP } from "../services/phoneAuth";

export default function PhoneNumberScreen() {
  const [selectedCountry, setSelectedCountry] = useState({
    code: "+233",
    flag: "🇬🇭",
    name: "Ghana",
  });
  const [phoneNumber, setPhoneNumber] = useState("");
  const [showCountrySelector, setShowCountrySelector] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<"apple" | "google" | null>(
    null,
  );

  const countries = [
    { code: "+233", flag: "🇬🇭", name: "Ghana" },
    { code: "+234", flag: "🇳🇬", name: "Nigeria" },
  ];

  const getMaxLength = () => {
    if (selectedCountry.code === "+233") return 10;
    return 11;
  };

  const validatePhoneNumber = (number: string) => {
    if (selectedCountry.code === "+233") {
      if (number.startsWith("0")) return number.length === 10;
      return number.length === 9 || number.length === 10;
    } else {
      if (number.startsWith("0")) return number.length === 11;
      return number.length === 10 || number.length === 11;
    }
  };

  const handlePhoneChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, "");
    const maxLength = getMaxLength();
    if (digitsOnly.length <= maxLength) {
      setPhoneNumber(digitsOnly);
      setError("");
    }
  };

  const handleContinue = async () => {
    if (!validatePhoneNumber(phoneNumber)) {
      if (selectedCountry.code === "+233") {
        setError("Ghana numbers must be 9 digits (or 10 with leading 0)");
      } else {
        setError("Nigeria numbers must be 10 digits (or 11 with leading 0)");
      }
      return;
    }

    setError("");
    setIsLoading(true);

    try {
      let localNumber = phoneNumber;
      if (localNumber.startsWith("0")) {
        localNumber = localNumber.substring(1);
      }

      const fullPhoneNumber = selectedCountry.code + localNumber;

      const result = await sendOTP(fullPhoneNumber);

      if (result.success) {
        router.push({
          pathname: "/otp",
          params: {
            phone: fullPhoneNumber,
          },
        });
      } else {
        setError(result.error || "Failed to send OTP. Please try again.");
      }
    } catch (error: any) {
      console.error("Send OTP error:", error);
      setError(error.message || "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSocialLogin = (provider: "apple" | "google") => {
    setSocialLoading(provider);
    setTimeout(() => {
      setSocialLoading(null);
      Alert.alert(
        "Coming Soon",
        `${provider === "apple" ? "Apple" : "Google"} sign-in is not configured yet.`,
      );
    }, 1500);
  };

  const handleEmailLogin = () => {
    Alert.alert("Coming Soon", "Email sign-in is not configured yet.");
  };

  const handleFindAccount = () => {
    Alert.alert(
      "Find Account",
      "Enter your phone number above, then continue to verify it.",
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Logo ── */}
        <Animated.View
          entering={FadeInDown.duration(600)}
          style={styles.logoWrapper}
        >
          <Image
            source={require("../assets/images/logo.png")}
            style={styles.logo}
            contentFit="contain"
          />
        </Animated.View>

        {/* ── Title ── */}
        <Animated.View
          entering={FadeIn.duration(600).delay(100)}
          style={styles.titleWrapper}
        >
          <Text style={styles.title}>Get started with WashNow</Text>
        </Animated.View>

        {/* ── Form Section ── */}
        <Animated.View
          entering={FadeInUp.duration(600).delay(200)}
          style={styles.formSection}
        >
          {/* Label */}
          <Text style={styles.label}>Mobile number</Text>

          {/* Phone Input Row */}
          <View
            style={[
              styles.phoneInputRow,
              error ? styles.phoneInputError : styles.phoneInputNormal,
            ]}
          >
            {/* Country Selector */}
            <TouchableOpacity
              style={styles.countrySelector}
              onPress={() => setShowCountrySelector(!showCountrySelector)}
              activeOpacity={0.7}
            >
              <Text style={styles.flagText}>{selectedCountry.flag}</Text>
              <Ionicons name="chevron-down" size={16} color="#6B7280" />
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.dividerVertical} />

            {/* Country Code */}
            <Text style={styles.countryCode}>{selectedCountry.code}</Text>

            {/* Phone Input */}
            <TextInput
              style={styles.phoneInput}
              placeholder="(201) 555-0123"
              placeholderTextColor="#6B7280"
              value={phoneNumber}
              onChangeText={handlePhoneChange}
              keyboardType="phone-pad"
              maxLength={getMaxLength()}
            />

            {/* User Icon */}
            <Ionicons name="person-outline" size={20} color="#6B7280" />
          </View>

          {/* Error Message */}
          {error ? (
            <Animated.View entering={FadeIn.duration(300)}>
              <Text style={styles.errorText}>{error}</Text>
            </Animated.View>
          ) : null}

          {/* Country Dropdown */}
          {showCountrySelector && (
            <Animated.View
              entering={FadeInDown.duration(300)}
              style={styles.countryDropdown}
            >
              {countries.map((country) => (
                <TouchableOpacity
                  key={country.code + country.name}
                  style={styles.countryItem}
                  onPress={() => {
                    setSelectedCountry(country);
                    setShowCountrySelector(false);
                    setPhoneNumber("");
                    setError("");
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.flagText}>{country.flag}</Text>
                  <Text style={styles.countryName}>{country.name}</Text>
                  <Text style={styles.countryCodeSmall}>{country.code}</Text>
                </TouchableOpacity>
              ))}
            </Animated.View>
          )}

          {/* Continue Button */}
          <TouchableOpacity
            style={[
              styles.continueButton,
              phoneNumber.length < 9 || isLoading
                ? styles.continueButtonDisabled
                : styles.continueButtonActive,
            ]}
            onPress={handleContinue}
            disabled={phoneNumber.length < 9 || isLoading}
            activeOpacity={0.8}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text
                style={[
                  styles.continueButtonText,
                  phoneNumber.length < 9
                    ? styles.continueButtonTextDisabled
                    : styles.continueButtonTextActive,
                ]}
              >
                Continue
              </Text>
            )}
          </TouchableOpacity>

          {/* OR Divider */}
          <View style={styles.orRow}>
            <View style={styles.orLine} />
            <Text style={styles.orText}>OR</Text>
            <View style={styles.orLine} />
          </View>

          {/* Social Login Buttons */}
          <View style={styles.socialButtons}>
            {/* Apple */}
            <TouchableOpacity
              style={styles.socialButton}
              onPress={() => handleSocialLogin("apple")}
              disabled={socialLoading !== null}
              activeOpacity={0.8}
            >
              {socialLoading === "apple" ? (
                <ActivityIndicator size="small" color="#000000" />
              ) : (
                <>
                  <Ionicons name="logo-apple" size={20} color="#000000" />
                  <Text style={styles.socialButtonText}>
                    Continue with Apple
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {/* Google */}
            <TouchableOpacity
              style={styles.socialButton}
              onPress={() => handleSocialLogin("google")}
              disabled={socialLoading !== null}
              activeOpacity={0.8}
            >
              {socialLoading === "google" ? (
                <ActivityIndicator size="small" color="#276EF1" />
              ) : (
                <>
                  <View style={styles.googleIcon}>
                    <Text style={styles.googleG}>G</Text>
                  </View>
                  <Text style={styles.socialButtonText}>
                    Continue with Google
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {/* Email */}
            <TouchableOpacity
              style={styles.socialButton}
              onPress={handleEmailLogin}
              activeOpacity={0.8}
            >
              <Ionicons name="mail-outline" size={20} color="#000000" />
              <Text style={styles.socialButtonText}>Continue with Email</Text>
            </TouchableOpacity>
          </View>

          {/* Find My Account */}
          <TouchableOpacity
            style={styles.findAccountRow}
            activeOpacity={0.7}
            onPress={handleFindAccount}
          >
            <Ionicons name="search-outline" size={16} color="#4B5563" />
            <Text style={styles.findAccountText}>Find my account</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* ── Bottom Terms ── */}
        <Animated.View
          entering={FadeIn.duration(600).delay(500)}
          style={styles.termsWrapper}
        >
          <Text style={styles.termsText}>
            By proceeding, you consent to get calls, WhatsApp or SMS messages,
            including by automated means, from WashNow and its affiliates to the
            number provided. Text "STOP" to opt out.
          </Text>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 32,
  },
  logoWrapper: {
    alignItems: "center",
    paddingTop: 60,
    paddingBottom: 24,
  },
  logo: {
    width: 180,
    height: 260,
  },
  titleWrapper: {
    paddingHorizontal: 24,
    paddingBottom: 24,
    alignItems: "center",
  },
  title: {
    fontSize: 22,
    color: "#000000",
    textAlign: "center",
    fontWeight: "400",
  },
  formSection: {
    paddingHorizontal: 24,
    gap: 12,
  },
  label: {
    fontSize: 14,
    color: "#4B5563",
    marginBottom: 4,
  },
  phoneInputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 56,
    gap: 8,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  phoneInputNormal: {
    borderColor: "#000000",
  },
  phoneInputError: {
    borderColor: "#EF4444",
  },
  countrySelector: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingRight: 8,
  },
  flagText: {
    fontSize: 22,
  },
  dividerVertical: {
    width: 1,
    height: 24,
    backgroundColor: "#D1D5DB",
  },
  countryCode: {
    fontSize: 15,
    color: "#000000",
    paddingHorizontal: 4,
  },
  phoneInput: {
    flex: 1,
    fontSize: 15,
    color: "#000000",
    height: "100%",
    padding: 0,
  },
  errorText: {
    fontSize: 13,
    color: "#EF4444",
    marginTop: 4,
  },
  countryDropdown: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  countryItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#FFFFFF",
  },
  countryName: {
    flex: 1,
    fontSize: 15,
    color: "#000000",
  },
  countryCodeSmall: {
    fontSize: 13,
    color: "#6B7280",
  },
  continueButton: {
    width: "100%",
    height: 48,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  continueButtonActive: {
    backgroundColor: "#000000",
  },
  continueButtonDisabled: {
    backgroundColor: "#D1D5DB",
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  continueButtonTextActive: {
    color: "#FFFFFF",
  },
  continueButtonTextDisabled: {
    color: "#6B7280",
  },
  orRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginVertical: 8,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#D1D5DB",
  },
  orText: {
    fontSize: 12,
    color: "#6B7280",
  },
  socialButtons: {
    gap: 12,
  },
  socialButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#000000",
    borderRadius: 10,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  socialButtonText: {
    fontSize: 14,
    color: "#000000",
    fontWeight: "500",
  },
  googleIcon: {
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  googleG: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000000",
  },
  findAccountRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingTop: 8,
  },
  findAccountText: {
    fontSize: 14,
    color: "#4B5563",
  },
  termsWrapper: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 32,
    marginTop: "auto",
  },
  termsText: {
    fontSize: 11,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 18,
  },
});
