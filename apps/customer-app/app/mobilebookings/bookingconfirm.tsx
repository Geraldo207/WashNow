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
  FadeInDown,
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

  useEffect(() => {
    // Fetch booking from Firestore
    fetchBooking();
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

  const getDate = (dateTime: any) => {
    if (!dateTime) return null;

    if (
      dateTime instanceof Timestamp ||
      (dateTime.seconds && dateTime.nanoseconds)
    ) {
      return dateTime.toDate();
    }

    if (dateTime instanceof Date) return dateTime;
    if (typeof dateTime === "string") return new Date(dateTime);

    return null;
  };

  const formatLongDate = (dateTime: any) => {
    const dateValue = getDate(dateTime);
    if (!dateValue || isNaN(dateValue.getTime())) return "Date not set";

    const today = new Date();
    const isToday = dateValue.toDateString() === today.toDateString();
    const formatted = dateValue.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });

    return isToday ? `Today, ${formatted}` : formatted;
  };

  const formatArrivalRange = (dateTime: any) => {
    const dateValue = getDate(dateTime);
    if (!dateValue || isNaN(dateValue.getTime())) return "Time not set";

    const endTime = new Date(dateValue.getTime() + 15 * 60 * 1000);
    return `${formatTime(dateValue)} - ${formatTime(endTime)}`;
  };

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
    const bookingId = booking?.id || booking?.bookingRef || "pending";

    router.push({
      pathname: "/chat",
      params: {
        chatId: `booking_${bookingId}`,
        bookingId,
        type: "washer",
        title: "Your Washer - Kwame",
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
        <ActivityIndicator size="large" color="#276EF1" />
        <Text style={styles.loadingText}>Loading your booking...</Text>
      </View>
    );
  }

  if (error || !booking) {
    return (
      <View style={styles.loadingContainer}>
        <Ionicons name="alert-circle" size={64} color="#EF4444" />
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

  const bookingAny = booking as Booking & {
    color?: string;
    washerName?: string;
    washerRating?: number;
    washerPhoto?: string;
    washerExperience?: string;
  };
  const bookingRef = booking.bookingRef;
  const packageName = booking.packageName;
  const fullDate = formatLongDate(booking.dateTime);
  const time = formatTime(booking.dateTime);
  const arrivalRange = formatArrivalRange(booking.dateTime);
  const total = Number(booking.total || 0).toFixed(2);
  const paymentMethod = booking.paymentMethod || "Not selected";
  const paymentLabel =
    paymentMethod === "cash"
      ? "Cash"
      : paymentMethod === "mobile-money"
        ? "Mobile Money"
        : paymentMethod === "card"
          ? "Card"
          : "Not selected";
  const location =
    booking.type === "mobile" ? booking.location?.address || "Location set" : "";
  const vehicleName = booking.vehicleName || "Vehicle";
  const vehicleColor = bookingAny.color || "Vehicle";
  const licensePlate = booking.licensePlate || "Plate not set";
  const technicianName = bookingAny.washerName || "Kofi Mensah";
  const technicianRating = bookingAny.washerRating || 4.9;
  const technicianExperience = bookingAny.washerExperience || "5+ years experience";

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          style={styles.closeButton}
          onPress={handleBackToHome}
          activeOpacity={0.7}
        >
          <Ionicons name="close" size={34} color="#000000" />
        </TouchableOpacity>

        <Animated.View entering={FadeInDown.duration(500)} style={styles.hero}>
          <View style={styles.confettiLayer}>
            <View style={[styles.confetti, styles.confettiOne]} />
            <View style={[styles.confetti, styles.confettiTwo]} />
            <View style={[styles.confetti, styles.confettiThree]} />
            <View style={[styles.confetti, styles.confettiFour]} />
            <View style={[styles.confetti, styles.confettiFive]} />
            <View style={[styles.confetti, styles.confettiSix]} />
          </View>
          <View style={styles.checkCircle}>
            <Ionicons name="checkmark" size={56} color="#FFFFFF" />
          </View>
          <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
            You're booked!
          </Text>
          <Text style={styles.subtitle} numberOfLines={1} adjustsFontSizeToFit>
            We've confirmed your booking.
          </Text>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(500).delay(100)}
          style={styles.bookingCard}
        >
          <View style={styles.bookingHeader}>
            <View style={styles.squareIcon}>
              <Ionicons name="calendar-outline" size={34} color="#000000" />
            </View>
            <View style={styles.bookingIdText}>
              <Text style={styles.cardLabel} numberOfLines={1}>
                Booking ID
              </Text>
              <Text
                style={styles.bookingId}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                {bookingRef}
              </Text>
            </View>
            <View style={styles.confirmedPill}>
              <Text style={styles.confirmedText}>CONFIRMED</Text>
            </View>
          </View>

          <View style={styles.cardDivider} />

          <View style={styles.timeLocationRow}>
            <View style={styles.infoColumn}>
              <Ionicons name="time-outline" size={34} color="#000000" />
              <View style={styles.infoCopy}>
                <Text
                  style={styles.infoTitle}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.72}
                >
                  {fullDate}
                </Text>
                <Text style={styles.infoSubtitle} numberOfLines={1}>
                  {time}
                </Text>
              </View>
            </View>
            <View style={styles.verticalDivider} />
            <View style={styles.infoColumn}>
              <Ionicons name="location-outline" size={36} color="#000000" />
              <View style={styles.infoCopy}>
                <Text style={styles.infoTitle} numberOfLines={1}>
                  Home Service
                </Text>
                <Text style={styles.infoSubtitle} numberOfLines={1}>
                  {location}
                </Text>
              </View>
            </View>
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(500).delay(180)}
          style={styles.technicianCard}
        >
          <View style={styles.technicianTopRow}>
            <View style={styles.technicianAvatar}>
              <Ionicons name="person" size={54} color="#000000" />
            </View>
            <View style={styles.technicianDetails}>
              <Text style={styles.cardLabel} numberOfLines={1}>
                Your Technician
              </Text>
              <View style={styles.technicianNameRow}>
                <Text
                  style={styles.technicianName}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.72}
                >
                  {technicianName}
                </Text>
                <Ionicons name="star" size={17} color="#000000" />
                <Text style={styles.ratingText}>{technicianRating}</Text>
              </View>
              <Text style={styles.infoSubtitle} numberOfLines={1}>
                {technicianExperience}
              </Text>
            </View>
            <View style={styles.assignedPill}>
              <Text style={styles.assignedText}>ASSIGNED</Text>
            </View>
          </View>

          <View style={styles.technicianActions}>
            <TouchableOpacity
              style={styles.technicianAction}
              onPress={handleCall}
              activeOpacity={0.8}
            >
              <View style={styles.circleActionIcon}>
                <Ionicons name="call-outline" size={28} color="#000000" />
              </View>
              <Text style={styles.actionLabel} numberOfLines={1}>
                Call
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.technicianAction}
              onPress={handleMessage}
              activeOpacity={0.8}
            >
              <View style={styles.circleActionIcon}>
                <Ionicons name="chatbox-outline" size={28} color="#000000" />
              </View>
              <Text style={styles.actionLabel} numberOfLines={1}>
                Message
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.technicianAction}
              onPress={handleTrackTechnician}
              activeOpacity={0.8}
            >
              <View style={styles.circleActionIcon}>
                <Ionicons name="navigate-outline" size={30} color="#000000" />
              </View>
              <Text style={styles.actionLabel} numberOfLines={2}>
                Track Technician
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(500).delay(260)}
          style={styles.summaryCard}
        >
          <Text style={styles.summaryTitle}>Booking Summary</Text>
          <View style={styles.vehicleRow}>
            <View style={styles.vehicleImage}>
              <Ionicons name="car-sport" size={58} color="#111111" />
            </View>
            <View style={styles.vehicleCopy}>
              <Text style={styles.vehicleName} numberOfLines={1}>
                {vehicleName}
              </Text>
              <Text style={styles.infoSubtitle} numberOfLines={1}>
                {vehicleColor}  •  {licensePlate}
              </Text>
              <Text style={styles.infoSubtitle} numberOfLines={1}>
                Service: {packageName}
              </Text>
            </View>
            <Text
              style={styles.totalText}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.72}
            >
              GHS {total}
            </Text>
          </View>

          <View style={styles.cardDivider} />

          <View style={styles.summaryLine}>
            <View style={styles.summaryLineLeft}>
              <Ionicons name="time-outline" size={26} color="#000000" />
              <Text style={styles.summaryLineText} numberOfLines={1}>
                Estimated arrival
              </Text>
            </View>
            <Text style={styles.summaryLineValue} numberOfLines={1}>
              {arrivalRange}
            </Text>
          </View>

          <View style={styles.summaryLine}>
            <View style={styles.summaryLineLeft}>
              <Ionicons name="shield-checkmark-outline" size={26} color="#000000" />
              <Text style={styles.summaryLineText} numberOfLines={1}>
                Payment method
              </Text>
            </View>
            <Text style={styles.summaryLineValue} numberOfLines={1}>
              {paymentLabel}
            </Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(500).delay(340)}>
          <TouchableOpacity
            style={styles.trackButton}
            onPress={handleTrackTechnician}
            activeOpacity={0.85}
          >
            <View style={styles.trackButtonCenter}>
              <Ionicons name="location-outline" size={34} color="#FFFFFF" />
              <Text
                style={styles.trackButtonText}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                Track Technician
              </Text>
            </View>
            <Ionicons name="arrow-forward" size={34} color="#FFFFFF" />
          </TouchableOpacity>
        </Animated.View>

        <View style={{ height: 32 }} />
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 24,
    paddingTop: 42,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    color: "#6B7280",
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000000",
    marginTop: 16,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 24,
    textAlign: "center",
  },
  errorButton: {
    backgroundColor: "#000000",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  errorButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  // Close Button
  closeButton: {
    position: "absolute",
    top: 42,
    left: 18,
    zIndex: 50,
    width: 44,
    height: 44,
    borderRadius: 22,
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
    backgroundColor: "rgba(0, 0, 0, 0.06)",
  },
  ring2: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 48,
    backgroundColor: "rgba(0, 0, 0, 0.06)",
  },
  checkCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 8,
    marginBottom: 20,
  },

  // Message
  messageSection: {
    alignItems: "center",
    marginBottom: 32,
  },
  title: {
    width: "100%",
    fontSize: 34,
    fontWeight: "800",
    color: "#000000",
    marginBottom: 10,
    textAlign: "center",
  },
  subtitle: {
    width: "100%",
    fontSize: 18,
    color: "#4B5563",
    textAlign: "center",
    lineHeight: 24,
  },
  subtitleBold: {
    fontWeight: "600",
    color: "#000000",
  },
  hero: {
    alignItems: "center",
    paddingTop: 28,
    marginBottom: 22,
  },
  confettiLayer: {
    position: "absolute",
    top: 18,
    alignSelf: "center",
    width: 230,
    height: 120,
  },
  confetti: {
    position: "absolute",
    width: 5,
    height: 18,
    borderRadius: 2,
    backgroundColor: "#000000",
  },
  confettiOne: {
    left: 34,
    top: 72,
    opacity: 0.4,
    transform: [{ rotate: "46deg" }],
  },
  confettiTwo: {
    left: 74,
    top: 38,
    height: 9,
    transform: [{ rotate: "42deg" }],
  },
  confettiThree: {
    left: 114,
    top: 18,
    transform: [{ rotate: "-38deg" }],
  },
  confettiFour: {
    right: 76,
    top: 18,
    opacity: 0.12,
    transform: [{ rotate: "38deg" }],
  },
  confettiFive: {
    right: 42,
    top: 62,
    height: 10,
    transform: [{ rotate: "-44deg" }],
  },
  confettiSix: {
    right: 14,
    top: 76,
    opacity: 0.28,
    transform: [{ rotate: "44deg" }],
  },
  bookingCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 16,
    marginBottom: 14,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  bookingHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  squareIcon: {
    width: 58,
    height: 58,
    borderRadius: 13,
    backgroundColor: "#F4F5F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  bookingIdText: {
    flex: 1,
    minWidth: 0,
  },
  cardLabel: {
    fontSize: 15,
    lineHeight: 20,
    color: "#4B5563",
    marginBottom: 5,
  },
  bookingId: {
    fontSize: 21,
    lineHeight: 27,
    fontWeight: "800",
    color: "#000000",
  },
  confirmedPill: {
    backgroundColor: "#F0F1F2",
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginLeft: 10,
  },
  confirmedText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#000000",
  },
  cardDivider: {
    height: 1,
    backgroundColor: "#E5E7EB",
    marginVertical: 16,
  },
  timeLocationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  infoColumn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minWidth: 0,
  },
  infoCopy: {
    flex: 1,
    minWidth: 0,
  },
  infoTitle: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: "700",
    color: "#000000",
  },
  infoSubtitle: {
    fontSize: 15,
    lineHeight: 21,
    color: "#5B606A",
  },
  verticalDivider: {
    width: 1,
    height: 54,
    backgroundColor: "#D8DADF",
    marginHorizontal: 4,
  },
  technicianCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 16,
    marginBottom: 14,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 3,
  },
  technicianTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    position: "relative",
  },
  technicianAvatar: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: "#EEF0F2",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  technicianDetails: {
    flex: 1,
    minWidth: 0,
    paddingRight: 84,
  },
  technicianNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  technicianName: {
    flexShrink: 1,
    fontSize: 25,
    lineHeight: 31,
    fontWeight: "800",
    color: "#000000",
  },
  ratingText: {
    fontSize: 16,
    color: "#000000",
  },
  assignedPill: {
    position: "absolute",
    right: 0,
    top: 0,
    backgroundColor: "#000000",
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  assignedText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  technicianActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 22,
    paddingHorizontal: 0,
  },
  technicianAction: {
    flex: 1,
    alignItems: "center",
    minWidth: 0,
  },
  circleActionIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1,
    borderColor: "#D8DADF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  actionLabel: {
    fontSize: 14,
    lineHeight: 18,
    color: "#000000",
    textAlign: "center",
  },
  summaryCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    padding: 16,
    marginBottom: 20,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 3,
  },
  summaryTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "800",
    color: "#000000",
    marginBottom: 18,
  },
  vehicleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  vehicleImage: {
    width: 92,
    height: 62,
    borderRadius: 12,
    backgroundColor: "#F1F2F3",
    alignItems: "center",
    justifyContent: "center",
  },
  vehicleCopy: {
    flex: 1,
    minWidth: 0,
  },
  vehicleName: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "800",
    color: "#000000",
  },
  totalText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "800",
    color: "#000000",
    textAlign: "right",
    minWidth: 78,
    maxWidth: 104,
  },
  summaryLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 15,
  },
  summaryLineLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  summaryLineText: {
    flex: 1,
    minWidth: 0,
    fontSize: 16,
    color: "#000000",
  },
  summaryLineValue: {
    flexShrink: 0,
    fontSize: 16,
    color: "#000000",
    textAlign: "right",
  },
  trackButtonCenter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    justifyContent: "center",
  },

  // Reference
  refSection: {
    alignItems: "center",
    marginBottom: 32,
  },
  refLabel: {
    fontSize: 13,
    color: "#6B7280",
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
    backgroundColor: "#FFFFFF",
    marginBottom: 24,
  },
  goldBorder: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 2,
    borderColor: "rgba(255, 215, 0, 0.16)",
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
    color: "#6B7280",
    width: "35%",
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000000",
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
    backgroundColor: "#000000",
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
    backgroundColor: "rgba(255, 215, 0, 0.16)",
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
    justifyContent: "space-between",
    backgroundColor: "#000000",
    minHeight: 72,
    paddingVertical: 18,
    paddingHorizontal: 22,
    borderRadius: 14,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 6,
  },
  trackButtonText: {
    flexShrink: 1,
    fontSize: 21,
    lineHeight: 26,
    fontWeight: "800",
    color: "#FFFFFF",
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
    backgroundColor: "rgba(255, 215, 0, 0.16)",
    paddingVertical: 12,
    borderRadius: 12,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFD700",
  },
});
