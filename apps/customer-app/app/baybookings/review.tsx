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
    if (timeRemaining <= 0) return;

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
          vehicleId: bookingData.vehicleId || "",
          vehicleType: bookingData.vehicleType || "",
          vehicleName: bookingData.vehicleName || "",
          vehicleColor: bookingData.vehicleColor || "",
          licensePlate: bookingData.licensePlate || "",
          serviceType: bookingData.serviceType || "bay",
          packageId: bookingData.packageId || "",
          packageDescription: bookingData.packageDescription || "",
          dateTime: bookingData.dateTime || "",
          bayId: bookingData.bayId || "",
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

  const handleChooseAnotherTime = () => {
    router.push({
      pathname: "/baybookings/dateandtime",
      params: {
        ...bookingData,
      },
    });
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
    vehicleName = "Selected vehicle",
    licensePlate = "",
    washPackage = "Standard Wash",
    packageDescription = "Exterior & Interior Clean",
    date = "Thu 13 Feb",
    time = "10:00 AM",
    price = 40,
    paymentMethod = "Select on next screen",
  } = bookingData;

  const packagePrice = Number(price) || 0;
  const platformFee = 5;
  const total = packagePrice + platformFee;
  const isExpired = timeRemaining <= 0;
  const isTimeLow = timeRemaining > 0 && timeRemaining < 120; // Less than 2 minutes
  const vehicleSummary =
    vehicleName && vehicleName !== "Selected vehicle"
      ? `${vehicleName}${licensePlate ? ` • ${licensePlate}` : ""}`
      : `${vehicleType}${licensePlate ? ` • ${licensePlate}` : ""}`;

  // ── Render ────────────────────────────────────────
  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.duration(420)} style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={handleBack}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={30} color="#000000" />
          </TouchableOpacity>
          <View style={styles.headerCopy}>
            <Text style={styles.headerTitle}>Review your booking</Text>
            <Text style={styles.headerSubtitle}>
              Please confirm your booking details before continuing.
            </Text>
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeIn.duration(420).delay(80)}
          style={[styles.holdPill, isTimeLow && styles.holdPillUrgent]}
        >
          <Ionicons name="timer-outline" size={15} color="#000000" />
          <Text style={styles.holdText}>
            {isExpired
              ? "This slot expired"
              : `Slot held for ${formatTime(timeRemaining)}`}
          </Text>
          {isTimeLow && <Text style={styles.urgentText}>Urgent</Text>}
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(420).delay(120)}
          style={styles.bayCard}
        >
          <View style={styles.bayThumb}>
            <Ionicons name="business-outline" size={26} color="#000000" />
          </View>
          <View style={styles.bayCopy}>
            <Text style={styles.bayName}>{bayName}</Text>
            <View style={styles.inlineMeta}>
              <Ionicons name="location-outline" size={15} color="#5F6673" />
              <Text style={styles.metaText}>
                {distance} km away • {driveTime} min drive
              </Text>
            </View>
            <View style={styles.ratingRow}>
              <Text style={styles.ratingBadge}>4.7 ★</Text>
              <Text style={styles.metaText}>120+ reviews</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.changeButton} activeOpacity={0.75}>
            <Text style={styles.changeText}>Change</Text>
          </TouchableOpacity>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(420).delay(160)}
          style={styles.groupCard}
        >
          <DetailRow
            icon="car-outline"
            title="Vehicle"
            value={vehicleSummary}
          />
          <View style={styles.rowDivider} />
          <DetailRow
            icon="sparkles-outline"
            title="Service"
            value={washPackage}
          />
          <View style={styles.rowDivider} />
          <DetailRow
            icon="calendar-outline"
            title="Date & Time"
            value={`${date} • ${time}`}
          />
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(420).delay(200)}
          style={styles.sectionCard}
        >
          <Text style={styles.sectionTitle}>Selected package</Text>
          <View style={styles.packageRow}>
            <View style={styles.iconTile}>
              <Ionicons name="sparkles-outline" size={22} color="#000000" />
            </View>
            <View style={styles.packageCopy}>
              <Text style={styles.packageName}>{washPackage}</Text>
              <Text style={styles.packageDescription}>
                {packageDescription}
              </Text>
            </View>
            <Text style={styles.priceText}>GHS {packagePrice.toFixed(2)}</Text>
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(420).delay(240)}
          style={styles.sectionCard}
        >
          <Text style={styles.sectionTitle}>Payment summary</Text>
          <SummaryRow label="Package price" value={`GHS ${packagePrice.toFixed(2)}`} />
          <SummaryRow label="Platform fee" value={`GHS ${platformFee.toFixed(2)}`} />
          <View style={styles.summaryDivider} />
          <SummaryRow label="Total" value={`GHS ${total.toFixed(2)}`} strong />
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(420).delay(280)}
          style={styles.sectionCard}
        >
          <Text style={styles.sectionTitle}>Payment method</Text>
          <View style={styles.paymentRow}>
            <View style={styles.paymentIcon}>
              <Ionicons name="card-outline" size={22} color="#000000" />
            </View>
            <View style={styles.packageCopy}>
              <Text style={styles.packageName}>{paymentMethod}</Text>
              <Text style={styles.packageDescription}>
                Payment is completed on the next screen.
              </Text>
            </View>
          </View>
        </Animated.View>

        <View style={styles.secureRow}>
          <Ionicons name="lock-closed-outline" size={16} color="#5F6673" />
          <Text style={styles.secureText}>
            Secure reservation • No payment charged here
          </Text>
        </View>

        {isExpired && (
          <View style={styles.expiredPanel}>
            <Text style={styles.expiredText}>
              This slot expired. Choose another time.
            </Text>
            <TouchableOpacity
              style={styles.chooseTimeButton}
              onPress={handleChooseAnotherTime}
              activeOpacity={0.8}
            >
              <Text style={styles.chooseTimeText}>Choose another time</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <Animated.View
        entering={FadeInDown.duration(420).delay(320)}
        style={styles.reserveWrapper}
      >
        <TouchableOpacity
          style={[styles.reserveButton, isExpired && styles.reserveButtonDisabled]}
          onPress={handleReserve}
          disabled={isExpired}
          activeOpacity={0.82}
        >
          <Text style={styles.reserveButtonText}>Reserve Selected Time</Text>
          <Text style={styles.reservePriceText}>GHS {total.toFixed(2)}</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

function DetailRow({
  icon,
  title,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  value: string;
}) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.iconTileSmall}>
        <Ionicons name={icon} size={19} color="#000000" />
      </View>
      <View style={styles.detailCopy}>
        <Text style={styles.detailTitle}>{title}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
      <TouchableOpacity style={styles.changeButtonSmall} activeOpacity={0.75}>
        <Text style={styles.changeText}>Change</Text>
      </TouchableOpacity>
    </View>
  );
}

function SummaryRow({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <View style={styles.summaryRow}>
      <Text style={[styles.summaryLabel, strong && styles.summaryStrong]}>
        {label}
      </Text>
      <Text style={[styles.summaryValue, strong && styles.summaryStrong]}>
        {value}
      </Text>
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
    paddingTop: 50,
    paddingBottom: 116,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 16,
  },
  backButton: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  headerCopy: {
    flex: 1,
  },
  headerTitle: {
    color: "#000000",
    fontSize: 25,
    fontWeight: "800",
    lineHeight: 31,
  },
  headerSubtitle: {
    color: "#4B5563",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  holdPill: {
    alignSelf: "flex-start",
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#F7F7F7",
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  holdPillUrgent: {
    borderColor: "#000000",
    backgroundColor: "#FFFFFF",
  },
  holdText: {
    color: "#000000",
    fontSize: 12,
    fontWeight: "800",
  },
  urgentText: {
    color: "#000000",
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  bayCard: {
    minHeight: 104,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    padding: 12,
    marginBottom: 12,
  },
  bayThumb: {
    width: 66,
    height: 66,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  bayCopy: {
    flex: 1,
    minWidth: 0,
  },
  bayName: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 6,
  },
  inlineMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 7,
  },
  metaText: {
    color: "#5F6673",
    fontSize: 12,
    fontWeight: "600",
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  ratingBadge: {
    overflow: "hidden",
    borderRadius: 12,
    backgroundColor: "#EDEDED",
    color: "#000000",
    fontSize: 12,
    fontWeight: "800",
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  changeButton: {
    minHeight: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  changeButtonSmall: {
    minHeight: 34,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    paddingHorizontal: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  changeText: {
    color: "#000000",
    fontSize: 13,
    fontWeight: "800",
  },
  groupCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    marginBottom: 12,
    overflow: "hidden",
  },
  detailRow: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  iconTileSmall: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  detailCopy: {
    flex: 1,
    minWidth: 0,
  },
  detailTitle: {
    color: "#000000",
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 3,
  },
  detailValue: {
    color: "#4B5563",
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
  },
  rowDivider: {
    height: 1,
    backgroundColor: "#E5E7EB",
  },
  sectionCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    paddingTop: 14,
    marginBottom: 12,
    overflow: "hidden",
  },
  sectionTitle: {
    color: "#000000",
    fontSize: 17,
    fontWeight: "800",
    paddingHorizontal: 14,
    marginBottom: 13,
  },
  packageRow: {
    minHeight: 80,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    padding: 14,
  },
  iconTile: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  packageCopy: {
    flex: 1,
    minWidth: 0,
  },
  packageName: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 4,
  },
  packageDescription: {
    color: "#5F6673",
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "600",
  },
  priceText: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "800",
    textAlign: "right",
  },
  summaryRow: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    paddingHorizontal: 14,
  },
  summaryLabel: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "600",
  },
  summaryValue: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "700",
  },
  summaryDivider: {
    height: 1,
    backgroundColor: "#E5E7EB",
    marginHorizontal: 14,
    marginVertical: 9,
  },
  summaryStrong: {
    fontSize: 17,
    fontWeight: "900",
  },
  paymentRow: {
    minHeight: 70,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    padding: 14,
  },
  paymentIcon: {
    width: 42,
    height: 42,
    borderRadius: 9,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  secureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 8,
    marginTop: 4,
    marginBottom: 12,
  },
  secureText: {
    color: "#5F6673",
    fontSize: 12,
    fontWeight: "600",
  },
  expiredPanel: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#000000",
    padding: 14,
    marginBottom: 8,
  },
  expiredText: {
    color: "#000000",
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 10,
  },
  chooseTimeButton: {
    alignSelf: "flex-start",
    minHeight: 36,
    borderRadius: 10,
    backgroundColor: "#000000",
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  chooseTimeText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  reserveWrapper: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 24,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#EFEFEF",
  },
  reserveButton: {
    minHeight: 58,
    borderRadius: 12,
    backgroundColor: "#000000",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 22,
  },
  reserveButtonDisabled: {
    backgroundColor: "#A3A3A3",
  },
  reserveButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
  },
  reservePriceText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
  },
});
