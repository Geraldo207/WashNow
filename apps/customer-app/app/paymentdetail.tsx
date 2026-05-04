import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  addPaymentMethod,
  getCurrentUserData,
} from "../services/firestore/users";

type ProviderId = "mtn" | "vodafone" | "airteltigo";

const momoProviders: {
  id: ProviderId;
  name: string;
  accent: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { id: "mtn", name: "MTN MoMo", accent: "#000000", icon: "phone-portrait-outline" },
  {
    id: "vodafone",
    name: "Vodafone Cash",
    accent: "#EF4444",
    icon: "radio-outline",
  },
  {
    id: "airteltigo",
    name: "AirtelTigo",
    accent: "#000000",
    icon: "swap-horizontal-outline",
  },
];

export default function PaymentDetailsScreen() {
  const { firstName, lastName, paymentMethod } = useLocalSearchParams<{
    email?: string;
    firstName?: string;
    lastName?: string;
    paymentMethod?: string;
  }>();

  const [cardNumber, setCardNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [cvv, setCvv] = useState("");
  const [momoNumber, setMomoNumber] = useState("");
  const [momoProvider, setMomoProvider] = useState<ProviderId | "">("");
  const [isSaving, setIsSaving] = useState(false);

  const isCard = paymentMethod === "card";
  const isMomo = paymentMethod === "mobile-money";

  const formattedCardNumber = useMemo(() => {
    const cleaned = cardNumber.replace(/\D/g, "").slice(0, 16);
    return cleaned.match(/.{1,4}/g)?.join(" ") ?? cleaned;
  }, [cardNumber]);

  const formattedMomoNumber = useMemo(() => {
    const cleaned = momoNumber.replace(/\D/g, "").slice(0, 9);
    const first = cleaned.slice(0, 2);
    const second = cleaned.slice(2, 5);
    const third = cleaned.slice(5, 9);
    return [first, second, third].filter(Boolean).join(" ");
  }, [momoNumber]);

  const isCardValid =
    cardNumber.replace(/\D/g, "").length === 16 &&
    expiryDate.length === 5 &&
    cvv.length === 3;
  const isMomoValid = momoNumber.replace(/\D/g, "").length === 9 && !!momoProvider;
  const isValid = isCard ? isCardValid : isMomo ? isMomoValid : false;

  const formatExpiryDate = (value: string) => {
    const cleaned = value.replace(/\D/g, "").slice(0, 4);
    if (cleaned.length <= 2) return cleaned;
    return `${cleaned.slice(0, 2)}/${cleaned.slice(2)}`;
  };

  const handleContinue = async () => {
    if (!isValid) return;

    setIsSaving(true);

    try {
      const userData = await getCurrentUserData();

      if (!userData?.id) {
        throw new Error("User not found. Please sign in again.");
      }

      if (isCard) {
        await addPaymentMethod(userData.id, {
          type: "card",
          cardNumber: cardNumber.slice(-4),
          cardHolder: `${firstName || ""} ${lastName || ""}`.trim(),
          expiryDate,
          isDefault: true,
        });
      } else if (isMomo && momoProvider) {
        const provider = momoProviders.find((item) => item.id === momoProvider);

        await addPaymentMethod(userData.id, {
          type: "momo",
          provider: momoProvider,
          providerName: provider?.name || momoProvider,
          phoneNumber: `+233${momoNumber.replace(/\D/g, "")}`,
          isDefault: true,
        });
      }

      router.replace("/homescreen");
    } catch (error: any) {
      Alert.alert(
        "Could not save payment method",
        error?.message ||
          "Please try again or skip this step and add it later from your account.",
        [
          { text: "Try again", style: "cancel" },
          { text: "Skip for now", onPress: () => router.replace("/homescreen") },
        ],
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSkip = () => {
    router.replace("/homescreen");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.headerRow}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
              activeOpacity={0.8}
            >
              <Ionicons name="arrow-back" size={20} color="#000000" />
            </TouchableOpacity>
            <Text style={styles.stepBadge}>Secure payment</Text>
          </View>

          <View style={styles.heroCard}>
            <Text style={styles.heroTitle}>
              {isCard ? "Save your card" : "Add mobile money"}
            </Text>
            <Text style={styles.heroSubtitle}>
              {isCard
                ? "Store the essentials for faster checkout on future bookings."
                : "Save your preferred mobile money details for smoother booking and checkout."}
            </Text>
          </View>

          {isCard ? (
            <View style={styles.panel}>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Card number</Text>
                <View style={[styles.inputShell, isCardValid && styles.inputShellValid]}>
                  <Ionicons name="card-outline" size={20} color="#6B7280" />
                  <TextInput
                    style={styles.input}
                    value={formattedCardNumber}
                    onChangeText={(text) =>
                      setCardNumber(text.replace(/\D/g, "").slice(0, 16))
                    }
                    placeholder="1234 5678 9012 3456"
                    placeholderTextColor="#6B7280"
                    keyboardType="number-pad"
                    maxLength={19}
                    editable={!isSaving}
                  />
                </View>
              </View>

              <View style={styles.row}>
                <View style={[styles.fieldGroup, styles.rowField]}>
                  <Text style={styles.label}>Expiry</Text>
                  <View
                    style={[
                      styles.inputShell,
                      expiryDate.length === 5 && styles.inputShellValid,
                    ]}
                  >
                    <TextInput
                      style={[styles.input, styles.centeredInput]}
                      value={expiryDate}
                      onChangeText={(text) => setExpiryDate(formatExpiryDate(text))}
                      placeholder="MM/YY"
                      placeholderTextColor="#6B7280"
                      keyboardType="number-pad"
                      maxLength={5}
                      editable={!isSaving}
                    />
                  </View>
                </View>

                <View style={[styles.fieldGroup, styles.rowField]}>
                  <Text style={styles.label}>CVV</Text>
                  <View style={[styles.inputShell, cvv.length === 3 && styles.inputShellValid]}>
                    <TextInput
                      style={[styles.input, styles.centeredInput]}
                      value={cvv}
                      onChangeText={(text) => setCvv(text.replace(/\D/g, "").slice(0, 3))}
                      placeholder="123"
                      placeholderTextColor="#6B7280"
                      keyboardType="number-pad"
                      maxLength={3}
                      secureTextEntry
                      editable={!isSaving}
                    />
                  </View>
                </View>
              </View>

              <View style={styles.noteCard}>
                <Ionicons name="shield-checkmark-outline" size={18} color="#276EF1" />
                <Text style={styles.noteText}>
                  We only keep the payment details needed for future checkout. CVV
                  is never stored.
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.panel}>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Provider</Text>
                <View style={styles.providerGrid}>
                  {momoProviders.map((provider) => {
                    const isSelected = provider.id === momoProvider;
                    return (
                      <TouchableOpacity
                        key={provider.id}
                        style={[
                          styles.providerCard,
                          isSelected && {
                            borderColor: provider.accent,
                            backgroundColor: `${provider.accent}16`,
                          },
                        ]}
                        onPress={() => setMomoProvider(provider.id)}
                        activeOpacity={0.85}
                        disabled={isSaving}
                      >
                        <View
                          style={[
                            styles.providerIconWrap,
                            { backgroundColor: `${provider.accent}20` },
                          ]}
                        >
                          <Ionicons
                            name={provider.icon}
                            size={20}
                            color={provider.accent}
                          />
                        </View>
                        <Text style={styles.providerName}>{provider.name}</Text>
                        {isSelected && (
                          <Ionicons
                            name="checkmark-circle"
                            size={18}
                            color={provider.accent}
                          />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>MoMo number</Text>
                <View style={[styles.inputShell, isMomoValid && styles.inputShellValid]}>
                  <Text style={styles.phonePrefix}>+233</Text>
                  <TextInput
                    style={styles.input}
                    value={formattedMomoNumber}
                    onChangeText={(text) =>
                      setMomoNumber(text.replace(/\D/g, "").slice(0, 9))
                    }
                    placeholder="24 123 4567"
                    placeholderTextColor="#6B7280"
                    keyboardType="phone-pad"
                    maxLength={11}
                    editable={!isSaving}
                  />
                </View>
              </View>

              <View style={styles.noteCard}>
                <Ionicons name="notifications-outline" size={18} color="#FFD700" />
                <Text style={styles.noteText}>
                  You will approve future charges from a prompt on your phone when
                  payment is needed.
                </Text>
              </View>
            </View>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.skipButton}
            onPress={handleSkip}
            activeOpacity={0.8}
            disabled={isSaving}
          >
            <Text style={styles.skipButtonText}>Skip for now</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.primaryButton,
              (!isValid || isSaving) && styles.primaryButtonDisabled,
            ]}
            onPress={handleContinue}
            activeOpacity={0.85}
            disabled={!isValid || isSaving}
          >
            {isSaving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.primaryButtonText}>Save payment method</Text>
                <Ionicons name="checkmark" size={18} color="#FFFFFF" />
              </>
            )}
          </TouchableOpacity>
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
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 24,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  stepBadge: {
    color: "#6B7280",
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  heroCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "#000000",
    padding: 24,
    marginBottom: 20,
  },
  heroTitle: {
    color: "#000000",
    fontSize: 29,
    fontWeight: "800",
    lineHeight: 35,
    marginBottom: 10,
  },
  heroSubtitle: {
    color: "#6B7280",
    fontSize: 15,
    lineHeight: 22,
  },
  panel: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#000000",
    padding: 18,
  },
  fieldGroup: {
    marginBottom: 18,
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  rowField: {
    flex: 1,
  },
  label: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 8,
  },
  inputShell: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 56,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: "#000000",
    backgroundColor: "#FFFFFF",
  },
  inputShellValid: {
    borderColor: "#000000",
  },
  input: {
    flex: 1,
    color: "#000000",
    fontSize: 16,
    paddingVertical: 15,
  },
  centeredInput: {
    textAlign: "center",
  },
  providerGrid: {
    gap: 12,
  },
  providerCard: {
    minHeight: 68,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: "#000000",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  providerIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  providerName: {
    flex: 1,
    color: "#000000",
    fontSize: 15,
    fontWeight: "700",
  },
  phonePrefix: {
    color: "#000000",
    fontSize: 15,
    fontWeight: "700",
  },
  noteCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#000000",
    padding: 14,
  },
  noteText: {
    flex: 1,
    color: "#4B5563",
    fontSize: 13,
    lineHeight: 20,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 12,
  },
  skipButton: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
  },
  skipButtonText: {
    color: "#6B7280",
    fontSize: 15,
    fontWeight: "600",
  },
  primaryButton: {
    height: 56,
    borderRadius: 18,
    backgroundColor: "#000000",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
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
});
