import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

// Firebase imports
import { auth } from "../../config/firebase";
import { hasBookingConflict } from "../../services/firestore/bookings";

export default function DateTimeSelectionScreen() {
  const params = useLocalSearchParams<{
    vehicleType: string;
    vehicleName?: string;
    vehicleId?: string;
    vehicleColor?: string;
    licensePlate?: string;
    promoCode?: string;
    serviceType?: string;
    packageId?: string;
    packageName?: string;
    price?: string;
    location: string;
    lat: string;
    lng: string;
  }>();

  // 🔥 FIX: Default to tomorrow (not today)
  const getTomorrow = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0); // Default to 10:00 AM
    return tomorrow;
  };

  const [selectedDate, setSelectedDate] = useState<Date>(getTomorrow());
  const [selectedTime, setSelectedTime] = useState<Date>(getTomorrow());
  const [isChecking, setIsChecking] = useState(false);
  const [conflictError, setConflictError] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // Format date for display
  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  // Format time for display
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  // Get minimum date (today)
  const getMinDate = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today.toISOString().split("T")[0];
  };

  // Get maximum date (14 days from now)
  const getMaxDate = () => {
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 14);
    return maxDate.toISOString().split("T")[0];
  };

  const handleDateChange = (dateString: string) => {
    if (dateString) {
      const newDate = new Date(dateString);
      // Preserve the time from selectedTime
      newDate.setHours(selectedTime.getHours());
      newDate.setMinutes(selectedTime.getMinutes());
      setSelectedDate(newDate);
      setConflictError("");
    }
  };

  const handleTimeChange = (timeString: string) => {
    if (timeString) {
      const [hours, minutes] = timeString.split(":");
      const newTime = new Date(selectedDate);
      newTime.setHours(parseInt(hours), parseInt(minutes));
      setSelectedTime(newTime);
      setConflictError("");
    }
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      const newDate = new Date(selectedDate);
      newDate.setHours(selectedTime.getHours());
      newDate.setMinutes(selectedTime.getMinutes());
      if (newDate < new Date()) {
        newDate.setHours(new Date().getHours() + 1, 0, 0, 0);
        setSelectedTime(new Date(newDate));
        setConflictError("Past dates and times cannot be selected");
      } else {
        setConflictError("");
      }
      setSelectedDate(newDate);
    }
  };

  const onTimeChange = (event: any, selectedTime?: Date) => {
    setShowTimePicker(false);
    if (selectedTime) {
      const newTime = new Date(selectedDate);
      newTime.setHours(selectedTime.getHours());
      newTime.setMinutes(selectedTime.getMinutes());
      if (newTime < new Date()) {
        setConflictError("Please select a future time");
        return;
      }
      setSelectedTime(newTime);
      setConflictError("");
    }
  };

  const handleContinue = async () => {
    if (!selectedDate || !selectedTime) return;

    setIsChecking(true);
    setConflictError("");

    try {
      const user = auth.currentUser;
      if (!user) {
        Alert.alert("Error", "Please sign in to continue");
        return;
      }

      // Combine date and time
      const bookingDateTime = new Date(selectedDate);
      bookingDateTime.setHours(selectedTime.getHours());
      bookingDateTime.setMinutes(selectedTime.getMinutes());

      console.log("🕒 selectedDate:", selectedDate);
      console.log("🕒 selectedTime:", selectedTime);
      console.log("🕒 bookingDateTime:", bookingDateTime);
      console.log(
        "🕒 bookingDateTime.toISOString():",
        bookingDateTime.toISOString(),
      );

      // Check if the selected date/time is in the past
      const now = new Date();
      if (bookingDateTime < now) {
        setConflictError("Please select a future date and time");
        setIsChecking(false);
        return;
      }

      // Check for booking conflicts
      const hasConflict = await hasBookingConflict(user.uid, bookingDateTime);

      if (hasConflict) {
        setConflictError("You already have a booking scheduled at this time");
        setIsChecking(false);
        return;
      }

      // Navigate to review screen
      console.log(
        "🚀 Navigating to review with dateTime:",
        bookingDateTime.toISOString(),
      );
      router.push({
        pathname: "/mobilebookings/review",
        params: {
          ...params,
          dateTime: bookingDateTime.toISOString(),
          formattedDate: formatDate(selectedDate),
          formattedTime: formatTime(selectedTime),
        },
      });
    } catch (error) {
      console.error("Error checking availability:", error);
      Alert.alert("Error", "Failed to check availability. Please try again.");
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <Animated.View entering={FadeInDown.duration(600)} style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={22} color="#000000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Date & Time</Text>
      </Animated.View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Date Selection Card */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(100)}
          style={styles.card}
        >
          <View style={styles.cardBg} />
          <View style={styles.cardBorder} />

          <View style={styles.cardContent}>
            <View style={styles.cardHeader}>
              <View style={styles.cardIcon}>
                <Ionicons name="calendar-outline" size={19} color="#111827" />
              </View>
              <Text style={styles.cardTitle}>Select Date</Text>
            </View>

            {Platform.OS === "web" ? (
              <input
                type="date"
                value={selectedDate.toISOString().split("T")[0]}
                min={getMinDate()}
                max={getMaxDate()}
                onChange={(e) => handleDateChange(e.target.value)}
                style={{
                  width: "100%",
                  padding: 12,
                  backgroundColor: "#FFFFFF",
                  borderWidth: 1,
                  borderColor: "#E5E7EB",
                  borderRadius: 12,
                  color: "#000000",
                  fontSize: 16,
                  marginBottom: 12,
                }}
              />
            ) : (
              <>
                <TouchableOpacity
                  style={styles.pickerButton}
                  onPress={() => setShowDatePicker(true)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.pickerButtonText}>
                    {formatDate(selectedDate)}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color="#111827" />
                </TouchableOpacity>
                {showDatePicker && (
                  <DateTimePicker
                    value={selectedDate}
                    mode="date"
                    display="default"
                    onChange={onDateChange}
                    minimumDate={new Date()}
                  />
                )}
              </>
            )}

            <Text style={styles.hintText}>
              Choose a date (up to 14 days in advance)
            </Text>
          </View>
        </Animated.View>

        {/* Time Selection Card */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(200)}
          style={styles.card}
        >
          <View style={styles.cardBg} />
          <View style={styles.cardBorder} />

          <View style={styles.cardContent}>
            <View style={styles.cardHeader}>
              <View style={styles.cardIcon}>
                <Ionicons name="time-outline" size={19} color="#111827" />
              </View>
              <Text style={styles.cardTitle}>Select Time</Text>
            </View>

            {Platform.OS === "web" ? (
              <input
                type="time"
                value={`${selectedTime.getHours().toString().padStart(2, "0")}:${selectedTime.getMinutes().toString().padStart(2, "0")}`}
                onChange={(e) => handleTimeChange(e.target.value)}
                style={{
                  width: "100%",
                  padding: 12,
                  backgroundColor: "#FFFFFF",
                  borderWidth: 1,
                  borderColor: "#E5E7EB",
                  borderRadius: 12,
                  color: "#000000",
                  fontSize: 16,
                  marginBottom: 12,
                }}
              />
            ) : (
              <>
                <TouchableOpacity
                  style={styles.pickerButton}
                  onPress={() => setShowTimePicker(true)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.pickerButtonText}>
                    {formatTime(selectedTime)}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color="#111827" />
                </TouchableOpacity>
                {showTimePicker && (
                  <DateTimePicker
                    value={selectedTime}
                    mode="time"
                    display="default"
                    onChange={onTimeChange}
                    minuteInterval={30}
                  />
                )}
              </>
            )}

            <Text style={styles.hintText}>
              Available times: 8:00 AM - 8:00 PM
            </Text>
          </View>
        </Animated.View>

        {/* Conflict Error */}
        {conflictError ? (
          <Animated.View
            entering={FadeIn.duration(300)}
            style={styles.errorCard}
          >
            <Ionicons name="alert-circle" size={20} color="#EF4444" />
            <Text style={styles.errorText}>{conflictError}</Text>
          </Animated.View>
        ) : null}

        {/* Selected Summary */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(300)}
          style={styles.summaryCard}
        >
          <Text style={styles.summaryTitle}>Selected Time</Text>
          <Text style={styles.summaryDateTime}>
            {formatDate(selectedDate)} at {formatTime(selectedTime)}
          </Text>
          <Text style={styles.summaryNote}>
            Washers are available between 8:00 AM and 8:00 PM
          </Text>
        </Animated.View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Continue Button */}
      <Animated.View
        entering={FadeInDown.duration(600).delay(400)}
        style={styles.continueWrapper}
      >
        <TouchableOpacity
          style={[
            styles.continueButton,
            isChecking && styles.continueButtonDisabled,
          ]}
          onPress={handleContinue}
          disabled={isChecking}
          activeOpacity={0.8}
        >
          {isChecking ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.continueButtonText}>Continue</Text>
          )}
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 18,
    gap: 16,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#000000",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
  },
  card: {
    position: "relative",
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 12,
  },
  cardBg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#FFFFFF",
  },
  cardBorder: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
  },
  cardContent: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  cardIcon: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#000000",
  },
  pickerButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    minHeight: 48,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 10,
  },
  pickerButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#000000",
  },
  hintText: {
    fontSize: 12,
    color: "#6B7280",
  },
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "rgba(239, 68, 68, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.32)",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    color: "#EF4444",
  },
  summaryCard: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  summaryTitle: {
    fontSize: 13,
    color: "#6B7280",
    marginBottom: 6,
  },
  summaryDateTime: {
    fontSize: 17,
    fontWeight: "800",
    color: "#000000",
    marginBottom: 8,
  },
  summaryNote: {
    fontSize: 12,
    color: "#6B7280",
  },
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
    backgroundColor: "#000000",
    minHeight: 58,
    borderRadius: 12,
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
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
