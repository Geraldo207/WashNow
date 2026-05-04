import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const { width } = Dimensions.get("window");

// ---------------------------------------------------------------------------
// Time Slot Data
// ---------------------------------------------------------------------------

const TIME_SLOTS = [
  { time: "8:00 AM", available: true },
  { time: "10:00 AM", available: true },
  { time: "12:00 PM", available: false },
  { time: "2:00 PM", available: true },
  { time: "4:00 PM", available: true },
  { time: "6:00 PM", available: false },
];

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function BayDateTimeScreen() {
  const {
    vehicleType,
    vehicleName,
    vehicleId,
    vehicleColor,
    licensePlate,
    serviceType,
    bayId,
    bayName,
    distance,
    driveTime,
    packageId,
    packageName,
    packageDescription,
    price,
  } = useLocalSearchParams<{
    vehicleType: string;
    vehicleName?: string;
    vehicleId?: string;
    vehicleColor?: string;
    licensePlate?: string;
    serviceType?: string;
    bayId: string;
    bayName: string;
    distance: string;
    driveTime: string;
    packageId: string;
    packageName: string;
    packageDescription: string;
    price: string;
  }>();

  const [selectedDate, setSelectedDate] = useState<"today" | "tomorrow">(
    "today",
  );
  const [selectedTime, setSelectedTime] = useState("");

  // Get actual dates
  const getTodayDate = () => {
    const date = new Date();
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    return `${days[date.getDay()]} ${date.getDate()} ${months[date.getMonth()]}`;
  };

  const getTomorrowDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    return `${days[date.getDay()]} ${date.getDate()} ${months[date.getMonth()]}`;
  };

  const getSelectedDateString = () => {
    return selectedDate === "today" ? getTodayDate() : getTomorrowDate();
  };

  const getBookingDateTime = (dateKey: "today" | "tomorrow", time: string) => {
    const bookingDate = new Date();
    if (dateKey === "tomorrow") {
      bookingDate.setDate(bookingDate.getDate() + 1);
    }
    const [timeValue, meridiem] = time.split(" ");
    const [rawHour, rawMinute] = timeValue.split(":").map(Number);
    const hour =
      meridiem === "PM" && rawHour !== 12
        ? rawHour + 12
        : meridiem === "AM" && rawHour === 12
          ? 0
          : rawHour;
    bookingDate.setHours(hour, rawMinute, 0, 0);
    return bookingDate;
  };

  const isTimeSlotAvailable = (slot: { time: string; available: boolean }) => {
    if (!slot.available) return false;
    if (selectedDate !== "today") return true;
    return getBookingDateTime("today", slot.time) > new Date();
  };

  // Animated values
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(-20)).current;
  const dateTabsOpacity = useRef(new Animated.Value(0)).current;
  const dateTabsY = useRef(new Animated.Value(20)).current;
  const timesOpacity = useRef(new Animated.Value(0)).current;
  const timesY = useRef(new Animated.Value(20)).current;
  const buttonOpacity = useRef(new Animated.Value(0)).current;
  const buttonY = useRef(new Animated.Value(20)).current;

  // Mount animations
  // Mount animations
  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(headerY, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(100),
        Animated.parallel([
          Animated.timing(dateTabsOpacity, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(dateTabsY, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(200),
        Animated.parallel([
          Animated.timing(timesOpacity, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(timesY, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(500),
        Animated.parallel([
          Animated.timing(buttonOpacity, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(buttonY, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]).start();
  }, []);

  // Handler
  const handleContinue = async () => {
    if (selectedTime) {
      const bookingDate = getBookingDateTime(selectedDate, selectedTime);

      if (bookingDate <= new Date()) {
        setSelectedTime("");
        return;
      }

      // Save to AsyncStorage so review screen can load it
      const bookingData = {
        vehicleType,
        vehicleName: vehicleName || "",
        vehicleId: vehicleId || "",
        vehicleColor: vehicleColor || "",
        licensePlate: licensePlate || "",
        serviceType: serviceType || "bay",
        bayId,
        bayName,
        distance,
        driveTime,
        packageId,
        washPackage: packageName,
        packageDescription,
        price,
        date: getSelectedDateString(),
        time: selectedTime,
        dateTime: bookingDate.toISOString(),
      };

      await AsyncStorage.setItem("bayBookingData", JSON.stringify(bookingData));

      router.push({
        pathname: "/baybookings/review",
        params: bookingData,
      });
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <Animated.View
        style={[
          styles.header,
          { opacity: headerOpacity, transform: [{ translateY: headerY }] },
        ]}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>When?</Text>
      </Animated.View>

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Date Tabs */}
        <Animated.View
          style={[
            styles.dateTabsContainer,
            {
              opacity: dateTabsOpacity,
              transform: [{ translateY: dateTabsY }],
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.dateTab,
              selectedDate === "today" && styles.dateTabActive,
            ]}
            onPress={() => {
              setSelectedDate("today");
              setSelectedTime(""); // Reset time when changing date
            }}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.dateTabText,
                selectedDate === "today" && styles.dateTabTextActive,
              ]}
            >
              Today
            </Text>
            <Text
              style={[
                styles.dateTabSubtext,
                selectedDate === "today" && styles.dateTabSubtextActive,
              ]}
            >
              {getTodayDate()}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.dateTab,
              selectedDate === "tomorrow" && styles.dateTabActive,
            ]}
            onPress={() => {
              setSelectedDate("tomorrow");
              setSelectedTime(""); // Reset time when changing date
            }}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.dateTabText,
                selectedDate === "tomorrow" && styles.dateTabTextActive,
              ]}
            >
              Tomorrow
            </Text>
            <Text
              style={[
                styles.dateTabSubtext,
                selectedDate === "tomorrow" && styles.dateTabSubtextActive,
              ]}
            >
              {getTomorrowDate()}
            </Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Available Times */}
        <Animated.View
          style={[
            styles.timesSection,
            { opacity: timesOpacity, transform: [{ translateY: timesY }] },
          ]}
        >
          <Text style={styles.timesTitle}>
            Available Times • {getSelectedDateString()}
          </Text>

          <View style={styles.timesGrid}>
            {TIME_SLOTS.map((slot, index) => {
              const available = isTimeSlotAvailable(slot);
              return (
              <TimeSlot
                key={slot.time}
                slot={{ ...slot, available }}
                isSelected={selectedTime === slot.time}
                onSelect={() => available && setSelectedTime(slot.time)}
                index={index}
              />
              );
            })}
          </View>

          <Text style={styles.timesHint}>Grayed out times are unavailable</Text>
        </Animated.View>
      </ScrollView>

      {/* Continue Button */}
      <Animated.View
        style={[
          styles.continueWrapper,
          { opacity: buttonOpacity, transform: [{ translateY: buttonY }] },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.continueButton,
            !selectedTime && styles.continueButtonDisabled,
          ]}
          onPress={handleContinue}
          disabled={!selectedTime}
          activeOpacity={0.85}
        >
          <Text
            style={[
              styles.continueButtonText,
              !selectedTime && styles.continueButtonTextDisabled,
            ]}
          >
            Continue
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Time Slot Component
// ---------------------------------------------------------------------------

function TimeSlot({
  slot,
  isSelected,
  onSelect,
  index,
}: {
  slot: { time: string; available: boolean };
  isSelected: boolean;
  onSelect: () => void;
  index: number;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(300 + index * 50),
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  return (
    <Animated.View style={{ opacity, transform: [{ scale }] }}>
      <TouchableOpacity
        style={[
          styles.timeSlot,
          !slot.available && styles.timeSlotDisabled,
          isSelected && styles.timeSlotSelected,
        ]}
        onPress={onSelect}
        disabled={!slot.available}
        activeOpacity={slot.available ? 0.7 : 1}
      >
        <Text
          style={[
            styles.timeSlotText,
            !slot.available && styles.timeSlotTextDisabled,
            isSelected && styles.timeSlotTextSelected,
          ]}
        >
          {slot.time}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 24,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: "#000000",
    fontSize: 24,
    fontWeight: "700",
  },

  // Scroll
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 120,
  },

  // Date Tabs
  dateTabsContainer: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  dateTab: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#000000",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
  },
  dateTabActive: {
    backgroundColor: "#000000",
    borderColor: "#000000",
  },
  dateTabText: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },
  dateTabTextActive: {
    color: "#FFFFFF",
  },
  dateTabSubtext: {
    color: "#6B7280",
    fontSize: 12,
  },
  dateTabSubtextActive: {
    color: "#D1D5DB",
  },

  // Times Section
  timesSection: {
    marginBottom: 24,
  },
  timesTitle: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 16,
  },
  timesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  timeSlot: {
    width: (width - 72) / 3,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#000000",
    alignItems: "center",
  },
  timeSlotDisabled: {
    backgroundColor: "#FFFFFF",
    borderColor: "#FFFFFF",
  },
  timeSlotSelected: {
    backgroundColor: "#000000",
    borderColor: "#FFD700",
    shadowColor: "#FFD700",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  timeSlotText: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "600",
  },
  timeSlotTextDisabled: {
    color: "#4B5563",
  },
  timeSlotTextSelected: {
    color: "#FFFFFF",
  },
  timesHint: {
    color: "#6B7280",
    fontSize: 12,
    textAlign: "center",
    marginTop: 16,
  },

  // Continue Button
  continueWrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
    backgroundColor: "#FFFFFF",
  },
  continueButton: {
    minHeight: 58,
    borderRadius: 12,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 14,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  continueButtonDisabled: {
    backgroundColor: "#E5E7EB",
    shadowOpacity: 0,
  },
  continueButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  continueButtonTextDisabled: {
    color: "#6B7280",
  },
});
