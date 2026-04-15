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
    vehicleName: string;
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
      setSelectedDate(newDate);
      setConflictError("");
    }
  };

  const onTimeChange = (event: any, selectedTime?: Date) => {
    setShowTimePicker(false);
    if (selectedTime) {
      const newTime = new Date(selectedDate);
      newTime.setHours(selectedTime.getHours());
      newTime.setMinutes(selectedTime.getMinutes());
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
          <Ionicons name="arrow-back" size={20} color="#ffffff" />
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
              <Ionicons name="calendar" size={24} color="#FFD700" />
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
                  padding: 16,
                  backgroundColor: "#1f2937",
                  borderWidth: 2,
                  borderColor: "#FFD700",
                  borderRadius: 16,
                  color: "#ffffff",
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
                  <Ionicons name="chevron-down" size={20} color="#FFD700" />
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
              <Ionicons name="time" size={24} color="#FFD700" />
              <Text style={styles.cardTitle}>Select Time</Text>
            </View>

            {Platform.OS === "web" ? (
              <input
                type="time"
                value={`${selectedTime.getHours().toString().padStart(2, "0")}:${selectedTime.getMinutes().toString().padStart(2, "0")}`}
                onChange={(e) => handleTimeChange(e.target.value)}
                style={{
                  width: "100%",
                  padding: 16,
                  backgroundColor: "#1f2937",
                  borderWidth: 2,
                  borderColor: "#FFD700",
                  borderRadius: 16,
                  color: "#ffffff",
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
                  <Ionicons name="chevron-down" size={20} color="#FFD700" />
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
            <Ionicons name="alert-circle" size={20} color="#ef4444" />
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
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text style={styles.continueButtonText}>Continue →</Text>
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
    backgroundColor: "#000000",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 24,
    gap: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#ffffff",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
  },
  card: {
    position: "relative",
    borderRadius: 24,
    overflow: "hidden",
    marginBottom: 20,
  },
  cardBg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  cardBorder: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 2,
    borderColor: "#374151",
    borderRadius: 24,
  },
  cardContent: {
    padding: 24,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
  },
  pickerButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderWidth: 2,
    borderColor: "#FFD700",
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginBottom: 12,
  },
  pickerButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#ffffff",
  },
  hintText: {
    fontSize: 12,
    color: "#9ca3af",
  },
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    borderWidth: 2,
    borderColor: "#ef4444",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    color: "#ef4444",
  },
  summaryCard: {
    backgroundColor: "rgba(255, 215, 0, 0.1)",
    borderWidth: 2,
    borderColor: "#FFD700",
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
  },
  summaryTitle: {
    fontSize: 14,
    color: "#FFD700",
    marginBottom: 8,
  },
  summaryDateTime: {
    fontSize: 20,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 8,
  },
  summaryNote: {
    fontSize: 12,
    color: "#9ca3af",
  },
  continueWrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingBottom: 32,
    paddingTop: 16,
    backgroundColor: "#000000",
  },
  continueButton: {
    backgroundColor: "#00D4FF",
    paddingVertical: 16,
    borderRadius: 16,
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
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
  },
});
