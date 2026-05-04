import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type PaymentMethodId = "card" | "mobile-money" | "cash";

interface PaymentMethod {
  id: PaymentMethodId;
  name: string;
  description: string;
  detail: string;
  icon: keyof typeof Ionicons.glyphMap;
  accent: string;
  recommended?: boolean;
}

const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: "mobile-money",
    name: "Mobile Money",
    description: "Fastest way to pay on pickup or checkout",
    detail: "MTN, Vodafone and AirtelTigo supported",
    icon: "phone-portrait-outline",
    accent: "#000000",
    recommended: true,
  },
  {
    id: "card",
    name: "Credit or Debit Card",
    description: "Save a card for faster repeat bookings",
    detail: "Visa and Mastercard ready",
    icon: "card-outline",
    accent: "#276EF1",
  },
  {
    id: "cash",
    name: "Cash",
    description: "Pay the washer or bay when service is complete",
    detail: "Best for one-off bookings",
    icon: "cash-outline",
    accent: "#000000",
  },
];

export default function AddPaymentScreen() {
  const router = useRouter();
  const { email, firstName, lastName } = useLocalSearchParams<{
    email?: string;
    firstName?: string;
    lastName?: string;
  }>();

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodId | null>(
    "mobile-money",
  );

  const selectedCopy = useMemo(
    () => PAYMENT_METHODS.find((method) => method.id === selectedMethod),
    [selectedMethod],
  );

  const handleContinue = () => {
    if (!selectedMethod) return;

    if (selectedMethod === "card" || selectedMethod === "mobile-money") {
      router.push({
        pathname: "/paymentdetail",
        params: {
          email,
          firstName,
          lastName,
          paymentMethod: selectedMethod,
        },
      });
      return;
    }

    router.push({
      pathname: "/welcomepage",
      params: {
        email,
        firstName,
        lastName,
        paymentMethod: selectedMethod,
      },
    });
  };

  const handleSkip = () => {
    router.push({
      pathname: "/welcomepage",
      params: {
        email,
        firstName,
        lastName,
        paymentMethod: "mobile-money",
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.backgroundGlowTop} />
      <View style={styles.backgroundGlowBottom} />

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.8}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={20} color="#000000" />
        </TouchableOpacity>
        <Text style={styles.headerEyebrow}>Step 4 of 4</Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroCard}>
          <Text style={styles.heroTitle}>Choose how you want to pay</Text>
          <Text style={styles.heroSubtitle}>
            Save a preferred method now, or skip and decide later at checkout.
          </Text>

          <View style={styles.heroStats}>
            <View style={styles.heroPill}>
              <Ionicons name="shield-checkmark-outline" size={16} color="#276EF1" />
              <Text style={styles.heroPillText}>Secure storage</Text>
            </View>
            <View style={styles.heroPill}>
              <Ionicons name="flash-outline" size={16} color="#FFD700" />
              <Text style={styles.heroPillText}>Faster repeat booking</Text>
            </View>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Payment methods</Text>
          <Text style={styles.sectionHint}>Tap one to continue</Text>
        </View>

        {PAYMENT_METHODS.map((method) => {
          const isSelected = method.id === selectedMethod;

          return (
            <TouchableOpacity
              key={method.id}
              activeOpacity={0.85}
              style={[
                styles.methodCard,
                isSelected && styles.methodCardSelected,
                { borderColor: isSelected ? method.accent : "#FFFFFF" },
              ]}
              onPress={() => setSelectedMethod(method.id)}
            >
              <View
                style={[
                  styles.iconWrap,
                  { backgroundColor: `${method.accent}22` },
                ]}
              >
                <Ionicons name={method.icon} size={24} color={method.accent} />
              </View>

              <View style={styles.methodContent}>
                <View style={styles.methodTitleRow}>
                  <Text style={styles.methodName}>{method.name}</Text>
                  {method.recommended && (
                    <View style={styles.recommendedBadge}>
                      <Text style={styles.recommendedBadgeText}>Recommended</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.methodDescription}>{method.description}</Text>
                <Text style={styles.methodDetail}>{method.detail}</Text>
              </View>

              <View
                style={[
                  styles.radio,
                  isSelected && { borderColor: method.accent },
                ]}
              >
                {isSelected && (
                  <View
                    style={[styles.radioInner, { backgroundColor: method.accent }]}
                  />
                )}
              </View>
            </TouchableOpacity>
          );
        })}

        {selectedCopy && (
          <View style={styles.selectionCard}>
            <Text style={styles.selectionLabel}>Selected</Text>
            <Text style={styles.selectionTitle}>{selectedCopy.name}</Text>
            <Text style={styles.selectionDescription}>
              {selectedCopy.description}
            </Text>
          </View>
        )}

        <View style={styles.infoCard}>
          <Ionicons name="lock-closed-outline" size={18} color="#276EF1" />
          <Text style={styles.infoText}>
            You can add, remove, or change payment methods later from your
            account.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.skipButton}
          onPress={handleSkip}
          activeOpacity={0.8}
        >
          <Text style={styles.skipButtonText}>Skip for now</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.continueButton}
          onPress={handleContinue}
          activeOpacity={0.9}
        >
          <Text style={styles.continueButtonText}>
            {selectedMethod === "cash" ? "Finish setup" : "Continue"}
          </Text>
          <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  backgroundGlowTop: {
    position: "absolute",
    top: -120,
    right: -40,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "transparent",
  },
  backgroundGlowBottom: {
    position: "absolute",
    bottom: 80,
    left: -60,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "transparent",
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
  headerEyebrow: {
    color: "#6B7280",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 24,
  },
  heroCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "#000000",
    padding: 24,
    marginBottom: 24,
  },
  heroTitle: {
    color: "#000000",
    fontSize: 30,
    fontWeight: "800",
    lineHeight: 36,
    marginBottom: 10,
  },
  heroSubtitle: {
    color: "#6B7280",
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 18,
  },
  heroStats: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  heroPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#000000",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  heroPillText: {
    color: "#000000",
    fontSize: 12,
    fontWeight: "600",
  },
  sectionHeader: {
    marginBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    color: "#000000",
    fontSize: 18,
    fontWeight: "700",
  },
  sectionHint: {
    color: "#6B7280",
    fontSize: 13,
  },
  methodCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    borderWidth: 1.5,
    padding: 18,
    marginBottom: 14,
  },
  methodCardSelected: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 8,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  methodContent: {
    flex: 1,
  },
  methodTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 6,
  },
  methodName: {
    color: "#000000",
    fontSize: 17,
    fontWeight: "700",
  },
  recommendedBadge: {
    backgroundColor: "rgba(255, 215, 0, 0.16)",
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  recommendedBadgeText: {
    color: "#FFD700",
    fontSize: 11,
    fontWeight: "700",
  },
  methodDescription: {
    color: "#4B5563",
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  methodDetail: {
    color: "#6B7280",
    fontSize: 12,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  selectionCard: {
    backgroundColor: "rgba(39, 110, 241, 0.08)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#000000",
    padding: 18,
    marginTop: 4,
    marginBottom: 14,
  },
  selectionLabel: {
    color: "#276EF1",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.3,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  selectionTitle: {
    color: "#000000",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
  },
  selectionDescription: {
    color: "#4B5563",
    fontSize: 14,
    lineHeight: 21,
  },
  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#000000",
    padding: 16,
    marginTop: 4,
  },
  infoText: {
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
    backgroundColor: "#FFFFFF",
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
  continueButton: {
    height: 56,
    borderRadius: 18,
    backgroundColor: "#000000",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  continueButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
});
