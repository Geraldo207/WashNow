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
import Animated, { FadeInDown } from "react-native-reanimated";

import { auth } from "../../config/firebase";
import { createBayBooking } from "../../services/firestore/bookings";

type PaymentMethod = "card" | "mobile-money";

const PAYMENT_METHODS: Array<{
  id: PaymentMethod;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
}> = [
  {
    id: "card",
    title: "Card Payment",
    subtitle: "Visa, Mastercard, Verve",
    icon: "card-outline",
  },
  {
    id: "mobile-money",
    title: "Mobile Money",
    subtitle: "MTN, Telecel, AirtelTigo",
    icon: "phone-portrait-outline",
  },
];

export default function BayConfirmPayScreen() {
  const params = useLocalSearchParams<{
    vehicleId?: string;
    vehicleType?: string;
    vehicleName?: string;
    vehicleColor?: string;
    licensePlate?: string;
    serviceType?: string;
    packageId?: string;
    packageDescription?: string;
    dateTime?: string;
    bayId?: string;
    bayName: string;
    washPackage: string;
    date: string;
    time: string;
    price: string;
    bookingRef: string;
    timeRemaining: string;
  }>();

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("card");
  const [timeRemaining, setTimeRemaining] = useState(
    parseInt(params.timeRemaining || "300", 10),
  );

  const price = parseInt(params.price || "0", 10);
  const serviceFee = 5;
  const total = price + serviceFee;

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

  const handleTimeExpired = () => {
    Alert.alert(
      "Time Expired",
      "Your bay hold has expired. Please select a bay again.",
      [{ text: "OK", onPress: () => router.push("/baybookings/bayselection") }],
    );
  };

  const handleConfirm = async () => {
    try {
      const user = auth.currentUser;
      if (!user) {
        Alert.alert("Error", "Please sign in to confirm this booking.");
        return;
      }

      if (!params.bayId?.trim()) {
        Alert.alert(
          "Incomplete Booking",
          "Bay selection is missing. Please go back and select a bay.",
        );
        return;
      }

      if (!params.packageId?.trim()) {
        Alert.alert(
          "Incomplete Booking",
          "Package selection is missing. Please go back and select a package.",
        );
        return;
      }

      const vehicleType = ["sedan", "suv", "truck", "motorcycle"].includes(
        params.vehicleType || "",
      )
        ? (params.vehicleType as "sedan" | "suv" | "truck" | "motorcycle")
        : "sedan";

      const bookingId = await createBayBooking({
        type: "bay",
        userId: user.uid,
        vehicleId: params.vehicleId || "",
        vehicleName: params.vehicleName || "",
        licensePlate: params.licensePlate || "",
        vehicleType,
        bayId: params.bayId,
        bayName: params.bayName,
        packageId: params.packageId,
        packageName: params.washPackage,
        packagePrice: price,
        bayFee: serviceFee,
        tax: 0,
        total,
        dateTime: params.dateTime ? new Date(params.dateTime) : new Date(),
        paymentMethod: "card",
        paymentStatus: "paid",
      });

      await AsyncStorage.removeItem("bayBookingData");

      router.push({
        pathname: "/baybookings/bookingconfirm",
        params: {
          bookingId,
          vehicleId: params.vehicleId || "",
          vehicleType: params.vehicleType || "",
          vehicleName: params.vehicleName || "",
          vehicleColor: params.vehicleColor || "",
          licensePlate: params.licensePlate || "",
          serviceType: params.serviceType || "bay",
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
      console.error("Error confirming bay booking:", error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      Alert.alert(
        "Booking Failed",
        `We couldn't create your bay booking. ${errorMessage}\n\nPlease check your connection and try again.`,
      );
    }
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(Math.max(0, seconds) / 60)
      .toString()
      .padStart(2, "0");
    const secs = (Math.max(0, seconds) % 60).toString().padStart(2, "0");
    return `${mins}:${secs}`;
  };

  return (
    <View style={styles.container}>
      <Animated.View entering={FadeInDown.duration(360)} style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.72}
        >
          <Ionicons name="chevron-back" size={30} color="#000000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Confirm & Pay</Text>
        <View style={styles.headerSpacer} />
      </Animated.View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.timerCard}>
          <View style={styles.timerIcon}>
            <Ionicons name="time-outline" size={25} color="#FFFFFF" />
          </View>
          <View style={styles.timerCopy}>
            <Text style={styles.timerTitle}>Slot reserved</Text>
            <Text style={styles.timerSubtitle}>Complete payment to keep it</Text>
          </View>
          <View style={styles.timerValueWrap}>
            <Text style={styles.timerValue}>{formatTimer(timeRemaining)}</Text>
          </View>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.sectionTitle}>Booking Summary</Text>
            <TouchableOpacity
              style={styles.inlineAction}
              onPress={() => router.back()}
              activeOpacity={0.72}
            >
              <Text style={styles.inlineActionText}>Change</Text>
              <Ionicons name="chevron-forward" size={24} color="#000000" />
            </TouchableOpacity>
          </View>

          <SummaryRow
            icon="business-outline"
            label="Bay"
            title={params.bayName || "Bay"}
            subtitle="East Legon"
          />
          <SummaryRow
            icon="calendar-outline"
            label="Date & Time"
            title={params.date || "Date not set"}
            subtitle={params.time || "Time not set"}
          />
          <SummaryRow
            icon="car-sport-outline"
            label="Vehicle"
            title={params.vehicleName || "Vehicle"}
            subtitle={params.licensePlate || ""}
          />
          <SummaryRow
            icon="water-outline"
            label="Package"
            title={params.washPackage || "Wash package"}
            subtitle={params.packageDescription || ""}
            actionText="View details"
            isLast
          />
        </View>

        <Text style={styles.blockTitle}>Payment Method</Text>
        <View style={styles.methodCard}>
          {PAYMENT_METHODS.map((method, index) => {
            const selected = selectedMethod === method.id;
            return (
              <TouchableOpacity
                key={method.id}
                style={styles.methodRow}
                onPress={() => setSelectedMethod(method.id)}
                activeOpacity={0.76}
              >
                <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
                  {selected && <View style={styles.radioInner} />}
                </View>
                <View style={styles.methodIcon}>
                  <Ionicons name={method.icon} size={27} color="#000000" />
                </View>
                <View style={styles.methodCopy}>
                  <Text style={styles.methodTitle}>{method.title}</Text>
                  <Text style={styles.methodSubtitle}>{method.subtitle}</Text>
                </View>
                <Ionicons name="chevron-forward" size={26} color="#000000" />
                {index < PAYMENT_METHODS.length - 1 && <View style={styles.methodDivider} />}
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.blockTitle}>Price Breakdown</Text>
        <View style={styles.priceCard}>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>{params.washPackage || "Wash package"}</Text>
            <Text style={styles.priceValue}>GHS {price.toFixed(2)}</Text>
          </View>
          <View style={styles.priceRow}>
            <View style={styles.priceLabelWithIcon}>
              <Text style={styles.priceLabel}>Service Fee</Text>
              <Ionicons name="information-circle-outline" size={18} color="#000000" />
            </View>
            <Text style={styles.priceValue}>GHS {serviceFee.toFixed(2)}</Text>
          </View>
          <View style={styles.totalDivider} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalValue}>GHS {total.toFixed(2)}</Text>
          </View>
        </View>

        <View style={styles.footerSpace} />
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.confirmButton}
          onPress={handleConfirm}
          activeOpacity={0.84}
        >
          <Ionicons name="lock-closed" size={22} color="#FFFFFF" />
          <Text style={styles.confirmButtonText}>
            Confirm & Pay&nbsp;&nbsp; GHS {total.toFixed(2)}
          </Text>
        </TouchableOpacity>
        <View style={styles.secureRow}>
          <Ionicons name="lock-closed" size={16} color="#000000" />
          <Text style={styles.secureText}>100% Secure Payment</Text>
        </View>
      </View>
    </View>
  );
}

function SummaryRow({
  icon,
  label,
  title,
  subtitle,
  actionText,
  isLast,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  title: string;
  subtitle?: string;
  actionText?: string;
  isLast?: boolean;
}) {
  return (
    <View style={[styles.summaryRow, !isLast && styles.summaryRowBorder]}>
      <View style={styles.summaryIcon}>
        <Ionicons name={icon} size={24} color="#000000" />
      </View>
      <View style={styles.summaryCopy}>
        <Text style={styles.summaryLabel}>{label}</Text>
        <Text style={styles.summaryTitle} numberOfLines={1} ellipsizeMode="tail">
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.summarySubtitle} numberOfLines={1} ellipsizeMode="tail">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {actionText && (
        <View style={styles.rowAction}>
          <Text style={styles.rowActionText}>{actionText}</Text>
          <Ionicons name="chevron-forward" size={24} color="#000000" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    paddingHorizontal: 26,
    paddingTop: 44,
    paddingBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 25,
    lineHeight: 31,
    fontWeight: "900",
    color: "#000000",
  },
  headerSpacer: {
    width: 42,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  timerCard: {
    minHeight: 82,
    borderRadius: 12,
    backgroundColor: "#000000",
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  timerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  timerCopy: {
    flex: 1,
    minWidth: 0,
  },
  timerTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "900",
  },
  timerSubtitle: {
    marginTop: 4,
    color: "#FFFFFF",
    fontSize: 13,
    lineHeight: 17,
  },
  timerValueWrap: {
    alignItems: "center",
    minWidth: 76,
  },
  timerValue: {
    color: "#FFFFFF",
    fontSize: 30,
    lineHeight: 35,
    fontWeight: "900",
  },
  summaryCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#D9D9D9",
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 22,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 19,
    lineHeight: 24,
    fontWeight: "900",
    color: "#000000",
  },
  inlineAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  inlineActionText: {
    color: "#000000",
    fontSize: 15,
  },
  summaryRow: {
    minHeight: 66,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 10,
  },
  summaryRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "#E2E2E2",
  },
  summaryIcon: {
    width: 42,
    height: 42,
    borderRadius: 9,
    backgroundColor: "#F1F1F1",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 3,
  },
  summaryCopy: {
    flex: 1,
    minWidth: 0,
    paddingRight: 8,
  },
  summaryLabel: {
    color: "#4B5563",
    fontSize: 12,
    marginBottom: 2,
  },
  summaryTitle: {
    color: "#000000",
    fontSize: 16,
    lineHeight: 20,
    fontWeight: "900",
  },
  summarySubtitle: {
    marginTop: 2,
    color: "#4B5563",
    fontSize: 13,
    lineHeight: 17,
  },
  rowAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "center",
    flexShrink: 0,
  },
  rowActionText: {
    color: "#000000",
    fontSize: 13,
  },
  blockTitle: {
    color: "#000000",
    fontSize: 20,
    lineHeight: 25,
    fontWeight: "900",
    marginBottom: 12,
    marginLeft: 10,
  },
  methodCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#D9D9D9",
    paddingHorizontal: 16,
    marginBottom: 22,
    overflow: "hidden",
  },
  methodRow: {
    minHeight: 74,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
  },
  methodDivider: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 1,
    backgroundColor: "#E2E2E2",
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: "#9CA3AF",
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuterSelected: {
    borderColor: "#000000",
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#000000",
  },
  methodIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: "#F1F1F1",
    alignItems: "center",
    justifyContent: "center",
  },
  methodCopy: {
    flex: 1,
    minWidth: 0,
  },
  methodTitle: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "900",
  },
  methodSubtitle: {
    marginTop: 4,
    color: "#000000",
    fontSize: 13,
  },
  priceCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#D9D9D9",
    padding: 16,
  },
  priceRow: {
    minHeight: 32,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
  },
  priceLabelWithIcon: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  priceLabel: {
    color: "#000000",
    fontSize: 15,
  },
  priceValue: {
    color: "#000000",
    fontSize: 15,
  },
  totalDivider: {
    height: 1,
    backgroundColor: "#E2E2E2",
    marginTop: 12,
    marginBottom: 14,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
  },
  totalLabel: {
    color: "#000000",
    fontSize: 17,
    fontWeight: "900",
  },
  totalValue: {
    color: "#000000",
    fontSize: 21,
    fontWeight: "900",
  },
  footerSpace: {
    height: 126,
  },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 18,
    backgroundColor: "#FFFFFF",
  },
  confirmButton: {
    minHeight: 58,
    borderRadius: 12,
    backgroundColor: "#000000",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  confirmButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "900",
  },
  secureRow: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  secureText: {
    color: "#4B5563",
    fontSize: 14,
  },
});
