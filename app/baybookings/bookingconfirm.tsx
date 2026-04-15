import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Animated,
  Clipboard,
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Svg, { Path } from "react-native-svg";

const { width } = Dimensions.get("window");

export default function BaySuccessScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    bookingRef: string;
    date: string;
    time: string;
    bayName: string;
    washPackage: string;
    vehicleType?: string;
    paymentMethod: string;
    price: string;
  }>();

  const bookingCode = params.bookingRef || "";
  const date = params.date || "";
  const time = params.time || "";
  const bayName = params.bayName || "";
  const packageName = params.washPackage || "";
  const vehicleType = params.vehicleType || "";
  const paymentMethod = params.paymentMethod || "";
  const total = parseInt(params.price || "0");

  const [copied, setCopied] = useState(false);
  const checkmarkScale = new Animated.Value(0);
  const contentOpacity = new Animated.Value(0);

  const isPaid = paymentMethod !== "cash" && paymentMethod !== "pay-later";

  React.useEffect(() => {
    Animated.spring(checkmarkScale, {
      toValue: 1,
      tension: 50,
      friction: 7,
      delay: 200,
      useNativeDriver: true,
    }).start();

    Animated.timing(contentOpacity, {
      toValue: 1,
      duration: 800,
      delay: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleCopyCode = () => {
    Clipboard.setString(bookingCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.successContainer}>
          {/* Checkmark Circle */}
          <Animated.View
            style={[
              styles.checkmarkCircle,
              { transform: [{ scale: checkmarkScale }] },
            ]}
          >
            <Svg width={48} height={48} viewBox="0 0 24 24" fill="none">
              <Path
                d="M5 13l4 4L19 7"
                stroke="#ffffff"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Animated.View>

          {/* Success Text */}
          <Animated.View
            style={[styles.successTextContainer, { opacity: contentOpacity }]}
          >
            <Text style={styles.successTitle}>Slot Reserved! 🎉</Text>
            {!isPaid && (
              <Text style={styles.successSubtitle}>(Payment Pending)</Text>
            )}
          </Animated.View>

          {/* Booking Code */}
          <Animated.View
            style={[styles.bookingCodeContainer, { opacity: contentOpacity }]}
          >
            <Text style={styles.bookingCodeLabel}>Your booking code:</Text>
            <View style={styles.bookingCodeCard}>
              <Text style={styles.bookingCode}>{bookingCode}</Text>
              <TouchableOpacity
                style={styles.copyButton}
                onPress={handleCopyCode}
                activeOpacity={0.7}
              >
                {copied ? (
                  <>
                    <Ionicons name="checkmark" size={16} color="#22c55e" />
                    <Text style={styles.copyTextSuccess}>Copied!</Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="copy-outline" size={16} color="#6b7280" />
                    <Text style={styles.copyText}>Tap to copy</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </Animated.View>

          {/* Booking Details */}
          <Animated.View
            style={[styles.detailsContainer, { opacity: contentOpacity }]}
          >
            <View style={styles.detailRow}>
              <Text style={styles.detailIcon}>📅</Text>
              <Text style={styles.detailTextMain}>
                {date} at {time}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailIcon}>🏢</Text>
              <Text style={styles.detailText}>{bayName}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailIcon}>🧼</Text>
              <Text style={styles.detailText}>
                {packageName} ({vehicleType})
              </Text>
            </View>

            {!isPaid && (
              <View style={styles.paymentWarning}>
                <Text style={styles.detailIcon}>💵</Text>
                <Text style={styles.paymentWarningText}>
                  {paymentMethod === "cash"
                    ? `Cash Payment: GH₵${total}`
                    : `Payment Pending: GH₵${total}`}
                </Text>
              </View>
            )}
          </Animated.View>

          {/* Status Badge */}
          {!isPaid && (
            <Animated.View
              style={[styles.statusBadge, { opacity: contentOpacity }]}
            >
              <Text style={styles.statusBadgeText}>
                {paymentMethod === "cash"
                  ? `⚠️ Pay GH₵${total} when you arrive`
                  : "⏳ Complete payment before appointment"}
              </Text>
            </Animated.View>
          )}

          {/* Action Buttons */}
          <Animated.View
            style={[styles.buttonsContainer, { opacity: contentOpacity }]}
          >
            {/* Get Directions */}
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => {}}
              activeOpacity={0.8}
            >
              <Ionicons name="navigate" size={20} color="#ffffff" />
              <Text style={styles.primaryButtonText}>Get Directions</Text>
            </TouchableOpacity>

            {/* View Details */}
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => {}}
              activeOpacity={0.8}
            >
              <Ionicons
                name="document-text-outline"
                size={20}
                color="#000000"
              />
              <Text style={styles.secondaryButtonText}>
                View Booking Details
              </Text>
            </TouchableOpacity>

            {/* Back to Home */}
            <TouchableOpacity
              style={styles.tertiaryButton}
              onPress={() => router.push("/(tabs)")}
              activeOpacity={0.8}
            >
              <Ionicons name="home-outline" size={20} color="#6b7280" />
              <Text style={styles.tertiaryButtonText}>Back to Home</Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Receipt Note */}
          <Animated.Text
            style={[styles.receiptNote, { opacity: contentOpacity }]}
          >
            Receipt sent to your email & SMS
          </Animated.Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  successContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingTop: 100,
  },
  checkmarkCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "#22c55e",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
    shadowColor: "#22c55e",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  successTextContainer: {
    alignItems: "center",
    marginBottom: 32,
  },
  successTitle: {
    color: "#000000",
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 8,
    textAlign: "center",
  },
  successSubtitle: {
    color: "#6b7280",
    fontSize: 16,
  },
  bookingCodeContainer: {
    width: "100%",
    maxWidth: 400,
    marginBottom: 32,
  },
  bookingCodeLabel: {
    color: "#6b7280",
    fontSize: 14,
    textAlign: "center",
    marginBottom: 12,
  },
  bookingCodeCard: {
    backgroundColor: "#ffffff",
    borderWidth: 2,
    borderColor: "#0099FF",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    shadowColor: "#0099FF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
  bookingCode: {
    color: "#0099FF",
    fontSize: 32,
    fontWeight: "700",
    letterSpacing: 2,
    marginBottom: 8,
  },
  copyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 4,
  },
  copyText: {
    color: "#6b7280",
    fontSize: 13,
  },
  copyTextSuccess: {
    color: "#22c55e",
    fontSize: 13,
    fontWeight: "600",
  },
  detailsContainer: {
    width: "100%",
    maxWidth: 400,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 8,
  },
  detailIcon: {
    fontSize: 20,
  },
  detailTextMain: {
    color: "#000000",
    fontSize: 18,
    fontWeight: "600",
  },
  detailText: {
    color: "#6b7280",
    fontSize: 16,
  },
  paymentWarning: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#fef3c7",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginTop: 16,
  },
  paymentWarningText: {
    color: "#92400e",
    fontSize: 14,
    fontWeight: "600",
  },
  statusBadge: {
    backgroundColor: "#fef3c7",
    borderWidth: 2,
    borderColor: "#eab308",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 24,
  },
  statusBadgeText: {
    color: "#92400e",
    fontSize: 13,
    fontWeight: "600",
  },
  buttonsContainer: {
    width: "100%",
    maxWidth: 400,
    gap: 12,
  },
  primaryButton: {
    backgroundColor: "#0099FF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
    shadowColor: "#0099FF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  secondaryButton: {
    backgroundColor: "#ffffff",
    borderWidth: 2,
    borderColor: "#e5e7eb",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
  },
  secondaryButtonText: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "600",
  },
  tertiaryButton: {
    backgroundColor: "#ffffff",
    borderWidth: 2,
    borderColor: "#e5e7eb",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
  },
  tertiaryButtonText: {
    color: "#6b7280",
    fontSize: 16,
    fontWeight: "600",
  },
  receiptNote: {
    color: "#9ca3af",
    fontSize: 13,
    marginTop: 24,
    textAlign: "center",
  },
});
