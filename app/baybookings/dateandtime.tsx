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
      // Save to AsyncStorage so review screen can load it
      const bookingData = {
        vehicleType,
        vehicleName: vehicleName || "",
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
          <Ionicons name="arrow-back" size={20} color="#ffffff" />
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
            {TIME_SLOTS.map((slot, index) => (
              <TimeSlot
                key={slot.time}
                slot={slot}
                isSelected={selectedTime === slot.time}
                onSelect={() => slot.available && setSelectedTime(slot.time)}
                index={index}
              />
            ))}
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
            Continue →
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
    backgroundColor: "#000000",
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
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: "#ffffff",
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
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 2,
    borderColor: "#374151",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
  },
  dateTabActive: {
    backgroundColor: "#0099FF",
    borderColor: "#0099FF",
  },
  dateTabText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },
  dateTabTextActive: {
    color: "#ffffff",
  },
  dateTabSubtext: {
    color: "#9ca3af",
    fontSize: 12,
  },
  dateTabSubtextActive: {
    color: "rgba(255,255,255,0.8)",
  },

  // Times Section
  timesSection: {
    marginBottom: 24,
  },
  timesTitle: {
    color: "#ffffff",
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
    backgroundColor: "#1f2937",
    borderWidth: 2,
    borderColor: "#374151",
    alignItems: "center",
  },
  timeSlotDisabled: {
    backgroundColor: "#1f2937",
    borderColor: "#1f2937",
  },
  timeSlotSelected: {
    backgroundColor: "#FFD700",
    borderColor: "#FFD700",
    shadowColor: "#FFD700",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  timeSlotText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },
  timeSlotTextDisabled: {
    color: "#4b5563",
  },
  timeSlotTextSelected: {
    color: "#000000",
  },
  timesHint: {
    color: "#6b7280",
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
    padding: 24,
    backgroundColor: "#000000",
  },
  continueButton: {
    backgroundColor: "#00D4FF",
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
    shadowColor: "#00D4FF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  continueButtonDisabled: {
    backgroundColor: "#1f2937",
    shadowOpacity: 0,
  },
  continueButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  continueButtonTextDisabled: {
    color: "#6b7280",
  },
});
