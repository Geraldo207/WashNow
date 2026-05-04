import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  Booking,
  dismissBookingRating,
  getBookingById,
  submitBookingRating,
} from "../services/firestore/bookings";

const RATING_TAGS = [
  "On time",
  "Friendly",
  "Great clean",
  "Good value",
  "Professional",
];

const getDate = (value: unknown) => {
  if (!value) return null;
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as { toDate: () => Date }).toDate === "function"
  ) {
    return (value as { toDate: () => Date }).toDate();
  }

  const date = new Date(value as string | number | Date);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDate = (value: unknown) => {
  const date = getDate(value);
  if (!date) return "Date not set";

  const today = new Date();
  if (date.toDateString() === today.toDateString()) return "Today";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const getParam = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export default function RateWashScreen() {
  const params = useLocalSearchParams<{
    bookingId?: string;
    initialRating?: string;
    returnTo?: string;
  }>();
  const bookingId = getParam(params.bookingId);
  const returnTo = getParam(params.returnTo) === "bookings" ? "bookings" : "home";
  const parsedInitialRating = Number(getParam(params.initialRating));

  const [booking, setBooking] = useState<Booking | null>(null);
  const [rating, setRating] = useState(
    Number.isInteger(parsedInitialRating) &&
      parsedInitialRating >= 1 &&
      parsedInitialRating <= 5
      ? parsedInitialRating
      : 0,
  );
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [review, setReview] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadBooking = async () => {
      if (!bookingId) {
        setLoading(false);
        return;
      }

      try {
        const nextBooking = await getBookingById(bookingId);
        if (mounted) {
          setBooking(nextBooking);
        }
      } catch (error) {
        console.error("Error loading booking for rating:", error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadBooking();

    return () => {
      mounted = false;
    };
  }, [bookingId]);

  const summary = useMemo(() => {
    if (!booking) {
      return {
        vehicle: "Vehicle",
        service: "Wash package",
        date: "Date not set",
        provider: "Provider not set",
      };
    }

    const provider =
      booking.type === "bay"
        ? (booking as any).bayName || "Bay wash"
        : (booking as any).washerName || "Washer";

    return {
      vehicle: booking.vehicleName || "Vehicle",
      service: booking.packageName || "Wash package",
      date: formatDate(booking.dateTime),
      provider: `${booking.type === "bay" ? "Bay" : "Washer"}: ${provider}`,
    };
  }, [booking]);

  const goBackToEntry = () => {
    router.replace(returnTo === "bookings" ? "/bookings" : "/homescreen");
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((current) =>
      current.includes(tag)
        ? current.filter((item) => item !== tag)
        : [...current, tag],
    );
  };

  const handleSubmit = async () => {
    if (!bookingId || rating < 1 || submitting) return;

    setSubmitting(true);
    try {
      await submitBookingRating(bookingId, rating, review, selectedTags);
      goBackToEntry();
    } catch (error) {
      console.error("Error submitting wash rating:", error);
      Alert.alert("Review not saved", "Please try again in a moment.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleMaybeLater = async () => {
    if (!bookingId || submitting) {
      goBackToEntry();
      return;
    }

    setSubmitting(true);
    try {
      await dismissBookingRating(bookingId);
      goBackToEntry();
    } catch (error) {
      console.error("Error dismissing wash rating:", error);
      Alert.alert("Could not save", "Please try again in a moment.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#000000" />
        <Text style={styles.loadingText}>Loading wash details...</Text>
      </SafeAreaView>
    );
  }

  if (!booking || !bookingId) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={goBackToEntry}
            activeOpacity={0.75}
          >
            <Ionicons name="arrow-back" size={22} color="#000000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Rate your wash</Text>
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Booking not found</Text>
          <TouchableOpacity style={styles.submitButton} onPress={goBackToEntry}>
            <Text style={styles.submitButtonText}>Go back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (booking.status !== "completed" || (booking as any).ratedAt) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={goBackToEntry}
            activeOpacity={0.75}
          >
            <Ionicons name="arrow-back" size={22} color="#000000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Rate your wash</Text>
        </View>
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>
            {(booking as any).ratedAt
              ? "This wash has already been rated"
              : "This wash is not ready for rating"}
          </Text>
          <TouchableOpacity style={styles.submitButton} onPress={goBackToEntry}>
            <Text style={styles.submitButtonText}>Go back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={goBackToEntry}
            activeOpacity={0.75}
          >
            <Ionicons name="arrow-back" size={22} color="#000000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Rate your wash</Text>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.subtitle}>Tell us how everything went</Text>

          <View style={styles.summaryCard}>
            <Text style={styles.vehicleText}>{summary.vehicle}</Text>
            <Text style={styles.serviceText}>
              {summary.service} - {summary.date}
            </Text>
            <Text style={styles.providerText}>{summary.provider}</Text>
          </View>

          <Text style={styles.sectionTitle}>How was your wash?</Text>
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((value) => (
              <TouchableOpacity
                key={value}
                style={styles.starButton}
                onPress={() => setRating(value)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={value <= rating ? "star" : "star-outline"}
                  size={38}
                  color="#000000"
                />
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.sectionLabel}>What stood out?</Text>
          <View style={styles.tagsWrap}>
            {RATING_TAGS.map((tag) => {
              const selected = selectedTags.includes(tag);
              return (
                <TouchableOpacity
                  key={tag}
                  style={[styles.tagButton, selected && styles.tagButtonActive]}
                  onPress={() => toggleTag(tag)}
                  activeOpacity={0.78}
                >
                  <Text
                    style={[styles.tagText, selected && styles.tagTextActive]}
                  >
                    {tag}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.sectionLabel}>Add a comment</Text>
          <TextInput
            style={styles.commentInput}
            placeholder="Add a short comment"
            placeholderTextColor="#8A8A8A"
            value={review}
            onChangeText={setReview}
            multiline
            maxLength={280}
            textAlignVertical="top"
          />

          <TouchableOpacity
            style={[
              styles.submitButton,
              (rating < 1 || submitting) && styles.submitButtonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={rating < 1 || submitting}
            activeOpacity={0.82}
          >
            <Text style={styles.submitButtonText}>
              {submitting ? "Submitting..." : "Submit review"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.laterButton}
            onPress={handleMaybeLater}
            disabled={submitting}
            activeOpacity={0.72}
          >
            <Text style={styles.laterButtonText}>Maybe later</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  keyboardView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  loadingText: {
    marginTop: 12,
    color: "#555555",
    fontSize: 14,
    fontWeight: "600",
  },
  header: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 18,
  },
  backButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: "#000000",
    fontSize: 18,
    fontWeight: "800",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 36,
  },
  subtitle: {
    color: "#555555",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 18,
  },
  summaryCard: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D9D9D9",
    padding: 14,
    marginBottom: 24,
    backgroundColor: "#FFFFFF",
  },
  vehicleText: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 4,
  },
  serviceText: {
    color: "#333333",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 5,
  },
  providerText: {
    color: "#555555",
    fontSize: 12,
    fontWeight: "600",
  },
  sectionTitle: {
    color: "#000000",
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 12,
  },
  starsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 24,
  },
  starButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionLabel: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 10,
  },
  tagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 22,
  },
  tagButton: {
    minHeight: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "#CFCFCF",
    paddingHorizontal: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  tagButtonActive: {
    backgroundColor: "#000000",
    borderColor: "#000000",
  },
  tagText: {
    color: "#000000",
    fontSize: 12,
    fontWeight: "800",
  },
  tagTextActive: {
    color: "#FFFFFF",
  },
  commentInput: {
    minHeight: 104,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D9D9D9",
    paddingHorizontal: 13,
    paddingVertical: 12,
    color: "#000000",
    fontSize: 14,
    lineHeight: 19,
    marginBottom: 18,
  },
  submitButton: {
    minHeight: 48,
    borderRadius: 8,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  submitButtonDisabled: {
    opacity: 0.35,
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  laterButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  laterButtonText: {
    color: "#000000",
    fontSize: 13,
    fontWeight: "800",
    textDecorationLine: "underline",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  emptyTitle: {
    color: "#000000",
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 16,
  },
});
