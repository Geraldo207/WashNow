import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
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
import Animated, { FadeInDown } from "react-native-reanimated";

// Firebase imports
import { createJob } from "../../services/firestore/jobs";
import { getCurrentUserData } from "../../services/firestore/users";
import { getUserVehicles } from "../../services/firestore/vehicles";

// Vehicle type price multipliers
const VEHICLE_PRICE_MULTIPLIERS = {
  sedan: 1.0,
  suv: 1.2,
  truck: 1.3,
  van: 1.15,
  motorcycle: 0.8,
};

// Package prices (base prices for sedan)
const PACKAGE_PRICES = {
  "Basic Wash": 50,
  "Standard Wash": 65,
  "Premium Wash": 90,
  "Deluxe Detail": 150,
};

export default function ReviewBookingScreen() {
  const params = useLocalSearchParams<{
    vehicleType: string;
    vehicleName: string;
    location: string;
    dateTime: string;
    formattedDate: string;
    formattedTime: string;
    packageId: string;
    packageName: string;
    price?: string;
  }>();

  const [promoCode, setPromoCode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "mobile-money" | "card" | "cash"
  >("mobile-money");
  const [discount, setDiscount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [vehicleDisplay, setVehicleDisplay] = useState<string>("");
  const [promoCodeValid, setPromoCodeValid] = useState(false);

  const hasSubmittedRef = useRef(false);

  // ============================================================================
  // PRICING CALCULATIONS
  // ============================================================================

  const getBasePrice = () => {
    const vehicleType = params.vehicleType || "sedan";
    const packageName = params.packageName || "Standard Wash";
    const multiplier =
      VEHICLE_PRICE_MULTIPLIERS[
        vehicleType as keyof typeof VEHICLE_PRICE_MULTIPLIERS
      ] || 1.0;
    const basePrice =
      PACKAGE_PRICES[packageName as keyof typeof PACKAGE_PRICES] || 65;
    return Math.round(basePrice * multiplier);
  };

  const basePrice = getBasePrice();
  const distanceCharge = 0;
  const tax = Math.round((basePrice + distanceCharge) * 0.125);
  const total = basePrice + distanceCharge + tax - discount;

  // ============================================================================
  // HELPER FUNCTIONS
  // ============================================================================

  const getPackageDescription = () => {
    const pkg = params.packageName || "Standard Wash";
    if (pkg.includes("Basic")) return "Exterior wash, tire shine";
    if (pkg.includes("Premium"))
      return "Full exterior, interior vacuum, dashboard cleaning";
    if (pkg.includes("Deluxe"))
      return "Complete detail, wax, engine bay cleaning";
    return "Full exterior wash, interior vacuum, dashboard cleaning";
  };

  const getDuration = () => {
    const pkg = params.packageName || "Standard Wash";
    if (pkg.includes("Basic")) return "~25 minutes";
    if (pkg.includes("Premium")) return "~45 minutes";
    if (pkg.includes("Deluxe")) return "~60 minutes";
    return "~35 minutes";
  };

  // ============================================================================
  // FETCH USER DATA
  // ============================================================================

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const userData = await getCurrentUserData();
        if (userData?.id) {
          setUserId(userData.id);

          if (
            params.vehicleName &&
            !params.vehicleName.includes("Sedan") &&
            !params.vehicleName.includes("SUV") &&
            !params.vehicleName.includes("Truck") &&
            !params.vehicleName.includes("Van")
          ) {
            const vehicles = await getUserVehicles(userData.id);
            const matchedVehicle = vehicles.find(
              (v) => `${v.make} ${v.model}` === params.vehicleName,
            );
            if (matchedVehicle) {
              setVehicleId(matchedVehicle.id);
              setVehicleDisplay(
                `${matchedVehicle.make} ${matchedVehicle.model}`,
              );
            }
          } else {
            setVehicleDisplay(
              params.vehicleName || params.vehicleType || "Vehicle",
            );
          }
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
      }
    };
    fetchUserData();
  }, []);

  // ============================================================================
  // HANDLERS
  // ============================================================================

  const applyPromoCode = () => {
    const upperCode = promoCode.toUpperCase();
    if (upperCode === "WASH10") {
      const discountAmount = Math.round(basePrice * 0.1);
      setDiscount(discountAmount);
      setPromoCodeValid(true);
      Alert.alert("Success", "10% discount applied!");
    } else if (upperCode === "WASH20") {
      const discountAmount = Math.round(basePrice * 0.2);
      setDiscount(discountAmount);
      setPromoCodeValid(true);
      Alert.alert("Success", "20% discount applied!");
    } else {
      Alert.alert("Invalid Code", "Promo code not recognized");
      setDiscount(0);
      setPromoCodeValid(false);
    }
  };

  const handleFindWasher = async () => {
    console.log("🎯 Find a Washer button pressed");

    if (hasSubmittedRef.current) {
      console.log("🚫 Duplicate submission prevented");
      return;
    }

    if (!userId) {
      Alert.alert("Error", "Please sign in to continue");
      return;
    }

    hasSubmittedRef.current = true;
    setIsSubmitting(true);

    try {
      const bookingDateTime = params.dateTime || new Date().toISOString();

      // 🔥 Build job data WITHOUT undefined values
      const jobData: any = {
        userId: userId,
        vehicleId: vehicleId || "",
        vehicleName: vehicleDisplay,
        vehicleType: params.vehicleType || "sedan",
        packageId: params.packageId || "standard",
        packageName: params.packageName || "Standard Wash",
        packagePrice: basePrice,
        serviceFee: distanceCharge,
        tax: tax,
        total: total,
        dateTime: bookingDateTime,
        location: {
          address: params.location || "Location set",
          coordinates: { lat: 0, lng: 0 },
          instructions: "",
        },
        paymentMethod: paymentMethod,
      };

      // 🔥 ONLY add promo fields if valid (prevents undefined values)
      if (promoCodeValid && promoCode) {
        jobData.promoCode = promoCode;
        if (discount && discount > 0) {
          jobData.discountAmount = discount;
        }
      }

      // 🔥 Remove any remaining undefined values
      Object.keys(jobData).forEach((key) => {
        if (jobData[key] === undefined) delete jobData[key];
      });

      console.log(
        "📦 Creating job with data:",
        JSON.stringify(jobData, null, 2),
      );

      // 🔥 Create a JOB (not a booking) - no payment yet
      const jobId = await createJob(jobData);

      console.log("✅ Job created:", jobId);

      // 🔥 Navigate to finding washer with jobId
      router.replace({
        pathname: "/mobilebookings/findingwasher",
        params: {
          jobId: jobId,
          paymentMethod: paymentMethod,
        },
      });
    } catch (error: any) {
      console.error("Error creating job:", error);
      Alert.alert(
        "Error",
        error.message || "Failed to find a washer. Please try again.",
      );
      hasSubmittedRef.current = false;
    } finally {
      setIsSubmitting(false);
    }
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Animated.View entering={FadeInDown.duration(600)} style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Review Booking</Text>
      </Animated.View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Booking Details Card */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(100)}
          style={styles.detailsCard}
        >
          <View style={styles.cardBg} />
          <View style={styles.cardBorder} />

          <View style={styles.cardContent}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Service:</Text>
              <Text style={styles.detailValue}>Mobile Wash</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Package:</Text>
              <Text style={styles.detailValue}>
                {params.packageName || "Standard Wash"}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Description:</Text>
              <Text style={[styles.detailValue, styles.detailValueWrap]}>
                {getPackageDescription()}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Vehicle:</Text>
              <Text style={[styles.detailValue, styles.capitalize]}>
                {vehicleDisplay ||
                  params.vehicleName ||
                  params.vehicleType ||
                  "Sedan"}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Location:</Text>
              <Text style={[styles.detailValue, styles.detailValueWrap]}>
                {params.location || "Location to be set"}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Date & Time:</Text>
              <Text style={styles.detailValue}>
                {params.formattedDate || "Select date"} •{" "}
                {params.formattedTime || "Select time"}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Duration:</Text>
              <Text style={styles.detailValue}>{getDuration()}</Text>
            </View>
          </View>
        </Animated.View>

        {/* Price Breakdown Card */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(200)}
          style={styles.priceCard}
        >
          <View style={styles.cardBg} />
          <View style={styles.cardBorder} />

          <View style={styles.cardContent}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>
                {params.packageName || "Standard Wash"} (
                {params.vehicleType || "Sedan"})
              </Text>
              <Text style={styles.detailValue}>GH₵ {basePrice}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Service Fee</Text>
              <Text style={styles.detailValue}>GH₵ {distanceCharge}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Tax (12.5%)</Text>
              <Text style={styles.detailValue}>GH₵ {tax}</Text>
            </View>

            {discount > 0 && (
              <View style={styles.detailRow}>
                <Text style={styles.discountLabel}>Promo Code Discount</Text>
                <Text style={styles.discountValue}>-GH₵ {discount}</Text>
              </View>
            )}

            <View style={styles.divider} />

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>TOTAL</Text>
              <Text style={styles.totalValue}>GH₵ {total}</Text>
            </View>
          </View>
        </Animated.View>

        {/* Promo Code Input */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(300)}
          style={styles.promoRow}
        >
          <TextInput
            style={styles.promoInput}
            placeholder="Enter promo code (WASH10, WASH20)"
            placeholderTextColor="#6b7280"
            value={promoCode}
            onChangeText={setPromoCode}
            autoCapitalize="characters"
          />
          <TouchableOpacity
            style={styles.applyButton}
            onPress={applyPromoCode}
            activeOpacity={0.8}
          >
            <Text style={styles.applyButtonText}>Apply</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Payment Method Selection */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(400)}
          style={styles.paymentSection}
        >
          <Text style={styles.sectionTitle}>Payment Method:</Text>

          <View style={styles.paymentOptions}>
            {[
              { id: "mobile-money", label: "Mobile Money" },
              { id: "card", label: "Card" },
              { id: "cash", label: "Cash" },
            ].map((method) => (
              <TouchableOpacity
                key={method.id}
                style={[
                  styles.paymentOption,
                  paymentMethod === method.id && styles.paymentOptionSelected,
                ]}
                onPress={() =>
                  setPaymentMethod(
                    method.id as "mobile-money" | "card" | "cash",
                  )
                }
                activeOpacity={0.7}
              >
                <View style={styles.radioOuter}>
                  {paymentMethod === method.id && (
                    <View style={styles.radioInner} />
                  )}
                </View>
                <Text style={styles.paymentLabel}>{method.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.paymentNote}>
            {paymentMethod === "cash"
              ? "⚠️ Cash payments are accepted at bay. Only 1 cash booking allowed per user."
              : "Your payment will be processed after a washer accepts your job"}
          </Text>
        </Animated.View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Find a Washer Button */}
      <Animated.View
        entering={FadeInDown.duration(600).delay(500)}
        style={styles.confirmWrapper}
      >
        <TouchableOpacity
          style={[
            styles.confirmButton,
            isSubmitting && styles.confirmButtonDisabled,
          ]}
          onPress={handleFindWasher}
          disabled={isSubmitting}
          activeOpacity={0.8}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text style={styles.confirmButtonText}>Find a Washer</Text>
          )}
        </TouchableOpacity>
      </Animated.View>
    </KeyboardAvoidingView>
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
    paddingBottom: 16,
    gap: 16,
    backgroundColor: "#000000",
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
    paddingBottom: 20,
  },
  detailsCard: {
    position: "relative",
    borderRadius: 24,
    overflow: "hidden",
    marginBottom: 20,
  },
  priceCard: {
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
    padding: 20,
    gap: 12,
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
  capitalize: {
    textTransform: "capitalize",
  },
  discountLabel: {
    fontSize: 14,
    color: "#4ade80",
    width: "35%",
  },
  discountValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4ade80",
    width: "60%",
    textAlign: "right",
  },
  divider: {
    height: 1,
    backgroundColor: "#374151",
    marginVertical: 8,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
  },
  totalValue: {
    fontSize: 24,
    fontWeight: "700",
    color: "#FFD700",
  },
  promoRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  promoInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#374151",
    backgroundColor: "#1f2937",
    color: "#ffffff",
    fontSize: 14,
  },
  applyButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#FFD700",
    alignItems: "center",
    justifyContent: "center",
  },
  applyButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000000",
  },
  paymentSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 12,
  },
  paymentOptions: {
    gap: 10,
  },
  paymentOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#374151",
    backgroundColor: "#1f2937",
  },
  paymentOptionSelected: {
    borderColor: "#FFD700",
    backgroundColor: "rgba(255, 215, 0, 0.1)",
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#4b5563",
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#FFD700",
  },
  paymentLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#ffffff",
  },
  paymentNote: {
    fontSize: 11,
    color: "#9ca3af",
    marginTop: 12,
    textAlign: "center",
  },
  confirmWrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingVertical: 20,
    backgroundColor: "#000000",
    borderTopWidth: 1,
    borderTopColor: "#1f2937",
  },
  confirmButton: {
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
  confirmButtonDisabled: {
    backgroundColor: "#1f2937",
    opacity: 0.7,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
  },
});
