import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

export default function BayReviewScreen() {
  const [bookingData, setBookingData] = useState<any>({});
  const [timeRemaining, setTimeRemaining] = useState(600); // 10 minutes in seconds

  // ── Load booking data on mount ───────────────────
  useEffect(() => {
    loadBookingData();
  }, []);

  const loadBookingData = async () => {
    try {
      const data = await AsyncStorage.getItem("bayBookingData");
      if (data) {
        setBookingData(JSON.parse(data));
      }
    } catch (error) {
      console.error("Error loading booking data:", error);
    }
  };

  // ── Countdown timer ──────────────────────────────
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
    // Release the bay hold when going back
    Alert.alert(
      "Cancel Booking?",
      "Going back will release your bay reservation.",
      [
        { text: "Stay", style: "cancel" },
        {
          text: "Go Back",
          style: "destructive",
          onPress: () => router.back(),
        },
      ],
    );
  };

  const handleTimeExpired = () => {
    Alert.alert(
      "Time Expired",
      "Your bay hold has expired. The bay may no longer be available.",
      [
        {
          text: "OK",
          onPress: () => router.push("/baybookings/bayselection"),
        },
      ],
    );
  };

  const handleReserve = async () => {
    try {
      // Generate booking reference
      const bookingRef = `WN-BAY-${Math.floor(10000 + Math.random() * 90000)}`;

      // Update booking data
      const updatedData = {
        ...bookingData,
        bookingRef,
      };

      await AsyncStorage.setItem("bayBookingData", JSON.stringify(updatedData));

      // Navigate to payment screen
      router.push({
        pathname: "/baybookings/confirmandpay",
        params: {
          bayName: bookingData.bayName || "Bay 3",
          washPackage: bookingData.washPackage || "Standard Wash",
          date: bookingData.date || "",
          time: bookingData.time || "",
          price: (bookingData.price || 0).toString(),
          bookingRef,
          timeRemaining: timeRemaining.toString(),
        },
      });
    } catch (error) {
      console.error("Error reserving bay:", error);
    }
  };

  // ── Format timer ─────────────────────────────────
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // ── Computed values ──────────────────────────────
  const {
    bayName = "Bay 3",
    distance = 2.5,
    driveTime = 8,
    vehicleType = "sedan",
    washPackage = "Standard Wash",
    packageDescription = "Exterior & Interior Clean",
    date = "Thu 13 Feb",
    time = "10:00 AM",
    price = 40,
  } = bookingData;

  const isTimeLow = timeRemaining < 120; // Less than 2 minutes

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
        <Text style={styles.headerTitle}>Review Your Booking</Text>
      </Animated.View>

      {/* ── Timer Banner ── */}
      <Animated.View
        entering={FadeIn.duration(600).delay(100)}
        style={[styles.timerBanner, isTimeLow && styles.timerBannerUrgent]}
      >
        <Ionicons
          name="time-outline"
          size={20}
          color={isTimeLow ? "#ef4444" : "#0099FF"}
        />
        <Text style={[styles.timerText, isTimeLow && styles.timerTextUrgent]}>
          Bay held for {formatTime(timeRemaining)} remaining
        </Text>
      </Animated.View>

      {/* ── Scrollable Content ── */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Bay Details Card ── */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(100)}
          style={styles.card}
        >
          <View style={styles.cardBg} />
          <View style={styles.cardBorder} />

          <View style={styles.cardContent}>
            <View style={styles.cardRow}>
              <View style={styles.iconWrapper}>
                <Ionicons name="location" size={20} color="#0099FF" />
              </View>
              <View style={styles.cardInfo}>
                <Text style={styles.cardLabel}>Bay Details:</Text>
                <Text style={styles.cardValue}>{bayName}</Text>
                <Text style={styles.cardSubtext}>
                  {distance} km away • {driveTime} mins drive
                </Text>
              </View>
            </View>
          </View>
        </Animated.View>

        {/* ── Vehicle Card ── */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(200)}
          style={styles.card}
        >
          <View style={styles.cardBg} />
          <View style={styles.cardBorder} />

          <View style={styles.cardContent}>
            <View style={styles.cardRow}>
              <View style={styles.iconWrapper}>
                <Ionicons name="car-sport" size={20} color="#0099FF" />
              </View>
              <View style={styles.cardInfo}>
                <Text style={styles.cardLabel}>Vehicle:</Text>
                <Text style={[styles.cardValue, styles.capitalize]}>
                  {vehicleType}
                </Text>
              </View>
            </View>
          </View>
        </Animated.View>

        {/* ── Package Card ── */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(300)}
          style={styles.card}
        >
          <View style={styles.cardBg} />
          <View style={styles.cardBorder} />

          <View style={styles.cardContent}>
            <View style={styles.cardRow}>
              <View style={styles.iconWrapper}>
                <Ionicons name="sparkles" size={20} color="#0099FF" />
              </View>
              <View style={styles.cardInfo}>
                <Text style={styles.cardLabel}>Package:</Text>
                <Text style={styles.cardValue}>{washPackage}</Text>
                <Text style={styles.cardSubtext}>({packageDescription})</Text>
              </View>
            </View>
          </View>
        </Animated.View>

        {/* ── Date & Time Card ── */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(400)}
          style={styles.card}
        >
          <View style={styles.cardBg} />
          <View style={styles.cardBorder} />

          <View style={styles.cardContent}>
            <View style={styles.cardRow}>
              <View style={styles.iconWrapper}>
                <Ionicons name="calendar" size={20} color="#0099FF" />
              </View>
              <View style={styles.cardInfo}>
                <Text style={styles.cardLabel}>Date & Time:</Text>
                <Text style={styles.cardValue}>
                  {date} at {time}
                </Text>
                <Text style={styles.cardSubtext}>
                  (Bay currently held for you)
                </Text>
              </View>
            </View>
          </View>
        </Animated.View>

        {/* ── Total Card ── */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(500)}
          style={styles.totalCard}
        >
          <View style={styles.totalCardBg} />
          <View style={styles.totalCardBorder} />

          <View style={styles.cardContent}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total:</Text>
              <Text style={styles.totalValue}>GH₵ {price}</Text>
            </View>
          </View>
        </Animated.View>

        {/* Bottom padding */}
        <View style={{ height: 120 }} />
      </ScrollView>

      {/* ── Reserve Button (Fixed at bottom) ── */}
      <Animated.View
        entering={FadeInDown.duration(600).delay(600)}
        style={styles.reserveWrapper}
      >
        <View style={styles.reserveGradient} />

        <TouchableOpacity
          style={styles.reserveButton}
          onPress={handleReserve}
          activeOpacity={0.8}
        >
          <Text style={styles.reserveButtonText}>Reserve Selected Time</Text>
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
    paddingVertical: 12,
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
    fontSize: 14,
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
    paddingTop: 16,
  },

  // Card Base
  card: {
    position: "relative",
    borderRadius: 24,
    overflow: "hidden",
    marginBottom: 16,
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
  },
  cardRow: {
    flexDirection: "row",
    gap: 12,
  },
  iconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(0, 153, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardInfo: {
    flex: 1,
  },
  cardLabel: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000000",
    marginBottom: 4,
  },
  cardValue: {
    fontSize: 15,
    fontWeight: "600",
    color: "#000000",
    marginBottom: 2,
  },
  cardSubtext: {
    fontSize: 13,
    color: "#6b7280",
  },
  capitalize: {
    textTransform: "capitalize",
  },

  // Total Card
  totalCard: {
    position: "relative",
    borderRadius: 24,
    overflow: "hidden",
    marginBottom: 16,
  },
  totalCardBg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 153, 255, 0.1)",
  },
  totalCardBorder: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 2,
    borderColor: "#0099FF",
    borderRadius: 24,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000000",
  },
  totalValue: {
    fontSize: 28,
    fontWeight: "700",
    color: "#0099FF",
  },

  // Reserve Button
  reserveWrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingVertical: 24,
    backgroundColor: "#ffffff",
  },
  reserveGradient: {
    position: "absolute",
    top: -50,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: "#ffffff",
    opacity: 0.95,
  },
  reserveButton: {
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
  reserveButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
  },
});
