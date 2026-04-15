import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import Animated, {
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

// Firebase imports
import { createMobileBooking } from "../../services/firestore/bookings";
import {
  acceptJob,
  getJobById,
  updateJobStatus,
} from "../../services/firestore/jobs";
import {
  createPayment,
  updatePaymentStatus,
} from "../../services/firestore/payments";

const { width, height } = Dimensions.get("window");

// Mock washer data (will be replaced with real data from Firestore)
const MOCK_WASHER = {
  id: "washer_001",
  name: "Kwame Appiah",
  rating: 4.8,
  totalRatings: 245,
  vehicle: "Toyota Corolla",
  licensePlate: "GR-1234-20",
  distance: 3.2,
  eta: 8,
  phone: "+233244123456",
  photo: "https://randomuser.me/api/portraits/men/1.jpg",
};

export default function FindingWasherScreen() {
  const params = useLocalSearchParams<{
    jobId?: string;
    paymentMethod?: string;
  }>();

  const [status, setStatus] = useState<"searching" | "found">("searching");
  const [washer, setWasher] = useState<any>(null);
  const [job, setJob] = useState<any>(null);
  const [isPaying, setIsPaying] = useState(false);
  const [isCreatingBooking, setIsCreatingBooking] = useState(false);

  // Animated values for searching state
  const rotation = useSharedValue(0);
  const dot1Opacity = useSharedValue(0.4);
  const dot1Scale = useSharedValue(1);
  const dot2Opacity = useSharedValue(0.4);
  const dot2Scale = useSharedValue(1);
  const dot3Opacity = useSharedValue(0.4);
  const dot3Scale = useSharedValue(1);

  // User location (mock - will come from GPS)
  const [userLocation, setUserLocation] = useState({
    latitude: 5.6037,
    longitude: -0.187,
  });

  // Washer location (mock - will update in real-time)
  const [washerLocation, setWasherLocation] = useState({
    latitude: 5.607,
    longitude: -0.183,
  });

  // ── Fetch job and simulate washer acceptance ──
  useEffect(() => {
    const fetchJobAndSimulate = async () => {
      if (!params.jobId) {
        console.error("No jobId provided");
        router.replace("/homescreen");
        return;
      }

      console.log("🔍 Fetching job:", params.jobId);
      const jobData = await getJobById(params.jobId);

      if (!jobData) {
        Alert.alert("Error", "Job not found");
        router.replace("/homescreen");
        return;
      }

      setJob(jobData);
      console.log("📋 Job loaded:", jobData);
      console.log("📅 Job dateTime:", jobData.dateTime);

      // Simulate search for 3 seconds, then washer accepts
      const timer = setTimeout(async () => {
        console.log("✅ Washer accepting job...");

        // 🔥 Simulate washer accepting the job
        const washerData = {
          washerId: MOCK_WASHER.id,
          washerName: MOCK_WASHER.name,
          washerRating: MOCK_WASHER.rating,
          washerPhone: MOCK_WASHER.phone,
          washerVehicle: `${MOCK_WASHER.vehicle} • ${MOCK_WASHER.licensePlate}`,
          eta: MOCK_WASHER.eta,
          distance: MOCK_WASHER.distance,
        };

        // Update job in Firestore
        await acceptJob(params.jobId!, washerData);
        setWasher(MOCK_WASHER);
        setStatus("found");
      }, 3000);

      return () => clearTimeout(timer);
    };

    fetchJobAndSimulate();
  }, []);

  // ── Start animations for searching state ──
  useEffect(() => {
    if (status === "searching") {
      rotation.value = withRepeat(
        withTiming(360, { duration: 1500 }),
        -1,
        false,
      );

      dot1Opacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 750 }),
          withTiming(0.4, { duration: 750 }),
        ),
        -1,
        false,
      );
      dot1Scale.value = withRepeat(
        withSequence(
          withTiming(1.5, { duration: 750 }),
          withTiming(1, { duration: 750 }),
        ),
        -1,
        false,
      );

      dot2Opacity.value = withRepeat(
        withSequence(
          withTiming(0.4, { duration: 150 }),
          withTiming(1, { duration: 750 }),
          withTiming(0.4, { duration: 600 }),
        ),
        -1,
        false,
      );
      dot2Scale.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 150 }),
          withTiming(1.5, { duration: 750 }),
          withTiming(1, { duration: 600 }),
        ),
        -1,
        false,
      );

      dot3Opacity.value = withRepeat(
        withSequence(
          withTiming(0.4, { duration: 300 }),
          withTiming(1, { duration: 750 }),
          withTiming(0.4, { duration: 450 }),
        ),
        -1,
        false,
      );
      dot3Scale.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 300 }),
          withTiming(1.5, { duration: 750 }),
          withTiming(1, { duration: 450 }),
        ),
        -1,
        false,
      );
    }
  }, [status]);

  const spinnerStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const dot1Style = useAnimatedStyle(() => ({
    opacity: dot1Opacity.value,
    transform: [{ scale: dot1Scale.value }],
  }));

  const dot2Style = useAnimatedStyle(() => ({
    opacity: dot2Opacity.value,
    transform: [{ scale: dot2Scale.value }],
  }));

  const dot3Style = useAnimatedStyle(() => ({
    opacity: dot3Opacity.value,
    transform: [{ scale: dot3Scale.value }],
  }));

  const handleCancelBooking = () => {
    Alert.alert(
      "Cancel Booking",
      "Are you sure you want to cancel this booking?",
      [
        { text: "No", style: "cancel" },
        {
          text: "Yes, Cancel",
          style: "destructive",
          onPress: async () => {
            if (params.jobId) {
              await updateJobStatus(params.jobId, "rejected");
            }
            router.replace("/homescreen");
          },
        },
      ],
    );
  };

  const handleMakePayment = async () => {
    if (!params.jobId || !job) {
      Alert.alert("Error", "Job not found");
      return;
    }

    setIsPaying(true);

    try {
      // 🔥 Step 1: Create payment record
      const paymentId = await createPayment({
        bookingId: "", // Will be filled after booking creation
        userId: job.userId,
        amount: job.total,
        paymentMethod: params.paymentMethod as "mobile-money" | "card",
      });

      await updatePaymentStatus(paymentId, "processing");
      console.log("✅ Payment record created:", paymentId);

      // 🔥 Step 2: Simulate payment processing (will be replaced with Paystack/Stripe)
      await new Promise((resolve) => setTimeout(resolve, 2000));

      await updatePaymentStatus(paymentId, "success", `txn_${Date.now()}`);
      console.log("✅ Payment successful");

      // 🔥 Step 3: Create the actual booking in Firestore with proper date handling
      setIsCreatingBooking(true);

      // 🔥 FIX: Ensure dateTime is properly formatted
      let bookingDateTime;
      if (job.dateTime) {
        bookingDateTime = new Date(job.dateTime);
        console.log("📅 Original job.dateTime:", job.dateTime);
        console.log("📅 Converted bookingDateTime:", bookingDateTime);
      } else {
        bookingDateTime = new Date();
        console.log("⚠️ No job.dateTime found, using current date");
      }

      // Check if date is valid
      if (isNaN(bookingDateTime.getTime())) {
        console.error("❌ Invalid date detected, using current date");
        bookingDateTime = new Date();
      }

      const bookingId = await createMobileBooking({
        type: "mobile",
        userId: job.userId,
        vehicleId: job.vehicleId,
        packageId: job.packageId,
        packageName: job.packageName,
        packagePrice: job.packagePrice,
        serviceFee: job.serviceFee,
        tax: job.tax,
        total: job.total,
        dateTime: bookingDateTime,
        location: job.location,
        paymentMethod: job.paymentMethod,
        paymentStatus: "paid",
        promoCode: job.promoCode,
        discountAmount: job.discountAmount,
      });

      console.log("✅ Booking created after payment:", bookingId);

      // 🔥 Step 4: Update job status to expired
      await updateJobStatus(params.jobId, "expired");

      // 🔥 Step 5: Navigate to confirmation
      router.replace({
        pathname: "/mobilebookings/bookingconfirm",
        params: { bookingId: bookingId },
      });
    } catch (error: any) {
      console.error("Error processing payment:", error);
      Alert.alert(
        "Payment Failed",
        error.message || "Failed to process payment. Please try again.",
      );
    } finally {
      setIsPaying(false);
      setIsCreatingBooking(false);
    }
  };

  // Searching State
  if (status === "searching") {
    return (
      <View style={styles.container}>
        {/* Map Background */}
        <MapView
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          initialRegion={{
            latitude: userLocation.latitude,
            longitude: userLocation.longitude,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
          }}
          showsUserLocation={true}
          showsMyLocationButton={true}
        >
          <Marker
            coordinate={userLocation}
            title="You"
            description="Your location"
            pinColor="#00D4FF"
          />
          <Marker
            coordinate={{
              latitude: userLocation.latitude + 0.002,
              longitude: userLocation.longitude + 0.001,
            }}
            title="Washer"
            description="3.2 km away"
          >
            <View style={styles.washerMarker}>
              <View style={styles.washerMarkerInner}>
                <Text style={styles.washerMarkerText}>🚗</Text>
              </View>
            </View>
          </Marker>
          <Marker
            coordinate={{
              latitude: userLocation.latitude - 0.001,
              longitude: userLocation.longitude + 0.003,
            }}
            title="Washer"
            description="2.8 km away"
          >
            <View style={styles.washerMarker}>
              <View style={styles.washerMarkerInner}>
                <Text style={styles.washerMarkerText}>🚗</Text>
              </View>
            </View>
          </Marker>
        </MapView>

        <Animated.View
          entering={FadeInUp.duration(600)}
          style={styles.searchOverlay}
        >
          <View style={styles.searchCard}>
            <Animated.View style={[styles.spinnerWrapper, spinnerStyle]}>
              <View style={styles.spinnerCircle}>
                <Text style={styles.spinnerText}>🚗</Text>
              </View>
            </Animated.View>

            <Text style={styles.searchTitle}>Finding a washer for you</Text>
            <Text style={styles.searchSubtitle}>12 washers nearby</Text>

            <View style={styles.dotsRow}>
              <Animated.View style={[styles.dot, dot1Style]} />
              <Animated.View style={[styles.dot, dot2Style]} />
              <Animated.View style={[styles.dot, dot3Style]} />
            </View>

            <Text style={styles.searchHint}>
              Matching you with the best washer...
            </Text>
          </View>
        </Animated.View>
      </View>
    );
  }

  // Found State - Show Washer Card
  const isCash = params.paymentMethod === "cash";

  return (
    <View style={styles.container}>
      <MapView
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }}
        showsUserLocation={true}
        showsMyLocationButton={true}
      >
        <Marker
          coordinate={userLocation}
          title="You"
          description="Your location"
          pinColor="#00D4FF"
        />
        <Marker
          coordinate={washerLocation}
          title={washer?.name}
          description={`${washer?.distance} km away • ETA ${washer?.eta} min`}
        >
          <View style={styles.washerMarkerFound}>
            <View style={styles.washerMarkerInnerFound}>
              <Text style={styles.washerMarkerText}>🚗</Text>
            </View>
          </View>
        </Marker>
      </MapView>

      <Animated.View
        entering={FadeInUp.duration(600)}
        style={styles.foundOverlay}
      >
        <View style={styles.foundCard}>
          <View style={styles.washerHeader}>
            <View style={styles.washerAvatar}>
              <Text style={styles.washerAvatarText}>👨‍🔧</Text>
            </View>
            <View style={styles.washerInfo}>
              <Text style={styles.washerName}>{washer?.name}</Text>
              <View style={styles.ratingRow}>
                <Text style={styles.ratingStar}>⭐</Text>
                <Text style={styles.ratingText}>
                  {washer?.rating} ({washer?.totalRatings} reviews)
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.washerDetails}>
            <View style={styles.detailItem}>
              <Text style={styles.detailIcon}>🚗</Text>
              <Text style={styles.detailText}>
                {washer?.vehicle} • {washer?.licensePlate}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailIcon}>📍</Text>
              <Text style={styles.detailText}>
                {washer?.distance} km away • ETA {washer?.eta} min
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailIcon}>📞</Text>
              <Text style={styles.detailText}>{washer?.phone}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancelBooking}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelButtonText}>Cancel Booking</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.payButton, isCash && styles.cashButton]}
              onPress={handleMakePayment}
              disabled={isPaying || isCreatingBooking}
              activeOpacity={0.8}
            >
              {isPaying || isCreatingBooking ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.payButtonText}>
                  {isCash ? "Confirm Booking" : "Make Payment"}
                </Text>
              )}
            </TouchableOpacity>
          </View>

          {!isCash && (
            <Text style={styles.paymentNote}>
              Payment will be processed securely. You'll only be charged after a
              washer accepts your job.
            </Text>
          )}
        </View>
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
  map: {
    width: width,
    height: height,
  },
  searchOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  searchCard: {
    backgroundColor: "rgba(0, 0, 0, 0.85)",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    backdropFilter: "blur(20px)",
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.3)",
  },
  spinnerWrapper: {
    width: 60,
    height: 60,
    marginBottom: 20,
  },
  spinnerCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(255, 215, 0, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  spinnerText: {
    fontSize: 28,
  },
  searchTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 8,
  },
  searchSubtitle: {
    fontSize: 14,
    color: "#FFD700",
    marginBottom: 16,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 16,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FFD700",
  },
  searchHint: {
    fontSize: 12,
    color: "#9ca3af",
  },
  washerMarker: {
    alignItems: "center",
    justifyContent: "center",
  },
  washerMarkerInner: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    borderWidth: 2,
    borderColor: "#FFD700",
    alignItems: "center",
    justifyContent: "center",
  },
  washerMarkerText: {
    fontSize: 18,
  },
  washerMarkerFound: {
    alignItems: "center",
    justifyContent: "center",
  },
  washerMarkerInnerFound: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFD700",
    borderWidth: 2,
    borderColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  foundOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  foundCard: {
    backgroundColor: "rgba(0, 0, 0, 0.9)",
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.3)",
  },
  washerHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginBottom: 20,
  },
  washerAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(255, 215, 0, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  washerAvatarText: {
    fontSize: 32,
  },
  washerInfo: {
    flex: 1,
  },
  washerName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 4,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ratingStar: {
    fontSize: 12,
  },
  ratingText: {
    fontSize: 12,
    color: "#FFD700",
  },
  washerDetails: {
    gap: 12,
    marginBottom: 20,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  detailIcon: {
    fontSize: 16,
  },
  detailText: {
    fontSize: 14,
    color: "#d1d5db",
  },
  divider: {
    height: 1,
    backgroundColor: "#374151",
    marginVertical: 16,
  },
  actionButtons: {
    flexDirection: "row",
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: "rgba(239, 68, 68, 0.2)",
    borderWidth: 1,
    borderColor: "#ef4444",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#ef4444",
  },
  payButton: {
    flex: 1,
    backgroundColor: "#00D4FF",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#00D4FF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  cashButton: {
    backgroundColor: "#4ade80",
  },
  payButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#ffffff",
  },
  paymentNote: {
    fontSize: 10,
    color: "#9ca3af",
    textAlign: "center",
    marginTop: 12,
  },
});
