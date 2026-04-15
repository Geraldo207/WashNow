import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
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
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

// Firebase imports
import { Timestamp } from "firebase/firestore";
import { Booking, getBookingById } from "../../services/firestore/bookings";

export default function BookingConfirmScreen() {
  const params = useLocalSearchParams<{
    bookingId: string;
    washPackage?: string;
    date?: string;
    time?: string;
    price?: string;
    bookingRef?: string;
    paymentMethod?: string;
  }>();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ── Animated values ──────────────────────────────
  const ring1Scale = useSharedValue(1);
  const ring1Opacity = useSharedValue(0.5);
  const ring2Scale = useSharedValue(1);
  const ring2Opacity = useSharedValue(0.7);

  useEffect(() => {
    // Fetch booking from Firestore
    fetchBooking();

    // Start animations
    ring1Scale.value = withRepeat(
      withSequence(
        withTiming(1.5, { duration: 1000 }),
        withTiming(1, { duration: 1000 }),
      ),
      -1,
      false,
    );
    ring1Opacity.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 1000 }),
        withTiming(0.5, { duration: 1000 }),
      ),
      -1,
      false,
    );

    ring2Scale.value = withDelay(
      300,
      withRepeat(
        withSequence(
          withTiming(1.3, { duration: 1000 }),
          withTiming(1, { duration: 1000 }),
        ),
        -1,
        false,
      ),
    );
    ring2Opacity.value = withDelay(
      300,
      withRepeat(
        withSequence(
          withTiming(0, { duration: 1000 }),
          withTiming(0.7, { duration: 1000 }),
        ),
        -1,
        false,
      ),
    );
  }, []);

  const fetchBooking = async () => {
    try {
      if (!params.bookingId) {
        setError("No booking ID found");
        setLoading(false);
        return;
      }

      const bookingData = await getBookingById(params.bookingId);

      if (bookingData) {
        setBooking(bookingData);
      } else {
        setError("Booking not found");
      }
    } catch (error) {
      console.error("Error fetching booking:", error);
      setError("Failed to load booking details");
    } finally {
      setLoading(false);
    }
  };

  // 🔥 FIX: Format Firestore Timestamp to readable date
  const formatDate = (dateTime: any) => {
    if (!dateTime) return "Date not set";

    // Handle Firestore Timestamp
    if (
      dateTime instanceof Timestamp ||
      (dateTime.seconds && dateTime.nanoseconds)
    ) {
      const date = dateTime.toDate();
      return date.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
    }

    // Handle Date object
    if (dateTime instanceof Date) {
      return dateTime.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
    }

    // Handle ISO string fallback
    if (typeof dateTime === "string") {
      return new Date(dateTime).toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
    }

    return "Date not set";
  };

  // 🔥 FIX: Format Firestore Timestamp to readable time
  const formatTime = (dateTime: any) => {
    if (!dateTime) return "Time not set";

    // Handle Firestore Timestamp
    if (
      dateTime instanceof Timestamp ||
      (dateTime.seconds && dateTime.nanoseconds)
    ) {
      const date = dateTime.toDate();
      return date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    }

    // Handle Date object
    if (dateTime instanceof Date) {
      return dateTime.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    }

    // Handle ISO string fallback
    if (typeof dateTime === "string") {
      return new Date(dateTime).toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    }

    return "Time not set";
  };

  const ring1Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring1Scale.value }],
    opacity: ring1Opacity.value,
  }));

  const ring2Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring2Scale.value }],
    opacity: ring2Opacity.value,
  }));

  // ── Handlers ─────────────────────────────────────
  const handleTrackTechnician = () => {
    router.push({
      pathname: "/trackwasher",
      params: {
        bookingId: booking?.id,
        bookingRef: booking?.bookingRef,
      },
    });
  };

  const handleCall = () => {
    Alert.alert(
      "Coming Soon",
      "Call feature will be available when a washer is assigned",
    );
  };

  const handleMessage = () => {
    router.push({
      pathname: "/messagethread",
      params: {
        washerName: "Kwame Appiah",
        bookingRef: booking?.bookingRef,
      },
    });
  };

  const handleBackToHome = () => {
    router.replace("/homescreen");
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#00D4FF" />
        <Text style={styles.loadingText}>Loading your booking...</Text>
      </View>
    );
  }

  if (error || !booking) {
    return (
      <View style={styles.loadingContainer}>
        <Ionicons name="alert-circle" size={64} color="#ef4444" />
        <Text style={styles.errorTitle}>Something went wrong</Text>
        <Text style={styles.errorText}>{error || "Booking not found"}</Text>
        <TouchableOpacity
          style={styles.errorButton}
          onPress={handleBackToHome}
          activeOpacity={0.8}
        >
          <Text style={styles.errorButtonText}>Back to Home</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Get booking details
  const bookingRef = booking.bookingRef;
  const packageName = booking.packageName;
  const date = formatDate(booking.dateTime);
  const time = formatTime(booking.dateTime);
  const total = booking.total;
  const paymentMethod = booking.paymentMethod || "Not selected";
  const location = booking.location?.address || "Location set";

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Close/X Button ── */}
        <TouchableOpacity
          style={styles.closeButton}
          onPress={handleBackToHome}
          activeOpacity={0.7}
        >
          <Ionicons name="close" size={24} color="#ffffff" />
        </TouchableOpacity>

        {/* ── Success Checkmark ── */}
        <Animated.View
          entering={FadeIn.duration(600).delay(200)}
          style={styles.checkmarkWrapper}
        >
          <Animated.View style={[styles.ring1, ring1Style]} />
          <Animated.View style={[styles.ring2, ring2Style]} />

          <View style={styles.checkCircle}>
            <Ionicons name="checkmark" size={48} color="#ffffff" />
          </View>
        </Animated.View>

        {/* ── Success Message ── */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(800)}
          style={styles.messageSection}
        >
          <Text style={styles.title}>You're Booked! 🎉</Text>
          <Text style={styles.subtitle}>
            Your technician will arrive{"\n"}
            <Text style={styles.subtitleBold}>
              {date} at {time}
            </Text>
          </Text>
        </Animated.View>

        {/* ── Booking Reference ── */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(1000)}
          style={styles.refSection}
        >
          <Text style={styles.refLabel}>Booking Reference</Text>
          <Text style={styles.refValue}>{bookingRef}</Text>
        </Animated.View>

        {/* ── Booking Details Card ── */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(1200)}
          style={styles.detailsCard}
        >
          <View style={styles.goldBorder} />

          <View style={styles.detailsContent}>
            {/* Package */}
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Package:</Text>
              <Text style={styles.detailValue}>{packageName}</Text>
            </View>

            {/* Date & Time */}
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Date & Time:</Text>
              <Text style={styles.detailValue}>
                {date} at {time}
              </Text>
            </View>

            {/* Location */}
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Location:</Text>
              <Text style={[styles.detailValue, styles.detailValueWrap]}>
                {location}
              </Text>
            </View>

            {/* Payment Method */}
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Payment:</Text>
              <Text style={styles.detailValue}>
                {paymentMethod === "cash"
                  ? "Pay at Bay"
                  : paymentMethod === "mobile-money"
                    ? "Mobile Money"
                    : "Card"}
              </Text>
            </View>

            {/* Divider */}
            <View style={styles.divider} />

            {/* Total */}
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Total Paid:</Text>
              <Text style={styles.priceValue}>GH₵ {total}</Text>
            </View>

            {/* Status */}
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Status:</Text>
              <Text style={[styles.statusValue, styles.statusPending]}>
                {booking.status === "pending"
                  ? "Waiting for confirmation"
                  : booking.status}
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* ── Action Buttons ── */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(1400)}
          style={styles.actionsSection}
        >
          {/* Track button */}
          <TouchableOpacity
            style={styles.trackButton}
            onPress={handleTrackTechnician}
            activeOpacity={0.8}
          >
            <Ionicons name="location" size={20} color="#ffffff" />
            <Text style={styles.trackButtonText}>Track Technician</Text>
          </TouchableOpacity>

          {/* Call & Message buttons */}
          <View style={styles.secondaryButtonsRow}>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={handleCall}
              activeOpacity={0.8}
            >
              <Ionicons name="call" size={16} color="#FFD700" />
              <Text style={styles.secondaryButtonText}>Call</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={handleMessage}
              activeOpacity={0.8}
            >
              <Ionicons name="chatbubble" size={16} color="#FFD700" />
              <Text style={styles.secondaryButtonText}>Message</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* Bottom padding */}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 16,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#000000",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    color: "#9ca3af",
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#ffffff",
    marginTop: 16,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 14,
    color: "#9ca3af",
    marginBottom: 24,
    textAlign: "center",
  },
  errorButton: {
    backgroundColor: "#00D4FF",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  errorButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#ffffff",
  },

  // Close Button
  closeButton: {
    position: "absolute",
    top: 16,
    right: 24,
    zIndex: 50,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },

  // Checkmark
  checkmarkWrapper: {
    position: "relative",
    width: 96,
    height: 96,
    alignSelf: "center",
    marginTop: 40,
    marginBottom: 32,
  },
  ring1: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 48,
    backgroundColor: "rgba(74, 222, 128, 0.3)",
  },
  ring2: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 48,
    backgroundColor: "rgba(74, 222, 128, 0.3)",
  },
  checkCircle: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 48,
    backgroundColor: "#4ade80",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#4ade80",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },

  // Message
  messageSection: {
    alignItems: "center",
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: "#9ca3af",
    textAlign: "center",
    lineHeight: 24,
  },
  subtitleBold: {
    fontWeight: "600",
    color: "#ffffff",
  },

  // Reference
  refSection: {
    alignItems: "center",
    marginBottom: 32,
  },
  refLabel: {
    fontSize: 13,
    color: "#6b7280",
    marginBottom: 4,
  },
  refValue: {
    fontSize: 20,
    fontWeight: "700",
    color: "#FFD700",
    fontFamily: "monospace",
    letterSpacing: 2,
  },

  // Details Card
  detailsCard: {
    position: "relative",
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    marginBottom: 24,
  },
  goldBorder: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 2,
    borderColor: "rgba(255, 215, 0, 0.3)",
    borderRadius: 24,
  },
  detailsContent: {
    padding: 24,
    gap: 16,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    flexWrap: "wrap",
  },
  detailLabel: {
    fontSize: 14,
    color: "#9ca3af",
    width: "35%",
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#ffffff",
    width: "60%",
    textAlign: "right",
  },
  detailValueWrap: {
    flex: 1,
    textAlign: "right",
    flexWrap: "wrap",
  },
  priceValue: {
    fontSize: 20,
    fontWeight: "700",
    color: "#FFD700",
  },
  divider: {
    height: 1,
    backgroundColor: "#374151",
    marginVertical: 8,
  },
  statusValue: {
    fontSize: 14,
    fontWeight: "600",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    overflow: "hidden",
  },
  statusPending: {
    backgroundColor: "rgba(255, 215, 0, 0.2)",
    color: "#FFD700",
  },

  // Actions
  actionsSection: {
    gap: 12,
    marginBottom: 24,
  },
  trackButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#00D4FF",
    paddingVertical: 16,
    borderRadius: 16,
    shadowColor: "#00D4FF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  trackButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
  },
  secondaryButtonsRow: {
    flexDirection: "row",
    gap: 12,
  },
  secondaryButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 2,
    borderColor: "#FFD700",
    backgroundColor: "rgba(255, 215, 0, 0.1)",
    paddingVertical: 12,
    borderRadius: 12,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFD700",
  },
});
