import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Animated, {
    FadeIn,
    FadeInDown,
    FadeInUp,
} from "react-native-reanimated";

// ── Payment Methods Data ──────────────────────────────
const PAYMENT_METHODS = [
  {
    id: "mobile-money",
    label: "Mobile Money - Pay Now",
    icon: "phone-portrait" as const,
    description: "Pay via MTN, Vodafone, or AirtelTigo",
  },
  {
    id: "card",
    label: "Credit/Debit Card - Pay Now",
    icon: "card" as const,
    description: "Pay with Visa, Mastercard, or Verve",
  },
  {
    id: "cash",
    label: "Pay at Bay (Cash)",
    icon: "cash" as const,
    description: "Pay when you arrive at the bay",
  },
  {
    id: "pay-later",
    label: "Reserve Now, Pay Later",
    icon: "wallet" as const,
    description: "Complete payment anytime before appointment",
  },
];

export default function BayConfirmPayScreen() {
  const params = useLocalSearchParams<{
    bayName: string;
    washPackage: string;
    date: string;
    time: string;
    price: string;
    bookingRef: string;
    timeRemaining: string;
  }>();

  const [selectedMethod, setSelectedMethod] = useState("mobile-money");
  const [timeRemaining, setTimeRemaining] = useState(
    parseInt(params.timeRemaining || "600"),
  );

  const price = parseInt(params.price || "40");
  const serviceFee = 5;
  const total = price + serviceFee;

  // ── Countdown timer (continues from review) ─────────
  useEffect(() => {
    const interval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleTimeExpired();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // ── Handlers ─────────────────────────────────────
  const handleBack = () => {
    router.back();
  };

  const handleTimeExpired = () => {
    Alert.alert(
      "Time Expired",
      "Your bay hold has expired. Please select a bay again.",
      [
        {
          text: "OK",
          onPress: () => router.push("/baybookings/bayselection"),
        },
      ],
    );
  };

  const handleConfirm = async () => {
    try {
      // Clear bay booking data
      await AsyncStorage.removeItem("bayBookingData");

      // Navigate to booking confirmation
      router.push({
        pathname: "/baybookings/bookingconfirm",
        params: {
          washPackage: params.washPackage,
          date: params.date,
          time: params.time,
          price: total.toString(),
          bookingRef: params.bookingRef,
          bayName: params.bayName,
          paymentMethod: selectedMethod,
        },
      });
    } catch (error) {
      console.error("Error confirming booking:", error);
    }
  };

  // ── Format timer ─────────────────────────────────
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const isTimeLow = timeRemaining < 120;

  // ── Render ────────────────────────────────────────
  return (
    <View style={styles.container}>
      {/* ── Header ── */}
      <Animated.View entering={FadeInDown.duration(600)} style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBack}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color="#000000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Confirm & Pay</Text>
      </Animated.View>

      {/* ── Timer Banner ── */}
      <Animated.View
        entering={FadeIn.duration(600).delay(100)}
        style={[styles.timerBanner, isTimeLow && styles.timerBannerUrgent]}
      >
        <Ionicons
          name="time-outline"
          size={18}
          color={isTimeLow ? "#ef4444" : "#0099FF"}
        />
        <Text style={[styles.timerText, isTimeLow && styles.timerTextUrgent]}>
          Complete payment in {formatTime(timeRemaining)}
        </Text>
      </Animated.View>

      {/* ── Scrollable Content ── */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Confirmed Badge ── */}
        <Animated.View
          entering={FadeIn.duration(600).delay(100)}
          style={styles.confirmedBadge}
        >
          <View style={styles.confirmedBadgeInner}>
            <Ionicons name="checkmark" size={20} color="#16a34a" />
            <Text style={styles.confirmedBadgeText}>Time Slot Confirmed!</Text>
          </View>
        </Animated.View>

        {/* ── Payment Summary Card ── */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(200)}
          style={styles.summaryCard}
        >
          <View style={styles.cardBg} />
          <View style={styles.cardBorder} />

          <View style={styles.cardContent}>
            <Text style={styles.summaryTitle}>💰 Payment Summary:</Text>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                {params.washPackage} ({params.bayName})
              </Text>
              <Text style={styles.summaryValue}>GH₵ {price}</Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Service Fee</Text>
              <Text style={styles.summaryValue}>GH₵ {serviceFee}</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>GH₵ {total}</Text>
            </View>
          </View>
        </Animated.View>

        {/* ── Payment Methods ── */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(300)}
          style={styles.paymentSection}
        >
          <Text style={styles.sectionTitle}>How would you like to pay?</Text>

          <View style={styles.methodsList}>
            {PAYMENT_METHODS.map((method, index) => (
              <Animated.View
                key={method.id}
                entering={FadeInUp.duration(400).delay(400 + index * 100)}
              >
                <TouchableOpacity
                  style={[
                    styles.methodCard,
                    selectedMethod === method.id && styles.methodCardSelected,
                  ]}
                  onPress={() => setSelectedMethod(method.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.methodRow}>
                    <View
                      style={[
                        styles.methodIcon,
                        selectedMethod === method.id &&
                          styles.methodIconSelected,
                      ]}
                    >
                      <Ionicons
                        name={method.icon}
                        size={24}
                        color={
                          selectedMethod === method.id ? "#0099FF" : "#6b7280"
                        }
                      />
                    </View>

                    <View style={styles.methodInfo}>
                      <View style={styles.methodTitleRow}>
                        <View
                          style={[
                            styles.radioOuter,
                            selectedMethod === method.id &&
                              styles.radioOuterSelected,
                          ]}
                        >
                          {selectedMethod === method.id && (
                            <View style={styles.radioInner} />
                          )}
                        </View>
                        <Text style={styles.methodLabel}>{method.label}</Text>
                      </View>
                      <Text style={styles.methodDescription}>
                        {method.description}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </Animated.View>
            ))}
          </View>
        </Animated.View>

        {/* ── Cash Warning ── */}
        {selectedMethod === "cash" && (
          <Animated.View
            entering={FadeIn.duration(400)}
            style={styles.warningCard}
          >
            <Text style={styles.warningTitle}>⚠️ Important:</Text>
            <View style={styles.warningList}>
              <Text style={styles.warningItem}>
                • Only 1 "Pay at Bay" booking allowed at a time
              </Text>
              <Text style={styles.warningItem}>
                • Bring exact change: GH₵ {total}
              </Text>
              <Text style={styles.warningItem}>• No-show fee: GH₵20</Text>
            </View>
          </Animated.View>
        )}

        {/* Bottom padding */}
        <View style={{ height: 120 }} />
      </ScrollView>

      {/* ── Confirm Button (Fixed at bottom) ── */}
      <Animated.View
        entering={FadeInDown.duration(600).delay(700)}
        style={styles.confirmWrapper}
      >
        <View style={styles.confirmGradient} />

        <TouchableOpacity
          style={styles.confirmButton}
          onPress={handleConfirm}
          activeOpacity={0.8}
        >
          <Text style={styles.confirmButtonText}>
            {selectedMethod === "cash" || selectedMethod === "pay-later"
              ? "Confirm Reservation"
              : `Confirm & Pay GH₵ ${total}`}
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 16,
    gap: 16,
    backgroundColor: "#ffffff",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0, 0, 0, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#000000",
  },

  // Timer Banner
  timerBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 24,
    backgroundColor: "rgba(0, 153, 255, 0.1)",
    borderBottomWidth: 2,
    borderBottomColor: "rgba(0, 153, 255, 0.2)",
  },
  timerBannerUrgent: {
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    borderBottomColor: "rgba(239, 68, 68, 0.2)",
  },
  timerText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0099FF",
  },
  timerTextUrgent: {
    color: "#ef4444",
  },

  // Scroll
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 24,
  },

  // Confirmed Badge
  confirmedBadge: {
    alignItems: "center",
    marginBottom: 24,
  },
  confirmedBadgeInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#dcfce7",
    borderWidth: 2,
    borderColor: "#16a34a",
  },
  confirmedBadgeText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#15803d",
  },

  // Summary Card
  summaryCard: {
    position: "relative",
    borderRadius: 24,
    overflow: "hidden",
    marginBottom: 24,
  },
  cardBg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(255, 255, 255, 0.6)",
  },
  cardBorder: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 2,
    borderColor: "#e5e7eb",
    borderRadius: 24,
  },
  cardContent: {
    padding: 24,
    gap: 12,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000000",
    marginBottom: 8,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: {
    fontSize: 15,
    color: "#6b7280",
    flex: 1,
  },
  summaryValue: {
    fontSize: 15,
    fontWeight: "600",
    color: "#000000",
  },
  divider: {
    height: 2,
    backgroundColor: "#e5e7eb",
    marginVertical: 8,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000000",
  },
  totalValue: {
    fontSize: 24,
    fontWeight: "700",
    color: "#0099FF",
  },

  // Payment Methods
  paymentSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000000",
    marginBottom: 16,
  },
  methodsList: {
    gap: 12,
  },
  methodCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#e5e7eb",
    backgroundColor: "#ffffff",
  },
  methodCardSelected: {
    borderColor: "#0099FF",
    backgroundColor: "rgba(0, 153, 255, 0.1)",
  },
  methodRow: {
    flexDirection: "row",
    gap: 12,
  },
  methodIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
  },
  methodIconSelected: {
    backgroundColor: "rgba(0, 153, 255, 0.2)",
  },
  methodInfo: {
    flex: 1,
  },
  methodTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#9ca3af",
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuterSelected: {
    borderColor: "#0099FF",
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#0099FF",
  },
  methodLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#000000",
  },
  methodDescription: {
    fontSize: 13,
    color: "#6b7280",
    marginLeft: 28,
  },

  // Warning Card
  warningCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#fef3c7",
    borderWidth: 2,
    borderColor: "#fbbf24",
    marginBottom: 24,
  },
  warningTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#92400e",
    marginBottom: 8,
  },
  warningList: {
    gap: 4,
  },
  warningItem: {
    fontSize: 13,
    color: "#78350f",
    lineHeight: 20,
  },

  // Confirm Button
  confirmWrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingVertical: 24,
    backgroundColor: "#ffffff",
  },
  confirmGradient: {
    position: "absolute",
    top: -50,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: "#ffffff",
    opacity: 0.95,
  },
  confirmButton: {
    backgroundColor: "#0099FF",
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
    shadowColor: "#0099FF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
  },
});
