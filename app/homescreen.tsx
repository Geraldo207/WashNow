import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

// Firebase imports
import { Booking, getActiveBookings } from "../services/firestore/bookings";
import { getCurrentUserData, UserData } from "../services/firestore/users";
import { getUserVehicles, Vehicle } from "../services/firestore/vehicles";

const { width } = Dimensions.get("window");

// ── Type Guards ──
function isMobileBooking(booking: any): booking is Booking {
  return booking.type === "mobile";
}

function isBayBooking(booking: any): booking is Booking {
  return booking.type === "bay";
}

// ── Active Mobile Booking Card (for Carousel) ──
function ActiveMobileCard({
  booking,
  onTrack,
}: {
  booking: any;
  onTrack: () => void;
}) {
  const pulseOpacity = useSharedValue(0.3);
  const pulseScale = useSharedValue(1);
  const dotOpacity = useSharedValue(1);
  const dotScale = useSharedValue(1);

  useEffect(() => {
    pulseOpacity.value = withRepeat(
      withSequence(
        withTiming(0.6, { duration: 1000 }),
        withTiming(0.3, { duration: 1000 }),
      ),
      -1,
      false,
    );
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.02, { duration: 1000 }),
        withTiming(1, { duration: 1000 }),
      ),
      -1,
      false,
    );

    dotOpacity.value = withRepeat(
      withSequence(
        withTiming(0.5, { duration: 750 }),
        withTiming(1, { duration: 750 }),
      ),
      -1,
      false,
    );
    dotScale.value = withRepeat(
      withSequence(
        withTiming(1.2, { duration: 750 }),
        withTiming(1, { duration: 750 }),
      ),
      -1,
      false,
    );
  }, []);

  const borderAnimStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
    transform: [{ scale: pulseScale.value }],
  }));

  const dotAnimStyle = useAnimatedStyle(() => ({
    opacity: dotOpacity.value,
    transform: [{ scale: dotScale.value }],
  }));

  // Format date and time - handles Firestore timestamps and Date objects
  const formatDateTime = (dateTime: any) => {
    if (!dateTime) return "Time not set";

    try {
      let date: Date;

      console.log(
        "🔍 formatDateTime input:",
        dateTime,
        "type:",
        typeof dateTime,
      );

      // Handle Firestore Timestamp object
      if (
        dateTime &&
        typeof dateTime === "object" &&
        dateTime.toDate &&
        typeof dateTime.toDate === "function"
      ) {
        date = dateTime.toDate();
        console.log("📅 Handled as Firestore Timestamp:", date);
      }
      // Handle milliseconds timestamp (number)
      else if (typeof dateTime === "number") {
        date = new Date(dateTime);
        console.log("📅 Handled as number timestamp:", date);
      }
      // Handle ISO string or other string formats
      else if (typeof dateTime === "string") {
        date = new Date(dateTime);
        console.log("📅 Handled as string (ISO):", date, "from:", dateTime);
      }
      // Handle Date object
      else if (dateTime instanceof Date) {
        date = dateTime;
        console.log("📅 Handled as Date object:", date);
      }
      // Handle objects with seconds and nanoseconds (Firestore format)
      else if (
        dateTime &&
        typeof dateTime === "object" &&
        "seconds" in dateTime
      ) {
        date = new Date(dateTime.seconds * 1000);
        console.log("📅 Handled as Firestore seconds object:", date);
      } else {
        console.warn("❌ Unsupported dateTime format:", dateTime);
        return "Time not set";
      }

      // Validate date
      if (isNaN(date.getTime())) {
        console.warn("❌ Invalid date after parsing:", date, "from:", dateTime);
        return "Time not set";
      }

      // Format time in 12-hour format with AM/PM
      const timeString = date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });

      console.log("✅ Formatted time:", timeString, "for date:", date);
      return timeString;
    } catch (error) {
      console.error("❌ Error formatting date:", error, "dateTime:", dateTime);
      return "Time not set";
    }
  };

  return (
    <Animated.View
      entering={FadeIn.duration(400)}
      style={styles.activeMobileCard}
    >
      <Animated.View style={[styles.pulseBorder, borderAnimStyle]} />
      <View style={styles.activeBookingBg} />
      <View style={styles.greenGlow} />

      <View style={styles.activeCardContent}>
        <View style={styles.activeCardHeader}>
          <View style={styles.statusLeft}>
            <Animated.View style={[styles.statusDot, dotAnimStyle]} />
            <Text style={styles.statusText}>ACTIVE</Text>
          </View>
          <Text style={styles.bookingRefSmall}>{booking.bookingRef}</Text>
        </View>

        <Text style={styles.activeVehicleName}>
          {(booking as any).vehicleDisplay || "Vehicle"}
        </Text>
        <Text style={styles.activePackage}>{booking.packageName}</Text>

        <View style={styles.activeEtaRow}>
          <Ionicons name="time" size={14} color="#4ade80" />
          <Text style={styles.activeEtaText}>
            ETA {formatDateTime(booking.dateTime)}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.activeTrackButton}
          onPress={onTrack}
          activeOpacity={0.8}
        >
          <Ionicons name="location" size={16} color="#ffffff" />
          <Text style={styles.activeTrackButtonText}>Track</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

// ── Book Bottom Sheet Modal ──
function BookBottomSheet({
  visible,
  onClose,
  bayDisabled,
}: {
  visible: boolean;
  onClose: () => void;
  bayDisabled: boolean;
}) {
  const translateY = useSharedValue(500);

  useEffect(() => {
    if (visible) {
      translateY.value = withSpring(0, { damping: 20 });
    } else {
      translateY.value = withTiming(500, { duration: 300 });
    }
  }, [visible]);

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
        <Animated.View style={[styles.bottomSheetContent, animatedStyle]}>
          <TouchableOpacity activeOpacity={1}>
            <View style={styles.bottomSheetHandle} />
            <Text style={styles.bottomSheetTitle}>Choose Wash Type</Text>

            {/* Mobile Wash Option */}
            <TouchableOpacity
              style={styles.bottomSheetCard}
              onPress={() => {
                onClose();
                router.push("/mobilebookings");
              }}
              activeOpacity={0.9}
            >
              <View style={styles.bottomSheetIconWrapper}>
                <Ionicons name="sparkles" size={28} color="#FFD700" />
              </View>
              <View style={styles.bottomSheetCardContent}>
                <Text style={styles.bottomSheetCardTitle}>Mobile Wash</Text>
                <Text style={styles.bottomSheetCardSubtitle}>
                  We come to you, anywhere • 30-45 mins
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
            </TouchableOpacity>

            {/* Bay Wash Option - Disabled if active bay exists */}
            <TouchableOpacity
              style={[
                styles.bottomSheetCard,
                bayDisabled && styles.bottomSheetCardDisabled,
              ]}
              onPress={() => {
                if (bayDisabled) return;
                onClose();
                router.push("/baybookings");
              }}
              activeOpacity={bayDisabled ? 1 : 0.9}
              disabled={bayDisabled}
            >
              <View
                style={[
                  styles.bottomSheetIconWrapper,
                  {
                    backgroundColor: bayDisabled
                      ? "rgba(0, 212, 255, 0.1)"
                      : "rgba(0, 212, 255, 0.2)",
                  },
                ]}
              >
                <Ionicons
                  name="car-sport"
                  size={28}
                  color={bayDisabled ? "#6b7280" : "#00D4FF"}
                />
              </View>
              <View style={styles.bottomSheetCardContent}>
                <Text
                  style={[
                    styles.bottomSheetCardTitle,
                    bayDisabled && styles.bottomSheetCardTitleDisabled,
                  ]}
                >
                  Bay Wash
                </Text>
                <Text style={styles.bottomSheetCardSubtitle}>
                  {bayDisabled
                    ? "Complete current bay wash to book another"
                    : "Visit our facility • 20-30 mins"}
                </Text>
              </View>
              {!bayDisabled && (
                <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
              )}
            </TouchableOpacity>
          </TouchableOpacity>
        </Animated.View>
      </TouchableOpacity>
    </Modal>
  );
}

// ── Main Home Screen Component ──
export default function HomeScreen() {
  const [user, setUser] = useState<UserData | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [activeMobileBookings, setActiveMobileBookings] = useState<
    (Booking & { vehicleDisplay?: string })[]
  >([]);
  const [hasActiveBay, setHasActiveBay] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState("home");
  const [showBookSheet, setShowBookSheet] = useState(false);
  const [unreadMessages] = useState(0);
  const [hasNewReward] = useState(false);

  // Fetch user data on mount
  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      const userData = await getCurrentUserData();
      setUser(userData);

      if (userData?.id) {
        const userVehicles = await getUserVehicles(userData.id);
        setVehicles(userVehicles);

        const allActiveBookings = await getActiveBookings(userData.id);

        // Separate mobile and bay bookings using type guards
        const mobile = allActiveBookings.filter(isMobileBooking);
        const bay = allActiveBookings.filter(isBayBooking);

        // Create a Map of vehicle IDs to vehicle display names for efficient lookup
        const vehiclesMap = new Map<string, string>();
        userVehicles.forEach((vehicle) => {
          vehiclesMap.set(vehicle.id, `${vehicle.make} ${vehicle.model}`);
        });

        // Map vehicle names onto mobile bookings
        const mobileWithVehicles = mobile.map((booking) => ({
          ...booking,
          vehicleDisplay: vehiclesMap.get(booking.vehicleId) || "Vehicle",
        }));

        // Debug: Log booking data to check date format
        if (mobileWithVehicles.length > 0) {
          console.log(
            "First booking data:",
            JSON.stringify(mobileWithVehicles[0], null, 2),
          );
          console.log(
            "First booking dateTime:",
            mobileWithVehicles[0].dateTime,
          );
          console.log("dateTime type:", typeof mobileWithVehicles[0].dateTime);
        }

        setActiveMobileBookings(mobileWithVehicles);
        setHasActiveBay(bay.length > 0);
      }
    } catch (error) {
      console.error("Error fetching user data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchUserData();
  };

  const handleTrackBooking = (bookingId: string) => {
    router.push({
      pathname: "/trackwasher",
      params: { bookingId },
    });
  };

  const handleMobileBooking = () => {
    router.push("/mobilebookings");
  };

  const handleBayBooking = () => {
    if (hasActiveBay) return;
    router.push("/baybookings");
  };

  const handleTabPress = (tabId: string) => {
    setActiveTab(tabId);

    if (tabId === "book") {
      setShowBookSheet(true);
    } else if (tabId === "messages") {
      router.push("/messageinbox");
    } else if (tabId === "bookings") {
      router.push("/bookings");
    } else if (tabId === "profile") {
      router.push("/profile");
    }
  };

  const hasActiveWashes = activeMobileBookings.length > 0 || hasActiveBay;

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#00D4FF" />
        <Text style={styles.loadingText}>Loading your dashboard...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <Animated.View entering={FadeInDown.duration(600)} style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>
            Hello, {user?.firstName || "Guest"} {user?.lastName || ""}
          </Text>
          <Text style={styles.headerSubtitle}>
            Let's get your car sparkling
          </Text>
        </View>

        <TouchableOpacity
          style={styles.avatarWrapper}
          activeOpacity={0.8}
          onPress={() => router.push("/profile")}
        >
          <View style={styles.avatarPlaceholder}>
            <Ionicons name="person" size={24} color="#00D4FF" />
          </View>
          {hasNewReward && <View style={styles.avatarBadge} />}
        </TouchableOpacity>
      </Animated.View>

      {/* Scrollable Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* ── Active Mobile Washes Carousel ── */}
        {activeMobileBookings.length > 0 && (
          <Animated.View
            entering={FadeInDown.duration(600).delay(50)}
            style={styles.carouselSection}
          >
            <Text style={styles.carouselTitle}>Active Washes</Text>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={activeMobileBookings}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <ActiveMobileCard
                  booking={item}
                  onTrack={() => handleTrackBooking(item.id)}
                />
              )}
              contentContainerStyle={styles.carouselContent}
            />
          </Animated.View>
        )}

        {/* ── Mobile Wash Card (smaller when active washes exist) ── */}
        <Animated.View entering={FadeInDown.duration(600).delay(100)}>
          <TouchableOpacity
            style={[styles.mobileWashCard, hasActiveWashes && styles.smallCard]}
            onPress={handleMobileBooking}
            activeOpacity={0.9}
          >
            <View style={styles.goldGlow} />
            <View style={styles.goldBorder} />

            <View
              style={[
                styles.cardContent,
                hasActiveWashes && styles.smallCardContent,
              ]}
            >
              <View style={styles.cardHeaderRow}>
                <View>
                  <View style={styles.cardTitleRow}>
                    <Ionicons
                      name="sparkles"
                      size={hasActiveWashes ? 20 : 24}
                      color="#FFD700"
                    />
                    <Text
                      style={[
                        styles.mobileWashTitle,
                        hasActiveWashes && styles.smallTitle,
                      ]}
                    >
                      Mobile Wash
                    </Text>
                  </View>
                  {!hasActiveWashes && (
                    <Text style={styles.cardSubtitle}>
                      We come to you, anywhere
                    </Text>
                  )}
                </View>
                {!hasActiveWashes && (
                  <View style={styles.premiumBadge}>
                    <Text style={styles.premiumBadgeText}>PREMIUM</Text>
                  </View>
                )}
              </View>

              {!hasActiveWashes && (
                <>
                  <View style={styles.infoGrid}>
                    <View style={styles.infoCell}>
                      <Ionicons name="location" size={20} color="#FFD700" />
                      <Text style={styles.infoCellTitle}>On-Demand</Text>
                      <Text style={styles.infoCellSub}>Book now or later</Text>
                    </View>
                    <View style={styles.infoCell}>
                      <Ionicons name="time" size={20} color="#FFD700" />
                      <Text style={styles.infoCellTitle}>30-45 mins</Text>
                      <Text style={styles.infoCellSub}>Average time</Text>
                    </View>
                  </View>
                  <View style={styles.mobileWashButton}>
                    <Text style={styles.mobileWashButtonText}>
                      Book Mobile Wash
                    </Text>
                  </View>
                </>
              )}
            </View>
          </TouchableOpacity>
        </Animated.View>

        {/* ── Bay Wash Card (disabled if active bay) ── */}
        <Animated.View entering={FadeInDown.duration(600).delay(200)}>
          <TouchableOpacity
            style={[
              styles.bayWashCard,
              hasActiveWashes && styles.smallCard,
              hasActiveBay && styles.bayCardDisabled,
            ]}
            onPress={handleBayBooking}
            activeOpacity={hasActiveBay ? 1 : 0.9}
            disabled={hasActiveBay}
          >
            <View style={styles.blueGlow} />
            <View style={styles.blueBorder} />

            <View
              style={[
                styles.cardContent,
                hasActiveWashes && styles.smallCardContent,
              ]}
            >
              <View style={styles.cardHeaderRow}>
                <View>
                  <View style={styles.cardTitleRow}>
                    <Ionicons
                      name="car-sport"
                      size={hasActiveWashes ? 20 : 24}
                      color="#00D4FF"
                    />
                    <Text
                      style={[
                        styles.bayWashTitle,
                        hasActiveWashes && styles.smallTitle,
                      ]}
                    >
                      Bay Wash
                    </Text>
                  </View>
                  {!hasActiveWashes && (
                    <Text style={styles.bayCardSubtitle}>
                      Visit our state-of-the-art facility
                    </Text>
                  )}
                </View>
                {!hasActiveWashes && (
                  <View style={styles.expressBadge}>
                    <Text style={styles.expressBadgeText}>EXPRESS</Text>
                  </View>
                )}
              </View>

              {!hasActiveWashes ? (
                <>
                  <View style={styles.infoGrid}>
                    <View style={styles.bayInfoCell}>
                      <Ionicons name="location" size={20} color="#00D4FF" />
                      <Text style={styles.bayInfoCellTitle}>Multiple Bays</Text>
                      <Text style={styles.bayInfoCellSub}>
                        Choose your spot
                      </Text>
                    </View>
                    <View style={styles.bayInfoCell}>
                      <Ionicons name="time" size={20} color="#00D4FF" />
                      <Text style={styles.bayInfoCellTitle}>20-30 mins</Text>
                      <Text style={styles.bayInfoCellSub}>Faster service</Text>
                    </View>
                  </View>
                  <View style={styles.bayWashButton}>
                    <Text style={styles.bayWashButtonText}>Book Bay Wash</Text>
                  </View>
                </>
              ) : hasActiveBay ? (
                <View style={styles.disabledBayMessage}>
                  <Ionicons name="hourglass" size={24} color="#6b7280" />
                  <Text style={styles.disabledBayText}>
                    Bay Wash in Progress
                  </Text>
                  <Text style={styles.disabledBaySubtext}>
                    Complete current bay wash to book another
                  </Text>
                </View>
              ) : null}
            </View>
          </TouchableOpacity>
        </Animated.View>

        {/* Garage Section */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(300)}
          style={styles.garageSection}
        >
          <View style={styles.garageSectionHeader}>
            <Text style={styles.garageSectionTitle}>My Garage</Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.push("/addvehicle")}
            >
              <Text style={styles.addCarButton}>+ Add Car</Text>
            </TouchableOpacity>
          </View>

          {vehicles.length === 0 ? (
            <TouchableOpacity
              style={styles.emptyGarageCard}
              onPress={() => router.push("/addvehicle")}
              activeOpacity={0.9}
            >
              <Ionicons name="car-outline" size={48} color="#6b7280" />
              <Text style={styles.emptyGarageTitle}>No vehicles yet</Text>
              <Text style={styles.emptyGarageSubtitle}>
                Add your first vehicle to get started
              </Text>
              <View style={styles.addVehicleButton}>
                <Text style={styles.addVehicleButtonText}>+ Add Vehicle</Text>
              </View>
            </TouchableOpacity>
          ) : (
            vehicles.map((vehicle) => (
              <TouchableOpacity
                key={vehicle.id}
                style={styles.garageCard}
                activeOpacity={0.9}
              >
                <View style={styles.garageCardBg} />
                <View style={styles.garageCardContent}>
                  <View style={styles.garageCarImagePlaceholder}>
                    <Ionicons name="car" size={32} color="#6b7280" />
                  </View>
                  <View style={styles.garageCarInfo}>
                    <Text style={styles.garageCarName}>
                      {vehicle.make} {vehicle.model}
                    </Text>
                    <Text style={styles.garageCarType}>
                      {vehicle.type} • {vehicle.color}
                    </Text>
                    <Text style={styles.garageCarPlate}>
                      {vehicle.licensePlate}
                    </Text>
                  </View>
                  {vehicle.isPrimary && (
                    <View style={styles.garageActiveBadge}>
                      <Text style={styles.garageActiveBadgeText}>Primary</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            ))
          )}
        </Animated.View>

        {/* Rewards Preview */}
        <Animated.View
          entering={FadeInDown.duration(600).delay(400)}
          style={styles.rewardsPreview}
        >
          <View style={styles.rewardsPreviewContent}>
            <View>
              <Text style={styles.rewardsPreviewTitle}>Rewards Points</Text>
              <Text style={styles.rewardsPreviewPoints}>
                {user?.rewardsPoints || 0} points
              </Text>
              <Text style={styles.rewardsPreviewTier}>
                {user?.rewardsTier || "Silver"} Tier
              </Text>
            </View>
            <TouchableOpacity
              style={styles.rewardsPreviewButton}
              onPress={() => router.push("/rewards")}
            >
              <Text style={styles.rewardsPreviewButtonText}>View Rewards</Text>
              <Ionicons name="arrow-forward" size={16} color="#00D4FF" />
            </TouchableOpacity>
          </View>
        </Animated.View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom Navigation */}
      <Animated.View
        entering={FadeInUp.duration(600).delay(500)}
        style={styles.bottomNavWrapper}
      >
        <View style={styles.bottomNav}>
          <View style={styles.bottomNavBg} />
          <View style={styles.bottomNavContent}>
            {[
              { id: "home", icon: "home", label: "Home" },
              { id: "book", icon: "calendar", label: "Book" },
              { id: "bookings", icon: "time", label: "Bookings" },
              { id: "messages", icon: "chatbubble", label: "Messages" },
              { id: "profile", icon: "person", label: "Profile" },
            ].map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.navItem}
                onPress={() => handleTabPress(item.id)}
                activeOpacity={0.7}
              >
                {activeTab === item.id && <View style={styles.activeTabBg} />}

                {item.id === "messages" && unreadMessages > 0 && (
                  <View style={styles.notificationBadge}>
                    <Text style={styles.notificationBadgeText}>
                      {unreadMessages}
                    </Text>
                  </View>
                )}

                <Ionicons
                  name={item.icon as any}
                  size={24}
                  color={activeTab === item.id ? "#00D4FF" : "#9ca3af"}
                  style={styles.navIcon}
                />
                <Text
                  style={[
                    styles.navLabel,
                    activeTab === item.id && styles.navLabelActive,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Animated.View>

      {/* Book Bottom Sheet */}
      <BookBottomSheet
        visible={showBookSheet}
        onClose={() => setShowBookSheet(false)}
        bayDisabled={hasActiveBay}
      />
    </View>
  );
}

// ── Styles (add new styles, keep existing ones) ──
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#0a0a0a",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    color: "#9ca3af",
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 24,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#ffffff",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#9ca3af",
    marginTop: 4,
  },
  avatarWrapper: {
    position: "relative",
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#1f2937",
    borderWidth: 2,
    borderColor: "#00D4FF",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#ef4444",
    borderWidth: 2,
    borderColor: "#0a0a0a",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },

  // Carousel Section
  carouselSection: {
    marginBottom: 20,
  },
  carouselTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFD700",
    marginBottom: 12,
    letterSpacing: 1,
  },
  carouselContent: {
    gap: 12,
    paddingRight: 24,
  },

  // Active Mobile Card
  activeMobileCard: {
    width: 200,
    borderRadius: 20,
    overflow: "hidden",
    position: "relative",
    marginRight: 12,
  },
  activeCardContent: {
    padding: 16,
  },
  activeCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  bookingRefSmall: {
    fontSize: 10,
    color: "#9ca3af",
  },
  activeVehicleName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 2,
  },
  activePackage: {
    fontSize: 12,
    color: "#d1d5db",
    marginBottom: 8,
  },
  activeEtaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 12,
  },
  activeEtaText: {
    fontSize: 12,
    color: "#4ade80",
  },
  activeTrackButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#4ade80",
    paddingVertical: 8,
    borderRadius: 12,
  },
  activeTrackButtonText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#ffffff",
  },

  // Small Card (when active washes exist)
  smallCard: {
    marginBottom: 16,
  },
  smallCardContent: {
    padding: 16,
  },
  smallTitle: {
    fontSize: 18,
  },

  // Mobile Wash Card
  mobileWashCard: {
    marginBottom: 24,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "#000000",
    position: "relative",
  },
  goldGlow: {
    position: "absolute",
    top: -80,
    right: -80,
    width: 160,
    height: 160,
    backgroundColor: "#FFD700",
    opacity: 0.2,
    borderRadius: 80,
  },
  goldBorder: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.3)",
    borderRadius: 24,
  },
  cardContent: {
    padding: 24,
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  mobileWashTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#ffffff",
  },
  cardSubtitle: {
    fontSize: 14,
    color: "#9ca3af",
  },
  premiumBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "rgba(255, 215, 0, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.3)",
  },
  premiumBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFD700",
  },
  infoGrid: {
    flexDirection: "row",
    gap: 16,
    marginTop: 24,
  },
  infoCell: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 16,
    padding: 16,
  },
  infoCellTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#ffffff",
    marginTop: 8,
  },
  infoCellSub: {
    fontSize: 11,
    color: "#9ca3af",
    marginTop: 4,
  },
  mobileWashButton: {
    marginTop: 24,
    backgroundColor: "#FFD700",
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  mobileWashButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000000",
  },

  // Active Booking Card (legacy styles)
  activeBookingCard: {
    marginBottom: 24,
    borderRadius: 24,
    overflow: "hidden",
    position: "relative",
  },
  pulseBorder: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 2,
    borderColor: "rgba(74, 222, 128, 0.5)",
    borderRadius: 24,
  },
  activeBookingBg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(6, 78, 59, 0.4)",
  },
  greenGlow: {
    position: "absolute",
    top: -40,
    right: -40,
    width: 128,
    height: 128,
    backgroundColor: "#4ade80",
    opacity: 0.3,
    borderRadius: 64,
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  statusLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#4ade80",
  },
  statusText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#4ade80",
    letterSpacing: 1,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: "rgba(74, 222, 128, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(74, 222, 128, 0.3)",
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#4ade80",
  },
  bookingInfo: {
    marginBottom: 16,
  },
  bookingTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 4,
  },
  bookingSubtitle: {
    fontSize: 14,
    color: "#d1d5db",
  },
  etaGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  etaCell: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 16,
    padding: 12,
  },
  etaCellValue: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
    marginTop: 4,
  },
  etaCellValueSmall: {
    fontSize: 14,
    fontWeight: "700",
    color: "#ffffff",
    marginTop: 4,
  },
  etaCellLabel: {
    fontSize: 11,
    color: "#d1d5db",
    marginTop: 2,
  },
  referenceSection: {
    marginBottom: 16,
  },
  referenceLabel: {
    fontSize: 11,
    color: "#9ca3af",
    marginBottom: 4,
  },
  referenceValue: {
    fontSize: 14,
    fontFamily: "monospace",
    color: "#ffffff",
  },
  trackButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#4ade80",
    paddingVertical: 12,
    borderRadius: 16,
    marginBottom: 12,
  },
  trackButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    marginVertical: 16,
  },
  bookAnotherButton: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: "center",
  },
  bookAnotherText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#ffffff",
  },

  // Bay Wash Card
  bayWashCard: {
    marginBottom: 24,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "#ffffff",
    position: "relative",
  },
  bayCardDisabled: {
    opacity: 0.6,
  },
  blueGlow: {
    position: "absolute",
    top: -80,
    right: -80,
    width: 160,
    height: 160,
    backgroundColor: "#00D4FF",
    opacity: 0.2,
    borderRadius: 80,
  },
  blueBorder: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 1,
    borderColor: "rgba(0, 212, 255, 0.3)",
    borderRadius: 24,
  },
  bayWashTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#000000",
  },
  bayCardSubtitle: {
    fontSize: 14,
    color: "#4b5563",
  },
  expressBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "rgba(0, 212, 255, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(0, 212, 255, 0.3)",
  },
  expressBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#00D4FF",
  },
  bayInfoCell: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.1)",
    borderRadius: 16,
    padding: 16,
  },
  bayInfoCellTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000000",
    marginTop: 8,
  },
  bayInfoCellSub: {
    fontSize: 11,
    color: "#6b7280",
    marginTop: 4,
  },
  bayWashButton: {
    marginTop: 24,
    backgroundColor: "#00D4FF",
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  bayWashButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
  },
  disabledBayMessage: {
    alignItems: "center",
    paddingVertical: 16,
    gap: 8,
  },
  disabledBayText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#6b7280",
  },
  disabledBaySubtext: {
    fontSize: 12,
    color: "#9ca3af",
    textAlign: "center",
  },

  // Garage Section
  garageSection: {
    marginBottom: 24,
  },
  garageSectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  garageSectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
  },
  addCarButton: {
    fontSize: 14,
    fontWeight: "600",
    color: "#00D4FF",
  },
  emptyGarageCard: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 24,
    padding: 32,
    alignItems: "center",
    gap: 12,
  },
  emptyGarageTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#ffffff",
  },
  emptyGarageSubtitle: {
    fontSize: 14,
    color: "#9ca3af",
    textAlign: "center",
  },
  addVehicleButton: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: "#00D4FF",
    borderRadius: 20,
  },
  addVehicleButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#ffffff",
  },
  garageCard: {
    borderRadius: 24,
    overflow: "hidden",
    position: "relative",
    marginBottom: 12,
  },
  garageCardBg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 24,
  },
  garageCardContent: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    gap: 16,
  },
  garageCarImagePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 16,
    backgroundColor: "#1f2937",
    alignItems: "center",
    justifyContent: "center",
  },
  garageCarInfo: {
    flex: 1,
  },
  garageCarName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 4,
  },
  garageCarType: {
    fontSize: 14,
    color: "#9ca3af",
    marginBottom: 4,
  },
  garageCarPlate: {
    fontSize: 12,
    color: "#6b7280",
  },
  garageActiveBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: "rgba(74, 222, 128, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(74, 222, 128, 0.3)",
  },
  garageActiveBadgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#4ade80",
  },

  // Rewards Preview
  rewardsPreview: {
    marginBottom: 24,
    backgroundColor: "rgba(255, 215, 0, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.2)",
    borderRadius: 20,
    padding: 20,
  },
  rewardsPreviewContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rewardsPreviewTitle: {
    fontSize: 14,
    color: "#FFD700",
    marginBottom: 4,
  },
  rewardsPreviewPoints: {
    fontSize: 24,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 4,
  },
  rewardsPreviewTier: {
    fontSize: 12,
    color: "#9ca3af",
  },
  rewardsPreviewButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(0, 212, 255, 0.1)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  rewardsPreviewButtonText: {
    fontSize: 14,
    color: "#00D4FF",
    fontWeight: "500",
  },

  // Bottom Nav
  bottomNavWrapper: {
    position: "absolute",
    bottom: 24,
    left: 16,
    right: 16,
  },
  bottomNav: {
    borderRadius: 24,
    overflow: "hidden",
    position: "relative",
  },
  bottomNavBg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  bottomNavContent: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 8,
  },
  navItem: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  activeTabBg: {
    position: "absolute",
    top: -12,
    left: -12,
    right: -12,
    bottom: -12,
    backgroundColor: "rgba(0, 212, 255, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(0, 212, 255, 0.3)",
    borderRadius: 16,
    zIndex: -1,
  },
  navIcon: {
    zIndex: 10,
  },
  navLabel: {
    fontSize: 11,
    color: "#9ca3af",
    zIndex: 10,
  },
  navLabelActive: {
    color: "#00D4FF",
    fontWeight: "600",
  },
  notificationBadge: {
    position: "absolute",
    top: -6,
    right: -8,
    backgroundColor: "#ef4444",
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    zIndex: 20,
    borderWidth: 2,
    borderColor: "#0a0a0a",
  },
  notificationBadgeText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "700",
  },

  // Bottom Sheet Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "flex-end",
  },
  bottomSheetContent: {
    backgroundColor: "#1f2937",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  bottomSheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: "#4b5563",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 20,
  },
  bottomSheetTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 20,
    textAlign: "center",
  },
  bottomSheetCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  bottomSheetCardDisabled: {
    opacity: 0.5,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  bottomSheetIconWrapper: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(255,215,0,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  bottomSheetCardContent: {
    flex: 1,
  },
  bottomSheetCardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 4,
  },
  bottomSheetCardTitleDisabled: {
    color: "#6b7280",
  },
  bottomSheetCardSubtitle: {
    fontSize: 13,
    color: "#9ca3af",
  },
});
