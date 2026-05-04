import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import CustomerBottomNav from "../components/CustomerBottomNav";
import {
  Booking,
  getActiveBookings,
  getUserBookings,
} from "../services/firestore/bookings";
import { getCurrentUserData, UserData } from "../services/firestore/users";
import { getUserVehicles, Vehicle } from "../services/firestore/vehicles";

type MobileBookingWithVehicle = Booking & { vehicleDisplay?: string };
type QuickAction = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
};

function isMobileBooking(booking: Booking): booking is Booking {
  return booking.type === "mobile";
}

function isBayBooking(booking: Booking): booking is Booking {
  return booking.type === "bay";
}

const toDate = (dateTime: unknown): Date | null => {
  if (!dateTime) return null;

  if (
    typeof dateTime === "object" &&
    dateTime !== null &&
    "toDate" in dateTime &&
    typeof (dateTime as { toDate: () => Date }).toDate === "function"
  ) {
    return (dateTime as { toDate: () => Date }).toDate();
  }

  if (
    typeof dateTime === "object" &&
    dateTime !== null &&
    "seconds" in dateTime &&
    typeof (dateTime as { seconds: number }).seconds === "number"
  ) {
    return new Date((dateTime as { seconds: number }).seconds * 1000);
  }

  const date = new Date(dateTime as string | number | Date);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatVehicleDate = (dateTime: unknown) => {
  const date = toDate(dateTime);
  if (!date) return "Not yet";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const formatTime = (dateTime: unknown) => {
  const date = toDate(dateTime);
  if (!date) return "Time pending";

  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

function BookBottomSheet({
  visible,
  onClose,
  bayDisabled,
}: {
  visible: boolean;
  onClose: () => void;
  bayDisabled: boolean;
}) {
  const translateY = useSharedValue(520);

  useEffect(() => {
    translateY.value = visible
      ? withSpring(0, { damping: 22, stiffness: 190 })
      : withTiming(520, { duration: 240 });
  }, [translateY, visible]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <Animated.View style={[styles.bottomSheet, animatedStyle]}>
          <TouchableOpacity activeOpacity={1}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Choose wash type</Text>

            <TouchableOpacity
              style={styles.sheetOption}
              onPress={() => {
                onClose();
                router.push("/mobilebookings");
              }}
              activeOpacity={0.86}
            >
              <View style={styles.sheetIconGold}>
                <Ionicons name="sparkles" size={24} color="#B48A00" />
              </View>
              <View style={styles.sheetOptionText}>
                <Text style={styles.sheetOptionTitle}>Mobile wash</Text>
                <Text style={styles.sheetOptionSubtitle}>
                  We come to you - 30 to 45 mins
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#111827" />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.sheetOption, bayDisabled && styles.sheetDisabled]}
              onPress={() => {
                if (bayDisabled) return;
                onClose();
                router.push("/baybookings");
              }}
              disabled={bayDisabled}
              activeOpacity={bayDisabled ? 1 : 0.86}
            >
              <View style={styles.sheetIconBlue}>
                <Ionicons
                  name="car-sport"
                  size={24}
                  color={bayDisabled ? "#6B7280" : "#276EF1"}
                />
              </View>
              <View style={styles.sheetOptionText}>
                <Text
                  style={[
                    styles.sheetOptionTitle,
                    bayDisabled && styles.sheetDisabledText,
                  ]}
                >
                  Bay wash
                </Text>
                <Text style={styles.sheetOptionSubtitle}>
                  {bayDisabled
                    ? "Finish current bay wash first"
                    : "Visit our bay - 20 to 30 mins"}
                </Text>
              </View>
              {!bayDisabled && (
                <Ionicons name="chevron-forward" size={18} color="#111827" />
              )}
            </TouchableOpacity>
          </TouchableOpacity>
        </Animated.View>
      </TouchableOpacity>
    </Modal>
  );
}

export default function HomeScreen() {
  const [user, setUser] = useState<UserData | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [activeMobileBookings, setActiveMobileBookings] = useState<
    MobileBookingWithVehicle[]
  >([]);
  const [activeBayBookings, setActiveBayBookings] = useState<Booking[]>([]);
  const [lastWashByVehicle, setLastWashByVehicle] = useState<
    Record<string, string>
  >({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showBookSheet, setShowBookSheet] = useState(false);

  const hasActiveBay = activeBayBookings.length > 0;
  const activeBooking = activeMobileBookings[0] || activeBayBookings[0] || null;
  const hasActiveWash = Boolean(activeBooking);
  const primaryVehicle = vehicles.find((vehicle) => vehicle.isPrimary) || vehicles[0];

  const fetchUserData = async () => {
    try {
      const userData = await getCurrentUserData();
      setUser(userData);

      if (!userData?.id) {
        setVehicles([]);
        setActiveMobileBookings([]);
        setActiveBayBookings([]);
        setLastWashByVehicle({});
        return;
      }

      const userVehicles = await getUserVehicles(userData.id);
      const allActiveBookings = await getActiveBookings(userData.id);
      const allBookings = await getUserBookings(userData.id);

      const vehiclesMap = new Map<string, string>();
      userVehicles.forEach((vehicle) => {
        vehiclesMap.set(vehicle.id, `${vehicle.make} ${vehicle.model}`);
      });

      const mobile = allActiveBookings.filter(isMobileBooking).map((booking) => ({
        ...booking,
        vehicleDisplay: vehiclesMap.get(booking.vehicleId) || booking.vehicleName,
      }));
      const bay = allActiveBookings.filter(isBayBooking);

      const lastWashMap = allBookings.reduce<Record<string, string>>(
        (acc, booking) => {
          if (booking.status !== "completed" || !booking.vehicleId) {
            return acc;
          }
          if (!acc[booking.vehicleId]) {
            acc[booking.vehicleId] = `${formatVehicleDate(booking.dateTime)} (${
              booking.type === "bay" ? "Bay" : "Mobile"
            })`;
          }
          return acc;
        },
        {},
      );

      setUser(userData);
      setVehicles(userVehicles);
      setActiveMobileBookings(mobile);
      setActiveBayBookings(bay);
      setLastWashByVehicle(lastWashMap);
    } catch (error) {
      console.error("Error fetching home data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchUserData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchUserData();
  };

  const activeBookingMeta = useMemo(() => {
    if (!activeBooking) return null;
    const typeLabel = activeBooking.type === "bay" ? "Bay wash" : "Mobile wash";
    const vehicleName =
      activeBooking.type === "mobile"
        ? activeBooking.vehicleDisplay || activeBooking.vehicleName || "Vehicle"
        : activeBooking.vehicleName || "Vehicle";

    return {
      typeLabel,
      vehicleName,
      packageName: activeBooking.packageName || "Wash package",
      time: formatTime(activeBooking.dateTime),
      status:
        activeBooking.status === "in_progress"
          ? "In progress"
          : activeBooking.status === "confirmed"
            ? "Confirmed"
            : "Scheduled",
    };
  }, [activeBooking]);

  const quickActions: QuickAction[] = [
    {
      icon: "calendar-outline",
      label: "Book wash",
      onPress: () => setShowBookSheet(true),
    },
    {
      icon: "car-outline",
      label: "My garage",
      onPress: () => router.push("./garage"),
    },
    {
      icon: "pricetag-outline",
      label: "Offers",
      onPress: () => router.push("/rewards"),
    },
    {
      icon: "gift-outline",
      label: "Rewards",
      onPress: () => router.push("/rewards"),
    },
  ];

  const handleTrackBooking = () => {
    if (!activeBooking) return;
    if (activeBooking.type === "mobile") {
      router.push({
        pathname: "/trackwasher",
        params: { bookingId: activeBooking.id },
      });
      return;
    }
    router.push("/bookings");
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#050505" />
        <Text style={styles.loadingText}>Loading your dashboard...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <Animated.View
          entering={FadeInDown.duration(420)}
          style={styles.header}
        >
          <View style={styles.headerCopy}>
           
            <Text style={styles.headerTitle}>
              Hello, {user?.firstName || "Guest"}.
            </Text>
            <Text style={styles.headerSubtitle}>
              Let us get your car looking great.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={() => router.push("/profile")}
            activeOpacity={0.76}
          >
            <Ionicons name="notifications-outline" size={21} color="#050505" />
          </TouchableOpacity>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(420).delay(60)}
          style={styles.heroCard}
        >
          {hasActiveWash && activeBookingMeta ? (
            <>
              <View style={styles.heroTopRow}>
                <View>
                  <Text style={styles.eyebrow}>Active wash</Text>
                  <Text style={styles.heroTitle}>{activeBookingMeta.typeLabel}</Text>
                  <Text style={styles.heroSubtitle}>
                    {activeBookingMeta.vehicleName} - {activeBookingMeta.packageName}
                  </Text>
                </View>
                <View style={styles.statusPill}>
                  <Text style={styles.statusPillText}>
                    {activeBookingMeta.status}
                  </Text>
                </View>
              </View>

              <View style={styles.progressRail}>
                {["Waiting", "Washing", "Drying", "Finishing"].map(
                  (step, index) => {
                    const filled =
                      activeBooking.status === "in_progress" ? index <= 1 : index === 0;
                    return (
                      <View key={step} style={styles.progressStep}>
                        <View
                          style={[
                            styles.progressDot,
                            filled && styles.progressDotActive,
                          ]}
                        >
                          <Ionicons
                            name={
                              index === 0
                                ? "time-outline"
                                : index === 1
                                  ? "water-outline"
                                  : index === 2
                                    ? "sparkles-outline"
                                    : "checkmark"
                            }
                            size={13}
                            color={filled ? "#050505" : "#6B7280"}
                          />
                        </View>
                        <Text style={styles.progressLabel}>{step}</Text>
                      </View>
                    );
                  },
                )}
              </View>

              <View style={styles.activeMetaRow}>
                <View style={styles.activeMetaItem}>
                  <Ionicons name="time-outline" size={15} color="#FFFFFF" />
                  <Text style={styles.activeMetaText}>
                    Started at {activeBookingMeta.time}
                  </Text>
                </View>
                <Text style={styles.activeMetaText}>
                  Ref {activeBooking.bookingRef}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.trackRow}
                onPress={handleTrackBooking}
                activeOpacity={0.82}
              >
                <View>
                  <Text style={styles.trackTitle}>Track your wash</Text>
                  <Text style={styles.trackSubtitle}>
                    See live progress and booking details.
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#111827" />
              </TouchableOpacity>
            </>
          ) : (
            <View style={styles.emptyWashContent}>
              <View style={styles.emptyWashIcon}>
                <Ionicons name="car-sport-outline" size={44} color="#050505" />
                <View style={styles.sparkleOne}>
                  <Ionicons name="sparkles" size={13} color="#050505" />
                </View>
                <View style={styles.sparkleTwo}>
                  <Ionicons name="sparkles" size={10} color="#050505" />
                </View>
              </View>
              <Text style={styles.emptyWashTitle}>No active washes</Text>
              <Text style={styles.emptyWashSubtitle}>
                Your car is all clean. Book a wash anytime.
              </Text>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => setShowBookSheet(true)}
                activeOpacity={0.84}
              >
                <Text style={styles.primaryButtonText}>Book a wash</Text>
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(420).delay(120)}
          style={styles.quickSection}
        >
          <Text style={styles.sectionLabel}>Quick actions</Text>
          <View style={styles.quickGrid}>
            {quickActions.map((item) => (
              <TouchableOpacity
                key={item.label}
                style={styles.quickTile}
                onPress={item.onPress}
                activeOpacity={0.78}
              >
                <View style={styles.quickIconBox}>
                  <Ionicons name={item.icon} size={20} color="#111827" />
                </View>
                <Text style={styles.quickLabel}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(420).delay(180)}
          style={styles.promoCard}
        >
          <View style={styles.promoText}>
            <Text style={styles.promoTitle}>Keep it clean. Drive with pride.</Text>
            <Text style={styles.promoSubtitle}>
              {primaryVehicle
                ? `${primaryVehicle.make} ${primaryVehicle.model} is ready for its next wash.`
                : "Book your next wash and get extra rewards."}
            </Text>
            <TouchableOpacity
              style={styles.promoButton}
              onPress={() => setShowBookSheet(true)}
              activeOpacity={0.82}
            >
              <Text style={styles.promoButtonText}>Book now</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.promoVisual}>
            <View style={styles.promoGlow} />
            <Ionicons name="car-sport" size={84} color="#FFFFFF" />
          </View>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(420).delay(240)}
          style={styles.summaryRow}
        >
          <View style={styles.summaryBlock}>
            <Text style={styles.summaryValue}>{vehicles.length}</Text>
            <Text style={styles.summaryLabel}>Garage</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryBlock}>
            <Text style={styles.summaryValue}>{user?.rewardsPoints || 0}</Text>
            <Text style={styles.summaryLabel}>Points</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryBlock}>
            <Text style={styles.summaryValue}>
              {primaryVehicle && lastWashByVehicle[primaryVehicle.id]
                ? "Done"
                : "New"}
            </Text>
            <Text style={styles.summaryLabel}>Last wash</Text>
          </View>
        </Animated.View>
      </ScrollView>

      <CustomerBottomNav activeTab="home" />

      <BookBottomSheet
        visible={showBookSheet}
        onClose={() => setShowBookSheet(false)}
        bayDisabled={hasActiveBay}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  loadingText: {
    marginTop: 12,
    color: "#6B7280",
    fontSize: 14,
    fontWeight: "600",
  },
  scrollView: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 124,
  },
  header: {
    minHeight: 84,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingTop: 18,
    marginBottom: 12,
  },
  headerCopy: {
    flex: 1,
    paddingRight: 14,
  },
  timeText: {
    color: "#111827",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 10,
  },
  headerTitle: {
    color: "#050505",
    fontSize: 21,
    fontWeight: "800",
    lineHeight: 27,
  },
  headerSubtitle: {
    color: "#6B7280",
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 19,
    marginTop: 2,
  },
  headerIconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  heroCard: {
    minHeight: 228,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#FFFFFF",
    padding: 14,
    marginBottom: 20,
  },
  heroTopRow: {
    minHeight: 58,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 16,
  },
  eyebrow: {
    color: "#9CA3AF",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginBottom: 5,
  },
  heroTitle: {
    color: "#050505",
    fontSize: 19,
    fontWeight: "800",
    lineHeight: 24,
  },
  heroSubtitle: {
    color: "#4B5563",
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 17,
    marginTop: 2,
  },
  statusPill: {
    height: 26,
    borderRadius: 13,
    backgroundColor: "#050505",
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  statusPillText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },
  progressRail: {
    minHeight: 74,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    backgroundColor: "#050505",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 14,
    marginBottom: 10,
  },
  progressStep: {
    width: 64,
    alignItems: "center",
    gap: 7,
  },
  progressDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.28)",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#111827",
  },
  progressDotActive: {
    backgroundColor: "#FFFFFF",
    borderColor: "#FFFFFF",
  },
  progressLabel: {
    color: "#D1D5DB",
    fontSize: 9,
    fontWeight: "700",
    textAlign: "center",
  },
  activeMetaRow: {
    minHeight: 24,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  activeMetaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  activeMetaText: {
    color: "#111827",
    fontSize: 11,
    fontWeight: "700",
  },
  trackRow: {
    minHeight: 60,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 13,
    backgroundColor: "#FFFFFF",
  },
  trackTitle: {
    color: "#050505",
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 3,
  },
  trackSubtitle: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "500",
  },
  emptyWashContent: {
    flex: 1,
    minHeight: 198,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
  },
  emptyWashIcon: {
    width: 86,
    height: 70,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 9,
  },
  sparkleOne: {
    position: "absolute",
    top: 1,
    left: 14,
  },
  sparkleTwo: {
    position: "absolute",
    top: 14,
    right: 14,
  },
  emptyWashTitle: {
    color: "#050505",
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 8,
  },
  emptyWashSubtitle: {
    width: 190,
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 18,
    textAlign: "center",
    marginBottom: 16,
  },
  primaryButton: {
    minHeight: 38,
    borderRadius: 8,
    backgroundColor: "#050505",
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  quickSection: {
    marginBottom: 20,
  },
  sectionLabel: {
    color: "#111827",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
    textTransform: "uppercase",
    marginBottom: 11,
  },
  quickGrid: {
    flexDirection: "row",
    gap: 9,
  },
  quickTile: {
    flex: 1,
    minHeight: 76,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  quickIconBox: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  quickLabel: {
    color: "#111827",
    fontSize: 10,
    fontWeight: "700",
    textAlign: "center",
  },
  promoCard: {
    minHeight: 136,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: "#050505",
    flexDirection: "row",
    marginBottom: 18,
  },
  promoText: {
    flex: 1,
    padding: 16,
    justifyContent: "center",
  },
  promoTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 22,
    marginBottom: 7,
  },
  promoSubtitle: {
    color: "#D1D5DB",
    fontSize: 11,
    fontWeight: "500",
    lineHeight: 16,
    marginBottom: 13,
  },
  promoButton: {
    alignSelf: "flex-start",
    minHeight: 32,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  promoButtonText: {
    color: "#050505",
    fontSize: 11,
    fontWeight: "800",
  },
  promoVisual: {
    width: 124,
    alignItems: "center",
    justifyContent: "center",
  },
  promoGlow: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    right: -52,
    bottom: -48,
  },
  summaryRow: {
    minHeight: 72,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
  },
  summaryBlock: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  summaryValue: {
    color: "#050505",
    fontSize: 14,
    fontWeight: "800",
    textAlign: "center",
  },
  summaryLabel: {
    color: "#6B7280",
    fontSize: 10,
    fontWeight: "700",
    marginTop: 4,
    textAlign: "center",
  },
  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: "#E5E7EB",
  },
  navShell: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 18,
  },
  navBar: {
    minHeight: 76,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "#111827",
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 8,
  },
  navSide: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-around",
  },
  navGap: {
    width: 70,
  },
  navItem: {
    width: 58,
    height: 58,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  navLabel: {
    color: "#6B7280",
    fontSize: 9,
    fontWeight: "700",
  },
  navLabelActive: {
    color: "#050505",
    fontWeight: "800",
  },
  floatingBookButton: {
    position: "absolute",
    left: "50%",
    top: -17,
    width: 62,
    height: 62,
    marginLeft: -31,
    borderRadius: 31,
    borderWidth: 4,
    borderColor: "#FFFFFF",
    backgroundColor: "#050505",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 14,
    elevation: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.28)",
    justifyContent: "flex-end",
  },
  bottomSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 34,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#D1D5DB",
    alignSelf: "center",
    marginBottom: 18,
  },
  sheetTitle: {
    color: "#050505",
    fontSize: 18,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 16,
  },
  sheetOption: {
    minHeight: 76,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    marginBottom: 10,
  },
  sheetDisabled: {
    opacity: 0.52,
  },
  sheetIconGold: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255, 215, 0, 0.16)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },
  sheetIconBlue: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(39, 110, 241, 0.08)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },
  sheetOptionText: {
    flex: 1,
  },
  sheetOptionTitle: {
    color: "#050505",
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 4,
  },
  sheetDisabledText: {
    color: "#6B7280",
  },
  sheetOptionSubtitle: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "500",
  },
});
