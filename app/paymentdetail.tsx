import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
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
  addPaymentMethod,
  getCurrentUserData,
} from "../services/firestore/users";

const { width } = Dimensions.get("window");

export default function PaymentDetailsScreen() {
  const { email, firstName, lastName, paymentMethod } = useLocalSearchParams<{
    email: string;
    firstName: string;
    lastName: string;
    paymentMethod: string;
  }>();

  const [cardNumber, setCardNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [cvv, setCvv] = useState("");
  const [momoNumber, setMomoNumber] = useState("");
  const [momoProvider, setMomoProvider] = useState("");
  const [isSaving, setIsSaving] = useState(false); // 🔥 FIREBASE: Loading state

  const isCard = paymentMethod === "card";
  const isMomo = paymentMethod === "mobile-money";

  const isCardValid =
    cardNumber.length >= 16 && expiryDate.length >= 4 && cvv.length >= 3;
  const isMomoValid = momoNumber.length >= 10 && momoProvider !== "";

  const isValid = isCard ? isCardValid : isMomo ? isMomoValid : false;

  const formatCardNumber = (value: string) => {
    const cleaned = value.replace(/\s/g, "");
    const chunks = cleaned.match(/.{1,4}/g) || [];
    return chunks.join(" ");
  };

  const formatExpiryDate = (value: string) => {
    const cleaned = value.replace(/\D/g, "");
    if (cleaned.length >= 2) {
      return cleaned.slice(0, 2) + "/" + cleaned.slice(2, 4);
    }
    return cleaned;
  };

  const momoProviders = [
    { id: "mtn", name: "MTN MoMo", color: "#FFCC00", icon: "📱" },
    { id: "vodafone", name: "Vodafone Cash", color: "#E60000", icon: "📱" },
    { id: "airteltigo", name: "AirtelTigo", color: "#FF6600", icon: "📱" },
    { id: "telecel", name: "Telecel Cash", color: "#0066CC", icon: "📱" },
  ];

  const handleBack = () => {
    router.back();
  };

  // 🔥 FIREBASE: Updated handleContinue to save payment method
  const handleContinue = async () => {
    if (!isValid) return;

    setIsSaving(true);

    try {
      const userData = await getCurrentUserData();

      if (!userData?.id) {
        throw new Error("User not found. Please restart the app.");
      }

      if (isCard) {
        // Save card details (only last 4 digits for security)
        const last4 = cardNumber.slice(-4);
        const expiry = expiryDate.replace(/\s/g, "");

        await addPaymentMethod(userData.id, {
          type: "card",
          cardNumber: last4,
          cardHolder: `${firstName} ${lastName}`,
          expiryDate: expiry,
          isDefault: true,
        });
        console.log("✅ Card saved for user:", userData.id);
      } else if (isMomo) {
        // Find provider name
        const provider = momoProviders.find((p) => p.id === momoProvider);

        await addPaymentMethod(userData.id, {
          type: "momo",
          provider: momoProvider as "mtn" | "vodafone" | "airteltigo",
          providerName: provider?.name || momoProvider,
          phoneNumber: momoNumber,
          isDefault: true,
        });
        console.log("✅ Mobile money saved for user:", userData.id);
      }

      // Navigate to home screen after successful payment method save
      router.replace("/homescreen");
    } catch (error: any) {
      console.error("Error saving payment method:", error);
      Alert.alert(
        "Error",
        error.message ||
          "Failed to save payment method. You can add it later in settings.",
        [
          { text: "Try Again", style: "cancel" },
          {
            text: "Skip for Now",
            onPress: () => router.replace("/homescreen"),
          },
        ],
      );
    } finally {
      setIsSaving(false);
    }
  };

  // 🔥 FIREBASE: Skip payment method (optional)
  const handleSkip = () => {
    router.replace("/homescreen");
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBack}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isCard ? "Card Details" : "Mobile Money"}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.subtitle}>
          {isCard
            ? "Enter your card information securely"
            : "Enter your mobile money details"}
        </Text>

        {isCard ? (
          // CARD FORM
          <View style={styles.formContainer}>
            {/* Card Number */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Card Number</Text>
              <View
                style={[
                  styles.inputContainer,
                  cardNumber.length >= 16 && styles.inputContainerValid,
                ]}
              >
                <Ionicons
                  name="card"
                  size={20}
                  color="#9ca3af"
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  value={formatCardNumber(cardNumber)}
                  onChangeText={(text) => {
                    const value = text.replace(/\s/g, "");
                    if (value.length <= 16 && /^\d*$/.test(value)) {
                      setCardNumber(value);
                    }
                  }}
                  placeholder="1234 5678 9012 3456"
                  placeholderTextColor="#6b7280"
                  keyboardType="number-pad"
                  maxLength={19}
                  editable={!isSaving}
                />
                {cardNumber.length >= 16 && (
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color="#00D4FF"
                    style={styles.checkIcon}
                  />
                )}
              </View>
            </View>

            {/* Expiry & CVV */}
            <View style={styles.rowInputs}>
              {/* Expiry Date */}
              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>Expiry Date</Text>
                <View
                  style={[
                    styles.inputContainer,
                    expiryDate.length >= 4 && styles.inputContainerValid,
                  ]}
                >
                  <TextInput
                    style={[styles.input, styles.inputCentered]}
                    value={formatExpiryDate(expiryDate)}
                    onChangeText={(text) => {
                      const value = text.replace(/\D/g, "");
                      if (value.length <= 4) {
                        setExpiryDate(value);
                      }
                    }}
                    placeholder="MM/YY"
                    placeholderTextColor="#6b7280"
                    keyboardType="number-pad"
                    maxLength={5}
                    editable={!isSaving}
                  />
                </View>
              </View>

              {/* CVV */}
              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>CVV</Text>
                <View
                  style={[
                    styles.inputContainer,
                    cvv.length >= 3 && styles.inputContainerValid,
                  ]}
                >
                  <TextInput
                    style={[styles.input, styles.inputCentered]}
                    value={cvv}
                    onChangeText={(text) => {
                      const value = text.replace(/\D/g, "");
                      if (value.length <= 3) {
                        setCvv(value);
                      }
                    }}
                    placeholder="123"
                    placeholderTextColor="#6b7280"
                    keyboardType="number-pad"
                    maxLength={3}
                    secureTextEntry
                    editable={!isSaving}
                  />
                </View>
              </View>
            </View>

            {/* Security Notice */}
            <View style={styles.noticeContainer}>
              <Text style={styles.noticeText}>
                🔒 Your card details are encrypted and secure. We never store
                your CVV.
              </Text>
            </View>
          </View>
        ) : (
          // MOBILE MONEY FORM
          <View style={styles.formContainer}>
            {/* Provider Selection */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Select Provider</Text>
              <View style={styles.providerGrid}>
                {momoProviders.map((provider) => (
                  <TouchableOpacity
                    key={provider.id}
                    style={[
                      styles.providerCard,
                      momoProvider === provider.id &&
                        styles.providerCardSelected,
                    ]}
                    onPress={() => setMomoProvider(provider.id)}
                    activeOpacity={0.7}
                    disabled={isSaving}
                  >
                    <View
                      style={[
                        styles.providerIconContainer,
                        { backgroundColor: provider.color + "20" },
                      ]}
                    >
                      <Text style={styles.providerIcon}>{provider.icon}</Text>
                    </View>
                    <Text style={styles.providerName}>{provider.name}</Text>
                    {momoProvider === provider.id && (
                      <View style={styles.providerCheckmark}>
                        <Ionicons name="checkmark" size={14} color="#000000" />
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Mobile Number */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Mobile Money Number</Text>
              <View
                style={[
                  styles.inputContainer,
                  momoNumber.length >= 10 && styles.inputContainerValid,
                ]}
              >
                <Text style={styles.countryCode}>🇬🇭 +233</Text>
                <TextInput
                  style={[styles.input, styles.inputWithPrefix]}
                  value={momoNumber}
                  onChangeText={(text) => {
                    const value = text.replace(/\D/g, "");
                    if (value.length <= 10) {
                      setMomoNumber(value);
                    }
                  }}
                  placeholder="24 123 4567"
                  placeholderTextColor="#6b7280"
                  keyboardType="phone-pad"
                  maxLength={10}
                  editable={!isSaving}
                />
                {momoNumber.length >= 10 && (
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color="#00D4FF"
                    style={styles.checkIcon}
                  />
                )}
              </View>
            </View>

            {/* Info Notice */}
            <View style={styles.noticeContainer}>
              <Text style={styles.noticeText}>
                📱 You'll receive a prompt on your phone to approve payment
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Buttons */}
      <View style={styles.buttonContainer}>
        {/* 🔥 FIREBASE: Skip button (optional) */}
        <TouchableOpacity
          style={styles.skipButton}
          onPress={handleSkip}
          disabled={isSaving}
          activeOpacity={0.7}
        >
          <Text style={styles.skipButtonText}>Skip for now</Text>
        </TouchableOpacity>

        {/* Continue/Save Button */}
        <TouchableOpacity
          style={[
            styles.continueButton,
            (!isValid || isSaving) && styles.continueButtonDisabled,
          ]}
          onPress={handleContinue}
          disabled={!isValid || isSaving}
          activeOpacity={0.8}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text
              style={[
                styles.continueButtonText,
                (!isValid || isSaving) && styles.continueButtonTextDisabled,
              ]}
            >
              Continue to WashNow
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "700",
  },
  headerSpacer: {
    width: 40,
  },

  // Content
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 120,
  },
  subtitle: {
    color: "#9ca3af",
    fontSize: 14,
    marginBottom: 24,
  },

  // Form
  formContainer: {
    gap: 20,
  },
  inputGroup: {
    marginBottom: 4,
  },
  label: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  inputContainer: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "#374151",
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    height: 56,
  },
  inputContainerValid: {
    borderColor: "#00D4FF",
  },
  input: {
    flex: 1,
    color: "#ffffff",
    fontSize: 16,
    paddingVertical: 0,
  },
  inputCentered: {
    textAlign: "center",
  },
  inputWithPrefix: {
    marginLeft: 8,
  },
  inputIcon: {
    marginRight: 12,
  },
  checkIcon: {
    marginLeft: 8,
  },
  countryCode: {
    color: "#9ca3af",
    fontSize: 16,
  },

  // Row Inputs (Expiry & CVV)
  rowInputs: {
    flexDirection: "row",
    gap: 12,
  },
  halfWidth: {
    flex: 1,
  },

  // Provider Grid
  providerGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  providerCard: {
    width: (width - 52) / 2,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 2,
    borderColor: "#374151",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    position: "relative",
  },
  providerCardSelected: {
    borderColor: "#00D4FF",
  },
  providerIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  providerIcon: {
    fontSize: 24,
  },
  providerName: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
  providerCheckmark: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#00D4FF",
    alignItems: "center",
    justifyContent: "center",
  },

  // Notice
  noticeContainer: {
    backgroundColor: "rgba(59,130,246,0.1)",
    borderWidth: 1,
    borderColor: "rgba(59,130,246,0.3)",
    borderRadius: 16,
    padding: 16,
    marginTop: 8,
  },
  noticeText: {
    color: "#60a5fa",
    fontSize: 12,
    lineHeight: 18,
  },

  // Buttons
  buttonContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    paddingBottom: 40,
    backgroundColor: "#000000",
    gap: 12,
  },
  // 🔥 FIREBASE: Skip button style
  skipButton: {
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  skipButtonText: {
    color: "#9ca3af",
    fontSize: 14,
    fontWeight: "500",
  },
  continueButton: {
    backgroundColor: "#00D4FF",
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#00D4FF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  continueButtonDisabled: {
    backgroundColor: "#1f2937",
    shadowOpacity: 0,
  },
  continueButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  continueButtonTextDisabled: {
    color: "#6b7280",
  },
});
