import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ImageSourcePropType,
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
import { hasBookingConflict } from "../../services/firestore/bookings";
import { getCurrentUserData } from "../../services/firestore/users";
import { getUserVehicles } from "../../services/firestore/vehicles";

const PAYMENT_LOGOS: Record<string, ImageSourcePropType> = {
  "mobile-money": require("../../assets/images/momo.png"),
  momo: require("../../assets/images/momo.png"),
  card: require("../../assets/images/visa.png"),
  visa: require("../../assets/images/visa.png"),
  mastercard: require("../../assets/images/mastercard.png"),
  at: require("../../assets/images/at.png"),
  telecelcash: require("../../assets/images/telecelcash.png"),
  cash: require("../../assets/images/momo.png"),
};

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
    vehicleId?: string;
    vehicleColor?: string;
    licensePlate?: string;
    promoCode?: string;
    serviceType?: string;
    location: string;
    dateTime: string;
    formattedDate: string;
    formattedTime: string;
    packageId: string;
    packageName: string;
    price?: string;
    lat?: string;
    lng?: string;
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

  const getPaymentTitle = () => {
    if (paymentMethod === "card") return "Visa •••• 4832";
    if (paymentMethod === "cash") return "Cash";
    return "MTN Mobile Money";
  };

  const getPaymentSubtitle = () => {
    if (paymentMethod === "card") return "Expires 08/27";
    if (paymentMethod === "cash") return "Pay after washer accepts";
    return "Primary payment method";
  };

  const getPaymentLogo = () => PAYMENT_LOGOS[paymentMethod] || PAYMENT_LOGOS.momo;

  const getLocationSubtitle = () => {
    if (params.lat && params.lng) return "Pinned location";
    return "Address saved for this wash";
  };

  const getDisplayLocation = () => {
    const rawLocation = params.location?.trim();
    if (!rawLocation) return "Location to be set";

    const parts = rawLocation
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const dedupedParts = parts.filter(
      (part, index) =>
        parts.findIndex(
          (item) => item.toLowerCase() === part.toLowerCase(),
        ) === index,
    );

    return dedupedParts.join(", ");
  };

  const handleEditSection = (
    section: "vehicle" | "location" | "service" | "schedule" | "payment",
  ) => {
    if (section === "payment") {
      Alert.alert("Payment Method", "Choose how you want to pay.", [
        {
          text: "MTN Mobile Money",
          onPress: () => setPaymentMethod("mobile-money"),
        },
        { text: "Card", onPress: () => setPaymentMethod("card") },
        { text: "Cash", onPress: () => setPaymentMethod("cash") },
        { text: "Cancel", style: "cancel" },
      ]);
      return;
    }

    const routes = {
      vehicle: "/mobilebookings",
      location: "/mobilebookings/location",
      service: "/mobilebookings/package",
      schedule: "/mobilebookings/dateandtimeselection",
    } as const;

    router.push({
      pathname: routes[section],
      params: {
        ...params,
        editFrom: "review",
      },
    });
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

          if (params.vehicleId) {
            setVehicleId(params.vehicleId);
            setVehicleDisplay(
              params.vehicleName || params.vehicleType || "Vehicle",
            );
            return;
          }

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

  useEffect(() => {
    const incomingPromo = params.promoCode;
    if (incomingPromo && !promoCode) {
      setPromoCode(incomingPromo);
    }
  }, [params.promoCode, promoCode]);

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
      const scheduledAt = new Date(bookingDateTime);

      if (Number.isNaN(scheduledAt.getTime()) || scheduledAt <= new Date()) {
        Alert.alert(
          "Choose another time",
          "This time is no longer available. Please choose another time.",
          [
            {
              text: "Choose time",
              onPress: () =>
                router.push({
                  pathname: "/mobilebookings/dateandtimeselection",
                  params,
                }),
            },
          ],
        );
        hasSubmittedRef.current = false;
        return;
      }

      const hasConflict = await hasBookingConflict(userId, scheduledAt);
      if (hasConflict) {
        Alert.alert(
          "Time unavailable",
          "You already have a booking scheduled at this time. Please choose another time.",
          [
            {
              text: "Choose time",
              onPress: () =>
                router.push({
                  pathname: "/mobilebookings/dateandtimeselection",
                  params,
                }),
            },
          ],
        );
        hasSubmittedRef.current = false;
        return;
      }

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
          coordinates: {
            lat: Number(params.lat) || 0,
            lng: Number(params.lng) || 0,
          },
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
          <Ionicons name="arrow-back" size={28} color="#000000" />
        </TouchableOpacity>
        <View style={styles.headerCopy}>
          <Text style={styles.headerTitle}>Review your booking</Text>
          <Text style={styles.headerSubtitle}>
            Please confirm your booking details before continuing
          </Text>
        </View>
      </Animated.View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View
          entering={FadeInDown.duration(600).delay(100)}
          style={styles.itemList}
        >
          <TouchableOpacity
            style={styles.itemCard}
            onPress={() => handleEditSection("vehicle")}
            activeOpacity={0.72}
          >
            <View style={styles.itemIcon}>
              <Ionicons name="car-sport-outline" size={26} color="#FFFFFF" />
            </View>
            <View style={styles.itemCopy}>
              <Text style={styles.itemLabel}>Vehicle</Text>
              <Text style={styles.itemTitle}>
                {vehicleDisplay || params.vehicleName || "Toyota Corolla"}
              </Text>
              <Text style={styles.itemSubtitle}>
                {params.vehicleType || "Sedan"} • {params.vehicleColor || "Black"}
              </Text>
            </View>
            <View style={styles.changeControl}>
              <Text style={styles.changeText}>Change</Text>
              <Ionicons name="chevron-forward" size={22} color="#111111" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.itemCard}
            onPress={() => handleEditSection("location")}
            activeOpacity={0.72}
          >
            <View style={styles.itemIcon}>
              <Ionicons name="location-outline" size={22} color="#FFFFFF" />
            </View>
            <View style={styles.itemCopy}>
              <Text style={styles.itemLabel}>Location</Text>
              <Text style={styles.itemTitle} numberOfLines={1}>
                {getDisplayLocation()}
              </Text>
              <Text style={styles.itemSubtitle}>{getLocationSubtitle()}</Text>
            </View>
            <View style={styles.changeControl}>
              <Text style={styles.changeText}>Change</Text>
              <Ionicons name="chevron-forward" size={22} color="#111111" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.itemCard}
            onPress={() => handleEditSection("service")}
            activeOpacity={0.72}
          >
            <View style={styles.itemIcon}>
              <Ionicons name="sparkles-outline" size={21} color="#FFFFFF" />
            </View>
            <View style={styles.itemCopy}>
              <Text style={styles.itemLabel}>Service</Text>
              <Text style={styles.itemTitle} numberOfLines={1}>
                {params.packageName || "Standard Wash"}
              </Text>
              <Text style={styles.itemSubtitle}>Mobile service</Text>
            </View>
            <View style={styles.changeControl}>
              <Text style={styles.changeText}>Change</Text>
              <Ionicons name="chevron-forward" size={22} color="#111111" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.itemCard}
            onPress={() => handleEditSection("schedule")}
            activeOpacity={0.72}
          >
            <View style={styles.itemIcon}>
              <Ionicons name="time-outline" size={22} color="#FFFFFF" />
            </View>
            <View style={styles.itemCopy}>
              <Text style={styles.itemLabel}>Schedule</Text>
              <Text style={styles.itemTitle} numberOfLines={1}>
                {params.formattedDate || "Select date"}
              </Text>
              <Text style={styles.itemSubtitle}>
                {params.formattedTime || "Select time"} • {getDuration()}
              </Text>
            </View>
            <View style={styles.changeControl}>
              <Text style={styles.changeText}>Change</Text>
              <Ionicons name="chevron-forward" size={22} color="#111111" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.itemCard}
            onPress={() => handleEditSection("payment")}
            activeOpacity={0.72}
          >
            <View style={styles.itemIcon}>
              <Image source={getPaymentLogo()} style={styles.paymentLogo} />
            </View>
            <View style={styles.itemCopy}>
              <Text style={styles.itemLabel}>Payment Method</Text>
              <Text style={styles.itemTitle} numberOfLines={1}>
                {getPaymentTitle()}
              </Text>
              <Text style={styles.itemSubtitle}>{getPaymentSubtitle()}</Text>
              <Text style={styles.paymentTimingNote}>
                You&apos;ll be asked to pay after a washer accepts your request
              </Text>
            </View>
            <View style={styles.changeControl}>
              <Text style={styles.changeText}>Change</Text>
              <Ionicons name="chevron-forward" size={22} color="#111111" />
            </View>
          </TouchableOpacity>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(600).delay(200)}
          style={styles.priceCard}
        >
          <View style={styles.cardContent}>
            <Text style={styles.priceTitle}>Price Breakdown</Text>
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Service</Text>
              <Text style={styles.priceValue}>GH₵ {basePrice}</Text>
            </View>

            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Mobile service fee</Text>
              <Text style={styles.priceValue}>GH₵ {distanceCharge}</Text>
            </View>

            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Tax</Text>
              <Text style={styles.priceValue}>GH₵ {tax}</Text>
            </View>

            {discount > 0 && (
              <View style={styles.priceRow}>
                <Text style={styles.discountLabel}>Promo code</Text>
                <Text style={styles.discountValue}>-GH₵ {discount}</Text>
              </View>
            )}

            <View style={styles.divider} />

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>GH₵ {total}</Text>
            </View>
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(600).delay(300)}
          style={styles.promoRow}
        >
          <Ionicons name="pricetag-outline" size={24} color="#111111" />
          <TextInput
            style={styles.promoInput}
            placeholder="Have a promo code?"
            placeholderTextColor="#6B7280"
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
            <Ionicons name="chevron-forward" size={22} color="#111111" />
          </TouchableOpacity>
        </Animated.View>

        <View style={{ height: 190 }} />
      </ScrollView>

      <Animated.View
        entering={FadeInDown.duration(600).delay(500)}
        style={styles.confirmWrapper}
      >
        <BlurView intensity={10} tint="light" style={styles.footerBlur}>
          <View style={styles.footerTopRow}>
            <View>
              <Text style={styles.footerLabel}>Total Amount</Text>
              <Text style={styles.footerTotal}>GH₵ {total}</Text>
            </View>

            <TouchableOpacity
              style={[
                styles.confirmButton,
                isSubmitting && styles.confirmButtonDisabled,
              ]}
              onPress={handleFindWasher}
              disabled={isSubmitting}
              activeOpacity={0.86}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="search-outline" size={22} color="#FFFFFF" />
                  <Text style={styles.confirmButtonText}>Find Washer</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
          <Text style={styles.legalText}>
            You&apos;ll only be charged after a washer accepts.
          </Text>
        </BlurView>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 38,
    paddingBottom: 10,
    gap: 10,
    backgroundColor: "#FFFFFF",
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  headerCopy: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#000000",
  },
  headerSubtitle: {
    marginTop: 3,
    fontSize: 13,
    lineHeight: 18,
    color: "#5B606A",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 20,
  },
  itemList: {
    gap: 7,
    marginBottom: 12,
  },
  itemCard: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
  },
  itemIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  paymentLogo: {
    width: 26,
    height: 26,
    resizeMode: "contain",
  },
  itemCopy: {
    flex: 1,
    minWidth: 0,
  },
  itemLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: "#000000",
    marginBottom: 1,
  },
  itemTitle: {
    fontSize: 14,
    lineHeight: 18,
    color: "#000000",
  },
  itemSubtitle: {
    marginTop: 1,
    fontSize: 11,
    lineHeight: 15,
    color: "#5B606A",
    textTransform: "capitalize",
  },
  paymentTimingNote: {
    marginTop: 3,
    color: "#4B5563",
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "600",
  },
  changeControl: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    flexShrink: 0,
  },
  changeText: {
    color: "#4B5563",
    fontSize: 11,
    fontWeight: "500",
  },
  priceCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    marginBottom: 14,
  },
  cardContent: {
    padding: 12,
    gap: 8,
  },
  priceTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#000000",
    marginBottom: 4,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
  },
  priceLabel: {
    flex: 1,
    fontSize: 13,
    color: "#000000",
  },
  priceValue: {
    fontSize: 13,
    color: "#000000",
    textAlign: "right",
  },
  discountLabel: {
    flex: 1,
    fontSize: 13,
    color: "#000000",
  },
  discountValue: {
    fontSize: 13,
    fontWeight: "700",
    color: "#000000",
    textAlign: "right",
  },
  divider: {
    height: 1,
    backgroundColor: "#E5E7EB",
    marginVertical: 4,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "800",
    color: "#000000",
  },
  totalValue: {
    fontSize: 21,
    fontWeight: "800",
    color: "#000000",
  },
  promoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    minHeight: 52,
    marginBottom: 12,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#D1D5DB",
    backgroundColor: "#FFFFFF",
  },
  promoInput: {
    flex: 1,
    paddingVertical: 0,
    color: "#000000",
    fontSize: 13,
  },
  applyButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  applyButtonText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#000000",
  },
  confirmWrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 10,
  },
  footerBlur: {
    paddingHorizontal: 18,
    paddingTop: 11,
    paddingBottom: 24,
    backgroundColor: "rgba(255,255,255,0.94)",
  },
  footerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  footerLabel: {
    fontSize: 12,
    color: "#5B606A",
    marginBottom: 5,
  },
  footerTotal: {
    fontSize: 23,
    fontWeight: "800",
    color: "#000000",
  },
  confirmButton: {
    minWidth: 146,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#000000",
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 999,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 6,
  },
  confirmButtonDisabled: {
    backgroundColor: "#000000",
    opacity: 0.7,
  },
  confirmButtonText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  legalText: {
    marginTop: 9,
    fontSize: 11,
    lineHeight: 15,
    color: "#6B7280",
    textAlign: "center",
  },
});
