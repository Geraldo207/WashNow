import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Mapbox, { Camera, LocationPuck, MapView, MarkerView } from "@rnmapbox/maps";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { createMobileBooking } from "../../services/firestore/bookings";
import { acceptJob, getJobById, updateJobStatus } from "../../services/firestore/jobs";
import { createPayment, updatePaymentStatus } from "../../services/firestore/payments";

const { width, height } = Dimensions.get("window");
const RETRY_AFTER_SECONDS = 150;
const PAYMENT_WINDOW_SECONDS = 300;
const SAVED_PAYMENT_KEY = "@washnow_mobile_payment_method";

Mapbox.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_API_KEY || "");

type MatchStatus = "searching" | "found" | "retry";
type SheetState =
  | "washer_found"
  | "select_payment"
  | "momo_input"
  | "payment_processing"
  | "payment_failed"
  | "expired";
type PaymentType = "momo" | "card";
type MomoNetwork = "MTN Mobile Money" | "Telecel Cash" | "AirtelTigo Money";

const MOCK_WASHER = {
  id: "washer_001",
  name: "Kofi Mensah",
  rating: 4.9,
  totalRatings: 120,
  vehicle: "Toyota Corolla",
  licensePlate: "GR-1234-20",
  distance: 3.2,
  eta: 8,
  phone: "+233244123456",
};

const MOMO_NETWORKS: MomoNetwork[] = [
  "MTN Mobile Money",
  "Telecel Cash",
  "AirtelTigo Money",
];

const formatTimer = (seconds: number) => {
  const safeSeconds = Math.max(0, seconds);
  const minutes = Math.floor(safeSeconds / 60)
    .toString()
    .padStart(2, "0");
  const remainingSeconds = (safeSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainingSeconds}`;
};

const formatCurrency = (amount?: number) => `GHS ${Math.round(amount || 0)}`;

const normalizeGhanaPhone = (value: string) => {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("233")) return `0${digits.slice(3)}`;
  return digits;
};

const isValidGhanaPhone = (value: string) =>
  /^0(20|24|26|27|50|54|55|56|57|59)\d{7}$/.test(normalizeGhanaPhone(value));

const detectMomoNetwork = (value: string): MomoNetwork | null => {
  const normalized = normalizeGhanaPhone(value);
  const prefix = normalized.slice(0, 3);

  if (["024", "054", "055", "059"].includes(prefix)) return "MTN Mobile Money";
  if (["020", "050"].includes(prefix)) return "Telecel Cash";
  if (["026", "027", "056", "057"].includes(prefix)) return "AirtelTigo Money";
  return null;
};

const formatCompactDateTime = (dateTime?: string) => {
  if (!dateTime) return "Today";

  const date = new Date(dateTime);
  if (Number.isNaN(date.getTime())) return "Today";

  const today = new Date();
  const isToday = date.toDateString() === today.toDateString();
  const day = isToday
    ? "Today"
    : date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const time = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  return `${day}, ${time}`;
};

const getShortLocation = (address?: string) => {
  if (!address) return "Location set";
  const parts = address
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.slice(0, 2).join(", ") || address;
};

export default function FindingWasherScreen() {
  const params = useLocalSearchParams<{
    jobId?: string;
    paymentMethod?: string;
  }>();

  const [status, setStatus] = useState<MatchStatus>("searching");
  const [sheetState, setSheetState] = useState<SheetState>("washer_found");
  const [washer, setWasher] = useState<any>(null);
  const [job, setJob] = useState<any>(null);
  const [isCreatingBooking, setIsCreatingBooking] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [paymentSecondsLeft, setPaymentSecondsLeft] = useState(PAYMENT_WINDOW_SECONDS);
  const [selectedPaymentType, setSelectedPaymentType] = useState<PaymentType>(
    params.paymentMethod === "card" ? "card" : "momo",
  );
  const [momoNumber, setMomoNumber] = useState("");
  const [momoNetwork, setMomoNetwork] = useState<MomoNetwork>("MTN Mobile Money");
  const [momoError, setMomoError] = useState("");

  const matchingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const elapsedTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const paymentTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const rotation = useSharedValue(0);
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0.35);

  const [userLocation] = useState({
    latitude: 5.6037,
    longitude: -0.187,
  });

  const [washerLocation] = useState({
    latitude: 5.607,
    longitude: -0.183,
  });

  const userCoordinate: [number, number] = [
    userLocation.longitude,
    userLocation.latitude,
  ];
  const washerCoordinate: [number, number] = [
    washerLocation.longitude,
    washerLocation.latitude,
  ];
  const mapCenterCoordinate: [number, number] = useMemo(
    () => [
      (userCoordinate[0] + washerCoordinate[0]) / 2,
      (userCoordinate[1] + washerCoordinate[1]) / 2,
    ],
    [userCoordinate, washerCoordinate],
  );

  const bookingSummary = useMemo(() => {
    const vehicleName = job?.vehicleName || "Toyota Corolla";
    const vehicleType = job?.vehicleType || "Sedan";
    const vehicleDetails = `${vehicleType} • ${job?.vehicleColor || "Black"}`;

    return [
      {
        icon: "car-sport-outline" as const,
        label: "Vehicle",
        value: `${vehicleName} (${vehicleDetails})`,
      },
      {
        icon: "water-outline" as const,
        label: "Service",
        value: job?.packageName || "Premium Wash",
      },
      {
        icon: "calendar-outline" as const,
        label: "Date & Time",
        value: formatCompactDateTime(job?.dateTime),
      },
      {
        icon: "location-outline" as const,
        label: "Location",
        value: getShortLocation(job?.location?.address),
      },
    ];
  }, [job]);

  const clearSearchTimers = useCallback(() => {
    if (matchingTimerRef.current) {
      clearTimeout(matchingTimerRef.current);
      matchingTimerRef.current = null;
    }

    if (elapsedTimerRef.current) {
      clearInterval(elapsedTimerRef.current);
      elapsedTimerRef.current = null;
    }
  }, []);

  const clearPaymentTimer = useCallback(() => {
    if (paymentTimerRef.current) {
      clearInterval(paymentTimerRef.current);
      paymentTimerRef.current = null;
    }
  }, []);

  const startElapsedTimer = useCallback(() => {
    if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current);

    setElapsedSeconds(0);
    elapsedTimerRef.current = setInterval(() => {
      setElapsedSeconds((seconds) => {
        const nextSeconds = seconds + 1;
        if (nextSeconds >= RETRY_AFTER_SECONDS) {
          setStatus((currentStatus) =>
            currentStatus === "searching" ? "retry" : currentStatus,
          );
        }
        return nextSeconds;
      });
    }, 1000);
  }, []);

  const startPaymentWindow = useCallback(() => {
    clearPaymentTimer();
    setPaymentSecondsLeft(PAYMENT_WINDOW_SECONDS);
    setSheetState("washer_found");

    paymentTimerRef.current = setInterval(() => {
      setPaymentSecondsLeft((seconds) => {
        const nextSeconds = seconds - 1;
        if (nextSeconds <= 0) {
          clearPaymentTimer();
          setSheetState("expired");
          return 0;
        }
        return nextSeconds;
      });
    }, 1000);
  }, [clearPaymentTimer]);

  const simulateWasherAcceptance = useCallback(() => {
    if (!params.jobId) return;

    if (matchingTimerRef.current) clearTimeout(matchingTimerRef.current);

    matchingTimerRef.current = setTimeout(async () => {
      const washerData = {
        washerId: MOCK_WASHER.id,
        washerName: MOCK_WASHER.name,
        washerRating: MOCK_WASHER.rating,
        washerPhone: MOCK_WASHER.phone,
        washerVehicle: `${MOCK_WASHER.vehicle} • ${MOCK_WASHER.licensePlate}`,
        eta: MOCK_WASHER.eta,
        distance: MOCK_WASHER.distance,
      };

      await acceptJob(params.jobId!, washerData);
      setWasher(MOCK_WASHER);
      setStatus("found");
      clearSearchTimers();
      startPaymentWindow();
    }, 3000);
  }, [clearSearchTimers, params.jobId, startPaymentWindow]);

  useEffect(() => {
    const loadSavedPayment = async () => {
      try {
        const saved = await AsyncStorage.getItem(SAVED_PAYMENT_KEY);
        if (!saved) return;

        const parsed = JSON.parse(saved);
        if (parsed.type === "card") {
          setSelectedPaymentType("card");
          return;
        }

        if (parsed.type === "momo") {
          setSelectedPaymentType("momo");
          setMomoNumber(parsed.number || "");
          setMomoNetwork(parsed.network || "MTN Mobile Money");
        }
      } catch (error) {
        console.error("Failed to load saved payment method:", error);
      }
    };

    loadSavedPayment();
  }, []);

  useEffect(() => {
    const fetchJobAndSimulate = async () => {
      if (!params.jobId) {
        router.replace("/homescreen");
        return;
      }

      const jobData = await getJobById(params.jobId);
      if (!jobData) {
        Alert.alert("Error", "Job not found");
        router.replace("/homescreen");
        return;
      }

      setJob(jobData);
      setStatus("searching");
      startElapsedTimer();
      simulateWasherAcceptance();
    };

    fetchJobAndSimulate();

    return () => {
      clearSearchTimers();
      clearPaymentTimer();
    };
  }, [
    clearPaymentTimer,
    clearSearchTimers,
    params.jobId,
    simulateWasherAcceptance,
    startElapsedTimer,
  ]);

  useEffect(() => {
    if (status === "searching") {
      rotation.value = withRepeat(withTiming(360, { duration: 1500 }), -1, false);
      pulseScale.value = withRepeat(
        withSequence(withTiming(1.2, { duration: 1200 }), withTiming(1, { duration: 1200 })),
        -1,
        false,
      );
      pulseOpacity.value = withRepeat(
        withSequence(withTiming(0.12, { duration: 1200 }), withTiming(0.35, { duration: 1200 })),
        -1,
        false,
      );
    }
  }, [pulseOpacity, pulseScale, rotation, status]);

  const spinnerStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
    transform: [{ scale: pulseScale.value }],
  }));

  const searchProgressText = useMemo(() => {
    if (status === "retry") return "No washers found. Please retry.";
    if (elapsedSeconds >= 60) return "Expanding the search area";
    if (elapsedSeconds >= 30) return "Still searching nearby washers";
    return "Checking nearby available washers";
  }, [elapsedSeconds, status]);

  const paymentTitle = useMemo(() => {
    if (selectedPaymentType === "card") return "Card Payment";
    if (momoNumber) return `${momoNetwork} • ${momoNumber}`;
    return `${momoNetwork}`;
  }, [momoNetwork, momoNumber, selectedPaymentType]);

  const handleRetrySearch = useCallback(() => {
    setWasher(null);
    setSheetState("washer_found");
    setStatus("searching");
    clearPaymentTimer();
    startElapsedTimer();
    simulateWasherAcceptance();
  }, [clearPaymentTimer, simulateWasherAcceptance, startElapsedTimer]);

  const handleCancelRequest = () => {
    Alert.alert(
      "Cancel request?",
      `${washer?.name || "Your washer"} will be released and you'll need to search again.`,
      [
        { text: "Keep request", style: "cancel" },
        {
          text: "Cancel request",
          style: "destructive",
          onPress: async () => {
            clearSearchTimers();
            clearPaymentTimer();
            if (params.jobId) await updateJobStatus(params.jobId, "rejected");
            router.replace("/homescreen");
          },
        },
      ],
    );
  };

  const handleChangeOptions = () => {
    clearSearchTimers();
    clearPaymentTimer();
    router.back();
  };

  const handleMomoNumberChange = (value: string) => {
    setMomoNumber(value);
    setMomoError("");

    const detectedNetwork = detectMomoNetwork(value);
    if (detectedNetwork) setMomoNetwork(detectedNetwork);
  };

  const handleSaveMomo = async () => {
    if (!momoNumber.trim()) {
      setMomoError("Mobile Money number is required.");
      return;
    }

    if (!isValidGhanaPhone(momoNumber)) {
      setMomoError("Enter a valid Ghana mobile number.");
      return;
    }

    const normalizedNumber = normalizeGhanaPhone(momoNumber);
    setMomoNumber(normalizedNumber);
    setSelectedPaymentType("momo");
    await AsyncStorage.setItem(
      SAVED_PAYMENT_KEY,
      JSON.stringify({
        type: "momo",
        number: normalizedNumber,
        network: momoNetwork,
      }),
    );
    setSheetState("washer_found");
  };

  const handleSelectCard = async () => {
    setSelectedPaymentType("card");
    await AsyncStorage.setItem(SAVED_PAYMENT_KEY, JSON.stringify({ type: "card" }));
    setSheetState("washer_found");
  };

  const createBookingAfterPayment = async (paymentId: string) => {
    if (!params.jobId || !job) throw new Error("Job not found");

    setIsCreatingBooking(true);

    let bookingDateTime = job.dateTime ? new Date(job.dateTime) : new Date();
    if (Number.isNaN(bookingDateTime.getTime())) bookingDateTime = new Date();

    const bookingId = await createMobileBooking({
      type: "mobile",
      userId: job.userId,
      vehicleId: job.vehicleId,
      vehicleName: job.vehicleName,
      packageId: job.packageId,
      packageName: job.packageName,
      packagePrice: job.packagePrice,
      serviceFee: job.serviceFee,
      tax: job.tax,
      total: job.total,
      dateTime: bookingDateTime,
      location: job.location,
      paymentMethod:
        selectedPaymentType === "card" ? "card" : "mobile-money",
      paymentStatus: "paid",
      promoCode: job.promoCode,
      discountAmount: job.discountAmount,
    });

    await updatePaymentStatus(paymentId, "success", `txn_${Date.now()}`);
    await updateJobStatus(params.jobId, "expired");

    router.replace({
      pathname: "/mobilebookings/bookingconfirm",
      params: { bookingId },
    });
  };

  const handleSecurePayment = async () => {
    if (!params.jobId || !job || sheetState === "expired") return;

    if (selectedPaymentType === "momo" && !isValidGhanaPhone(momoNumber)) {
      setSheetState("momo_input");
      return;
    }

    setSheetState("payment_processing");

    try {
      const paymentId = await createPayment({
        bookingId: "",
        userId: job.userId,
        amount: job.total,
        paymentMethod: selectedPaymentType === "card" ? "card" : "mobile-money",
      });

      await updatePaymentStatus(paymentId, "processing");
      await new Promise((resolve) => setTimeout(resolve, 2200));
      await createBookingAfterPayment(paymentId);
    } catch (error: any) {
      console.error("Error processing payment:", error);
      setSheetState("payment_failed");
    } finally {
      setIsCreatingBooking(false);
    }
  };

  const renderSheetContent = () => {
    if (status !== "found") {
      return (
        <SearchingSheetContent
          elapsedSeconds={elapsedSeconds}
          isRetry={status === "retry"}
          progressText={searchProgressText}
          spinnerStyle={spinnerStyle}
          onRetry={handleRetrySearch}
          onChangeOptions={handleChangeOptions}
          onCancel={handleCancelRequest}
        />
      );
    }

    switch (sheetState) {
      case "select_payment":
        return (
          <PaymentMethodSelectorContent
            selectedPaymentType={selectedPaymentType}
            onBack={() => setSheetState("washer_found")}
            onSelectMomo={() => {
              setSelectedPaymentType("momo");
              setSheetState("momo_input");
            }}
            onSelectCard={handleSelectCard}
          />
        );
      case "momo_input":
        return (
          <MomoInputContent
            momoNumber={momoNumber}
            momoNetwork={momoNetwork}
            error={momoError}
            onBack={() => setSheetState("washer_found")}
            onNumberChange={handleMomoNumberChange}
            onNetworkChange={setMomoNetwork}
            onSave={handleSaveMomo}
          />
        );
      case "payment_processing":
        return (
          <PaymentProcessingContent
            washerName={washer?.name || "Kofi Mensah"}
            totalAmount={formatCurrency(job?.total)}
          />
        );
      case "payment_failed":
        return (
          <PaymentFailedContent
            onRetry={handleSecurePayment}
            onChangeMethod={() => setSheetState("select_payment")}
            onCancel={handleCancelRequest}
          />
        );
      case "expired":
        return (
          <ExpiredContent
            washerName={washer?.name || "Kofi Mensah"}
            washerRating={washer?.rating || 4.9}
            washerWashes={washer?.totalRatings || 120}
            onRequestAgain={handleRetrySearch}
            onBackHome={() => router.replace("/homescreen")}
          />
        );
      case "washer_found":
      default:
        return (
          <WasherFoundSheet
            washer={washer || MOCK_WASHER}
            countdown={paymentSecondsLeft}
            bookingSummary={bookingSummary}
            paymentTitle={paymentTitle}
            totalAmount={formatCurrency(job?.total)}
            onOpenPayment={() => setSheetState("select_payment")}
            onSecurePayment={handleSecurePayment}
            onCancel={handleCancelRequest}
          />
        );
    }
  };

  const headerTitle = status === "found" ? "Washer found" : "Finding washer";

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.container}
    >
      <MapView
        style={styles.map}
        styleURL="mapbox://styles/mapbox/light-v11"
        logoEnabled={false}
        attributionEnabled={false}
        compassEnabled={false}
      >
        <Camera
          centerCoordinate={status === "found" ? mapCenterCoordinate : userCoordinate}
          zoomLevel={status === "found" ? 13.9 : 14.2}
        />
        <LocationPuck puckBearingEnabled puckBearing="heading" />
        <MarkerView coordinate={userCoordinate}>
          <MapPin icon="person" label="You" />
        </MarkerView>
        {status === "found" && (
          <MarkerView coordinate={washerCoordinate}>
            <MapPin icon="person" label={washer?.name?.split(" ")[0] || "Kofi"} emphasized />
          </MarkerView>
        )}
      </MapView>

      <View style={styles.topHeader}>
        <TouchableOpacity
          style={styles.headerBack}
          onPress={status === "found" ? handleCancelRequest : handleCancelRequest}
          activeOpacity={0.76}
        >
          <Ionicons name="chevron-back" size={24} color="#000000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{headerTitle}</Text>
        <View style={styles.headerSpacer} />
      </View>

      {status === "searching" && (
        <View pointerEvents="none" style={styles.searchPulseWrap}>
          <Animated.View style={[styles.pulseRing, pulseStyle]} />
          <View style={styles.searchPulseIcon}>
            <Ionicons name="search" size={24} color="#FFFFFF" />
          </View>
        </View>
      )}

      <Animated.View entering={FadeInUp.duration(450)} style={styles.sheet}>
        <View style={styles.dragHandle} />
        <ScrollView
          style={styles.sheetScroll}
          contentContainerStyle={styles.sheetScrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
        >
          {renderSheetContent()}
        </ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

function MapPin({
  icon,
  label,
  emphasized,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  emphasized?: boolean;
}) {
  return (
    <View style={styles.mapPinWrap}>
      <View style={[styles.mapPin, emphasized && styles.mapPinEmphasized]}>
        <Ionicons name={icon} size={18} color="#FFFFFF" />
      </View>
      <View style={styles.mapPinDot} />
      <Text style={styles.mapPinLabel}>{label}</Text>
    </View>
  );
}

function SearchingSheetContent({
  elapsedSeconds,
  isRetry,
  progressText,
  spinnerStyle,
  onRetry,
  onChangeOptions,
  onCancel,
}: {
  elapsedSeconds: number;
  isRetry: boolean;
  progressText: string;
  spinnerStyle: any;
  onRetry: () => void;
  onChangeOptions: () => void;
  onCancel: () => void;
}) {
  return (
    <View style={styles.searchSheetContent}>
      <View style={styles.searchStatusRow}>
        {isRetry ? (
          <View style={styles.statusIcon}>
            <Ionicons name="alert-circle-outline" size={22} color="#000000" />
          </View>
        ) : (
          <Animated.View style={[styles.inlineSpinner, spinnerStyle]}>
            <View style={styles.spinnerDot} />
          </Animated.View>
        )}
        <View style={styles.searchCopy}>
          <Text style={styles.sheetTitle}>
            {isRetry ? "No washers found" : "Finding nearby washers"}
          </Text>
          <Text style={styles.sheetSubtitle}>{progressText}</Text>
        </View>
        <Text style={styles.elapsedText}>{formatTimer(elapsedSeconds)}</Text>
      </View>

      <View style={styles.compactNote}>
        <Ionicons name="lock-closed-outline" size={14} color="#4B5563" />
        <Text style={styles.compactNoteText}>
          We&apos;ll only ask for payment after a washer accepts.
        </Text>
      </View>

      {isRetry ? (
        <View style={styles.actionStack}>
          <PrimaryButton label="Try again" onPress={onRetry} />
          <OutlineButton label="Change options" onPress={onChangeOptions} />
          <TextButton label="Cancel request" onPress={onCancel} />
        </View>
      ) : (
        <TextButton label="Cancel request" onPress={onCancel} />
      )}
    </View>
  );
}

function WasherFoundSheet({
  washer,
  countdown,
  bookingSummary,
  paymentTitle,
  totalAmount,
  onOpenPayment,
  onSecurePayment,
  onCancel,
}: {
  washer: any;
  countdown: number;
  bookingSummary: Array<{
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    value: string;
  }>;
  paymentTitle: string;
  totalAmount: string;
  onOpenPayment: () => void;
  onSecurePayment: () => void;
  onCancel: () => void;
}) {
  return (
    <Animated.View entering={FadeIn.duration(180)} style={styles.contentWrap}>
      <View style={styles.foundHero}>
        <View style={styles.clockIcon}>
          <Ionicons name="time-outline" size={23} color="#000000" />
        </View>
        <View style={styles.foundHeroCopy}>
          <Text style={styles.sheetTitle}>{washer.name} accepted your wash</Text>
          <Text style={styles.sheetSubtitle}>
            Pay within {formatTimer(countdown)} to confirm your booking
          </Text>
        </View>
        <View style={styles.timerBox}>
          <Text style={styles.countdownText}>{formatTimer(countdown)}</Text>
        </View>
      </View>

      <View style={styles.sectionDivider} />

      <View style={styles.washerRow}>
        <View style={styles.avatarCircle}>
          <Ionicons name="person" size={34} color="#8A8A8A" />
        </View>
        <View style={styles.washerCopy}>
          <Text style={styles.washerName}>{washer.name}</Text>
          <View style={styles.metaRow}>
            <Ionicons name="star" size={13} color="#000000" />
            <Text style={styles.metaText}>
              {washer.rating}  •  {washer.totalRatings} washes
            </Text>
          </View>
          <Text style={styles.distanceText}>{washer.distance} km away</Text>
          <View style={styles.addressNote}>
            <Ionicons name="information-circle-outline" size={13} color="#6B7280" />
            <Text style={styles.addressNoteText}>
              Exact address will be shared after payment
            </Text>
          </View>
        </View>
      </View>

      <BookingSummary rows={bookingSummary} />

      <View style={styles.paymentSection}>
        <Text style={styles.sectionTitle}>Payment required</Text>
        <TouchableOpacity
          style={styles.paymentRow}
          onPress={onOpenPayment}
          activeOpacity={0.75}
        >
          <View style={styles.paymentIcon}>
            <Ionicons name="phone-portrait-outline" size={17} color="#FFFFFF" />
          </View>
          <Text style={styles.paymentTitle} numberOfLines={1}>
            {paymentTitle}
          </Text>
          <Text style={styles.paymentAmount}>{totalAmount}</Text>
          <Ionicons name="chevron-forward" size={18} color="#000000" />
        </TouchableOpacity>
        <View style={styles.compactNote}>
          <Ionicons name="lock-closed" size={13} color="#4B5563" />
          <Text style={styles.compactNoteText}>
            Your washer will start moving after payment is secured
          </Text>
        </View>
      </View>

      <PrimaryButton icon="lock-closed" label="Secure Payment" onPress={onSecurePayment} />
      <TextButton label="Cancel request" onPress={onCancel} />
    </Animated.View>
  );
}

function PaymentMethodSelectorContent({
  selectedPaymentType,
  onBack,
  onSelectMomo,
  onSelectCard,
}: {
  selectedPaymentType: PaymentType;
  onBack: () => void;
  onSelectMomo: () => void;
  onSelectCard: () => void;
}) {
  return (
    <Animated.View entering={FadeIn.duration(180)} style={styles.contentWrap}>
      <SheetBackHeader title="Select payment method" onBack={onBack} />
      <View style={styles.optionCard}>
        <PaymentOption
          title="Mobile Money"
          subtitle="MTN, Telecel, AirtelTigo"
          selected={selectedPaymentType === "momo"}
          onPress={onSelectMomo}
        />
        <View style={styles.thinDivider} />
        <PaymentOption
          title="Card"
          subtitle="Visa, Mastercard"
          selected={selectedPaymentType === "card"}
          onPress={onSelectCard}
        />
      </View>
    </Animated.View>
  );
}

function MomoInputContent({
  momoNumber,
  momoNetwork,
  error,
  onBack,
  onNumberChange,
  onNetworkChange,
  onSave,
}: {
  momoNumber: string;
  momoNetwork: MomoNetwork;
  error: string;
  onBack: () => void;
  onNumberChange: (value: string) => void;
  onNetworkChange: (network: MomoNetwork) => void;
  onSave: () => void;
}) {
  return (
    <Animated.View entering={FadeIn.duration(180)} style={styles.contentWrap}>
      <SheetBackHeader title="Pay with Mobile Money" onBack={onBack} />
      <Text style={styles.centerSubtitle}>
        Enter your number to receive a payment prompt
      </Text>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Mobile Money number</Text>
        <View style={[styles.inputShell, error ? styles.inputShellError : null]}>
          <Ionicons name="call-outline" size={18} color="#4B5563" />
          <TextInput
            value={momoNumber}
            onChangeText={onNumberChange}
            keyboardType="phone-pad"
            placeholder="024 123 4567"
            placeholderTextColor="#9CA3AF"
            style={styles.phoneInput}
          />
        </View>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Network</Text>
        <View style={styles.networkGrid}>
          {MOMO_NETWORKS.map((network) => (
            <TouchableOpacity
              key={network}
              style={[
                styles.networkButton,
                momoNetwork === network && styles.networkButtonSelected,
              ]}
              onPress={() => onNetworkChange(network)}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.networkText,
                  momoNetwork === network && styles.networkTextSelected,
                ]}
              >
                {network}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.compactNote}>
        <Ionicons name="lock-closed" size={13} color="#4B5563" />
        <Text style={styles.compactNoteText}>
          You will receive a prompt to approve this payment.
        </Text>
      </View>
      <PrimaryButton label="Save payment method" onPress={onSave} />
    </Animated.View>
  );
}

function PaymentProcessingContent({
  washerName,
  totalAmount,
}: {
  washerName: string;
  totalAmount: string;
}) {
  return (
    <Animated.View entering={FadeIn.duration(180)} style={styles.processingWrap}>
      <View style={styles.processingRing}>
        <ActivityIndicator size="large" color="#000000" />
        <View style={styles.processingLock}>
          <Ionicons name="lock-closed" size={22} color="#000000" />
        </View>
      </View>
      <Text style={styles.processingTitle}>Sending payment request...</Text>
      <Text style={styles.centerSubtitle}>Approve the prompt on your phone</Text>
      <View style={styles.paymentToCard}>
        <View>
          <Text style={styles.microLabel}>Payment to</Text>
          <Text style={styles.paymentToName}>{washerName}</Text>
        </View>
        <Text style={styles.paymentToAmount}>{totalAmount}</Text>
      </View>
      <OutlineButton label="Cancel payment" onPress={() => {}} disabled />
    </Animated.View>
  );
}

function PaymentFailedContent({
  onRetry,
  onChangeMethod,
  onCancel,
}: {
  onRetry: () => void;
  onChangeMethod: () => void;
  onCancel: () => void;
}) {
  return (
    <Animated.View entering={FadeIn.duration(180)} style={styles.contentWrap}>
      <View style={styles.failedIcon}>
        <Ionicons name="close" size={30} color="#000000" />
      </View>
      <Text style={styles.centerTitle}>Payment failed</Text>
      <Text style={styles.centerSubtitle}>
        Please try again or choose another method.
      </Text>
      <View style={styles.actionStack}>
        <PrimaryButton label="Try again" onPress={onRetry} />
        <OutlineButton label="Change payment method" onPress={onChangeMethod} />
        <TextButton label="Cancel request" onPress={onCancel} />
      </View>
    </Animated.View>
  );
}

function ExpiredContent({
  washerName,
  washerRating,
  washerWashes,
  onRequestAgain,
  onBackHome,
}: {
  washerName: string;
  washerRating: number;
  washerWashes: number;
  onRequestAgain: () => void;
  onBackHome: () => void;
}) {
  return (
    <Animated.View entering={FadeIn.duration(180)} style={styles.contentWrap}>
      <View style={styles.failedIcon}>
        <Ionicons name="time-outline" size={31} color="#000000" />
      </View>
      <Text style={styles.centerTitle}>Time expired</Text>
      <Text style={styles.centerSubtitle}>Please request again.</Text>
      <View style={styles.expiredWasherCard}>
        <View style={styles.smallAvatar}>
          <Ionicons name="person" size={22} color="#8A8A8A" />
        </View>
        <View>
          <Text style={styles.expiredWasherName}>{washerName}</Text>
          <Text style={styles.metaText}>
            ★ {washerRating}  •  {washerWashes} washes
          </Text>
        </View>
      </View>
      <PrimaryButton label="Request again" onPress={onRequestAgain} />
      <TextButton label="Back to home" onPress={onBackHome} />
    </Animated.View>
  );
}

function BookingSummary({
  rows,
}: {
  rows: Array<{
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    value: string;
  }>;
}) {
  return (
    <View style={styles.summaryCard}>
      <Text style={styles.sectionTitle}>Booking summary</Text>
      {rows.map((row, index) => (
        <View key={row.label}>
          <View style={styles.summaryRow}>
            <Ionicons name={row.icon} size={17} color="#000000" />
            <Text style={styles.summaryLabel}>{row.label}</Text>
            <Text style={styles.summaryValue} numberOfLines={1}>
              {row.value}
            </Text>
          </View>
          {index < rows.length - 1 && <View style={styles.summaryDivider} />}
        </View>
      ))}
    </View>
  );
}

function SheetBackHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={styles.sheetBackHeader}>
      <TouchableOpacity style={styles.sheetBackButton} onPress={onBack} activeOpacity={0.72}>
        <Ionicons name="chevron-back" size={22} color="#000000" />
      </TouchableOpacity>
      <Text style={styles.sheetBackTitle}>{title}</Text>
      <View style={styles.sheetBackSpacer} />
    </View>
  );
}

function PaymentOption({
  title,
  subtitle,
  selected,
  onPress,
}: {
  title: string;
  subtitle: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.paymentOption} onPress={onPress} activeOpacity={0.75}>
      <View style={[styles.radio, selected && styles.radioSelected]}>
        {selected && <View style={styles.radioDot} />}
      </View>
      <View style={styles.optionCopy}>
        <Text style={styles.optionTitle}>{title}</Text>
        <Text style={styles.optionSubtitle}>{subtitle}</Text>
      </View>
    </TouchableOpacity>
  );
}

function PrimaryButton({
  label,
  onPress,
  icon,
}: {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <TouchableOpacity style={styles.primaryButton} onPress={onPress} activeOpacity={0.86}>
      {icon && <Ionicons name={icon} size={19} color="#FFFFFF" />}
      <Text style={styles.primaryButtonText}>{label}</Text>
    </TouchableOpacity>
  );
}

function OutlineButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[styles.outlineButton, disabled && styles.disabledButton]}
      onPress={onPress}
      activeOpacity={0.8}
      disabled={disabled}
    >
      <Text style={styles.outlineButtonText}>{label}</Text>
    </TouchableOpacity>
  );
}

function TextButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.textButton} onPress={onPress} activeOpacity={0.72}>
      <Text style={styles.textButtonLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  map: {
    width,
    height,
  },
  topHeader: {
    position: "absolute",
    top: 48,
    left: 22,
    right: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerBack: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#000000",
  },
  headerSpacer: {
    width: 46,
  },
  searchPulseWrap: {
    position: "absolute",
    top: height * 0.35,
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  pulseRing: {
    position: "absolute",
    width: 156,
    height: 156,
    borderRadius: 78,
    backgroundColor: "#000000",
  },
  searchPulseIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  mapPinWrap: {
    alignItems: "center",
  },
  mapPin: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#111111",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  mapPinEmphasized: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#000000",
  },
  mapPinDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#000000",
    marginTop: 2,
  },
  mapPinLabel: {
    marginTop: 3,
    fontSize: 12,
    fontWeight: "700",
    color: "#000000",
  },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: height * 0.64,
    minHeight: height * 0.27,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === "ios" ? 34 : 22,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 14,
  },
  sheetScroll: {
    flexGrow: 0,
    maxHeight: height * 0.64 - 55,
  },
  sheetScrollContent: {
    paddingBottom: Platform.OS === "ios" ? 8 : 18,
  },
  dragHandle: {
    alignSelf: "center",
    width: 54,
    height: 5,
    borderRadius: 999,
    backgroundColor: "#D1D5DB",
    marginBottom: 16,
  },
  searchSheetContent: {
    gap: 14,
  },
  searchStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  inlineSpinner: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 4,
    borderColor: "#D1D5DB",
    borderTopColor: "#000000",
  },
  spinnerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#000000",
    position: "absolute",
    right: 1,
    top: 3,
  },
  statusIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F4F6",
  },
  searchCopy: {
    flex: 1,
  },
  sheetTitle: {
    fontSize: 19,
    lineHeight: 24,
    fontWeight: "800",
    color: "#000000",
  },
  sheetSubtitle: {
    marginTop: 3,
    fontSize: 13,
    lineHeight: 18,
    color: "#4B5563",
  },
  elapsedText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#000000",
  },
  compactNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  compactNoteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
    color: "#4B5563",
  },
  contentWrap: {
    gap: 14,
  },
  foundHero: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  clockIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  foundHeroCopy: {
    flex: 1,
  },
  timerBox: {
    minWidth: 82,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    paddingVertical: 10,
    paddingHorizontal: 11,
    alignItems: "center",
  },
  countdownText: {
    fontSize: 24,
    fontWeight: "900",
    color: "#000000",
  },
  sectionDivider: {
    height: 1,
    backgroundColor: "#E5E7EB",
  },
  washerRow: {
    flexDirection: "row",
    gap: 13,
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#F0F0F0",
    alignItems: "center",
    justifyContent: "center",
  },
  washerCopy: {
    flex: 1,
    minWidth: 0,
  },
  washerName: {
    fontSize: 18,
    fontWeight: "800",
    color: "#000000",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 5,
  },
  metaText: {
    fontSize: 13,
    color: "#111111",
  },
  distanceText: {
    marginTop: 5,
    fontSize: 13,
    color: "#111111",
  },
  addressNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 7,
  },
  addressNoteText: {
    flex: 1,
    fontSize: 12,
    color: "#6B7280",
  },
  summaryCard: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#000000",
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 30,
  },
  summaryLabel: {
    width: 86,
    fontSize: 13,
    color: "#111111",
  },
  summaryValue: {
    flex: 1,
    fontSize: 13,
    color: "#000000",
    textAlign: "right",
  },
  summaryDivider: {
    height: 1,
    backgroundColor: "#E5E7EB",
    marginLeft: 27,
  },
  paymentSection: {
    gap: 10,
  },
  paymentRow: {
    minHeight: 58,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  paymentIcon: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  paymentTitle: {
    flex: 1,
    fontSize: 15,
    color: "#000000",
  },
  paymentAmount: {
    fontSize: 14,
    fontWeight: "800",
    color: "#000000",
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: 12,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  textButton: {
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  textButtonLabel: {
    color: "#000000",
    fontSize: 15,
    fontWeight: "800",
  },
  outlineButton: {
    minHeight: 50,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#BFC4CC",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  outlineButtonText: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "800",
  },
  disabledButton: {
    opacity: 0.45,
  },
  sheetBackHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sheetBackButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetBackTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#000000",
  },
  sheetBackSpacer: {
    width: 36,
  },
  optionCard: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 14,
    overflow: "hidden",
  },
  paymentOption: {
    minHeight: 70,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#9CA3AF",
    alignItems: "center",
    justifyContent: "center",
  },
  radioSelected: {
    borderColor: "#000000",
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#000000",
  },
  optionCopy: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#000000",
  },
  optionSubtitle: {
    marginTop: 3,
    fontSize: 12,
    color: "#4B5563",
  },
  thinDivider: {
    height: 1,
    backgroundColor: "#E5E7EB",
  },
  centerSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    color: "#4B5563",
    textAlign: "center",
  },
  inputGroup: {
    gap: 7,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: "#000000",
  },
  inputShell: {
    height: 52,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#9CA3AF",
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 12,
  },
  inputShellError: {
    borderColor: "#000000",
    borderWidth: 2,
  },
  phoneInput: {
    flex: 1,
    paddingVertical: 0,
    fontSize: 15,
    color: "#000000",
  },
  errorText: {
    fontSize: 12,
    color: "#000000",
    fontWeight: "700",
  },
  networkGrid: {
    gap: 8,
  },
  networkButton: {
    minHeight: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    justifyContent: "center",
    paddingHorizontal: 12,
    backgroundColor: "#FFFFFF",
  },
  networkButtonSelected: {
    borderColor: "#000000",
    backgroundColor: "#F3F4F6",
  },
  networkText: {
    fontSize: 13,
    color: "#111111",
  },
  networkTextSelected: {
    fontWeight: "800",
    color: "#000000",
  },
  processingWrap: {
    alignItems: "center",
    gap: 15,
  },
  processingRing: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 3,
    borderColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
  },
  processingLock: {
    position: "absolute",
  },
  processingTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#000000",
  },
  paymentToCard: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  microLabel: {
    fontSize: 11,
    color: "#6B7280",
    marginBottom: 5,
  },
  paymentToName: {
    fontSize: 15,
    fontWeight: "800",
    color: "#000000",
  },
  paymentToAmount: {
    fontSize: 15,
    fontWeight: "800",
    color: "#000000",
  },
  failedIcon: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 2,
    borderColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  centerTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#000000",
    textAlign: "center",
  },
  actionStack: {
    gap: 10,
  },
  expiredWasherCard: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  smallAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F0F0F0",
    alignItems: "center",
    justifyContent: "center",
  },
  expiredWasherName: {
    fontSize: 15,
    fontWeight: "800",
    color: "#000000",
  },
});
