import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// Firebase imports
import { auth } from "../../config/firebase";
import {
  Booking,
  getActiveBookings,
  getUserBookings,
} from "../../services/firestore/bookings";
import { getUserVehicles, Vehicle } from "../../services/firestore/vehicles";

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

const formatLastWashDate = (dateTime: unknown) => {
  const date = toDate(dateTime);
  if (!date) return "Not yet";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const buildLastWashMap = (bookings: Booking[]) => {
  const latest = new Map<string, { label: string; date: Date | null }>();

  bookings.forEach((booking) => {
    if (booking.status !== "completed" || !booking.vehicleId) return;

    const bookingDate = toDate(booking.dateTime);
    const current = latest.get(booking.vehicleId);
    if (!current || (bookingDate && (!current.date || bookingDate > current.date))) {
      latest.set(booking.vehicleId, {
        label: formatLastWashDate(booking.dateTime),
        date: bookingDate,
      });
    }
  });

  return Array.from(latest.entries()).reduce<Record<string, string>>(
    (acc, [vehicleId, wash]) => {
      acc[vehicleId] = wash.label;
      return acc;
    },
    {},
  );
};

export default function VehicleSelectionScreen() {
  const params = useLocalSearchParams<{ promoCode?: string }>();
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [garageVehicles, setGarageVehicles] = useState<Vehicle[]>([]);
  const [activeBookings, setActiveBookings] = useState<Booking[]>([]);
  const [lastWashByVehicle, setLastWashByVehicle] = useState<
    Record<string, string>
  >({});
  const [loading, setLoading] = useState(true);

  // Animated values
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(-20)).current;
  const subtitleOpacity = useRef(new Animated.Value(0)).current;
  const buttonOpacity = useRef(new Animated.Value(0)).current;
  const buttonY = useRef(new Animated.Value(20)).current;

  // Fetch user's vehicles from Firestore
  const fetchUserVehicles = async () => {
    try {
      const user = auth.currentUser;
      if (!user) {
        console.log("No user logged in");
        setLoading(false);
        return;
      }

      const [vehicles, bookings, allBookings] = await Promise.all([
        getUserVehicles(user.uid),
        getActiveBookings(user.uid),
        getUserBookings(user.uid),
      ]);

      setGarageVehicles(vehicles);
      setActiveBookings(bookings);
      setLastWashByVehicle(buildLastWashMap(allBookings));

    } catch (error) {
      console.error("Error fetching vehicles:", error);
      Alert.alert("Error", "Failed to load your vehicles. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // 🔥 REFRESH VEHICLES WHEN SCREEN COMES INTO FOCUS (after adding new vehicle)
  useFocusEffect(
    useCallback(() => {
      fetchUserVehicles();
      return () => {};
    }, []),
  );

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
        Animated.timing(subtitleOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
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

  const handleGarageVehicleSelect = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
  };

  const handleContinue = () => {
    if (selectedVehicle) {
      // Pass vehicle type and details to location screen
      router.push({
        pathname: "/mobilebookings/package",
        params: {
          vehicleType: selectedVehicle.type,
          vehicleName: `${selectedVehicle.make} ${selectedVehicle.model}`,
          vehicleId: selectedVehicle.id,
          vehicleColor: selectedVehicle.color,
          licensePlate: selectedVehicle.licensePlate,
          promoCode: params.promoCode || "",
        },
      });
    }
  };

  const handleAddNewVehicle = () => {
    router.push("/addvehicle");
  };

  // Check if a vehicle has an active booking
  const getVehicleStatus = (vehicleId: string) => {
    const isActive = activeBookings.some(
      (booking) => booking.vehicleId === vehicleId,
    );
    return {
      isActive,
      statusText: isActive ? "Active Wash" : "Available",
      disabled: isActive,
    };
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#050505" />
        <Text style={styles.loadingText}>Loading your vehicles...</Text>
      </View>
    );
  }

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
          <Ionicons name="arrow-back" size={24} color="#050505" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Choose your vehicle</Text>
      </Animated.View>

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.Text style={[styles.subtitle, { opacity: subtitleOpacity }]}>
          {garageVehicles.length > 0
            ? "Select a saved vehicle for this wash"
            : "Add a vehicle to your garage before booking a wash"}
        </Animated.Text>

        <View style={styles.vehicleList}>
          {/* Garage Vehicles */}
          {garageVehicles.length > 0 && (
            <>
              {garageVehicles.map((vehicle, index) => {
                const status = getVehicleStatus(vehicle.id);
                return (
                  <VehicleCard
                    key={vehicle.id}
                    vehicle={vehicle}
                    isGarageVehicle={true}
                    isSelected={selectedVehicle?.id === vehicle.id}
                    disabled={status.disabled}
                    statusText={status.statusText}
                    lastWash={lastWashByVehicle[vehicle.id] || "Not yet"}
                    onSelect={() =>
                      !status.disabled && handleGarageVehicleSelect(vehicle)
                    }
                    index={index}
                  />
                );
              })}

              {/* Add New Vehicle Button - Goes to addvehicle.tsx */}
              <AddNewVehicleButton
                onPress={handleAddNewVehicle}
                delay={0.3 + garageVehicles.length * 0.1}
              />
            </>
          )}

          {/* Empty State */}
          {garageVehicles.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons name="car-outline" size={64} color="#6B7280" />
              <Text style={styles.emptyTitle}>No vehicles in garage</Text>
              <Text style={styles.emptySubtitle}>
                Add your first vehicle to get started
              </Text>
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={handleAddNewVehicle}
                activeOpacity={0.8}
              >
                <Ionicons name="add" size={20} color="#FFFFFF" />
                <Text style={styles.emptyButtonText}>Add Vehicle</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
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
            !selectedVehicle &&
              styles.continueButtonDisabled,
          ]}
          onPress={handleContinue}
          disabled={!selectedVehicle}
          activeOpacity={0.85}
        >
          <Text
            style={[
              styles.continueButtonText,
              !selectedVehicle && styles.continueButtonTextDisabled,
            ]}
          >
            Continue
          </Text>
          <Ionicons
            name="arrow-forward"
            size={20}
            color={selectedVehicle ? "#FFFFFF" : "#9CA3AF"}
          />
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Vehicle Card Component
// ---------------------------------------------------------------------------

function VehicleCard({
  vehicle,
  isGarageVehicle,
  isSelected,
  onSelect,
  index,
  disabled = false,
  statusText = "Available",
  lastWash = "Not yet",
}: {
  vehicle: any;
  isGarageVehicle: boolean;
  isSelected: boolean;
  onSelect: () => void;
  index: number;
  disabled?: boolean;
  statusText?: string;
  lastWash?: string;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(-20)).current;
  const checkScale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(100 + index * 100),
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(translateX, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  useEffect(() => {
    if (isSelected) {
      Animated.spring(checkScale, {
        toValue: 1,
        damping: 15,
        useNativeDriver: true,
      }).start();
    } else {
      checkScale.setValue(0);
    }
  }, [isSelected]);

  const getDisplayName = () => {
    if (isGarageVehicle) {
      return `${vehicle.make} ${vehicle.model}`;
    }
    return vehicle.name;
  };

  const getDescription = () => {
    if (isGarageVehicle) {
      return `${vehicle.type} • ${vehicle.color}`;
    }
    return vehicle.description;
  };

  const getIcon = (): keyof typeof Ionicons.glyphMap => {
    if (isGarageVehicle) {
      return "car-sport";
    }
    return vehicle.id === "truck" ? "car" : "car-sport";
  };

  return (
    <Animated.View
      style={[styles.vehicleCard, { opacity, transform: [{ translateX }] }]}
    >
      <TouchableOpacity
        style={styles.vehicleCardInner}
        onPress={onSelect}
        activeOpacity={disabled ? 1 : 0.9}
        disabled={disabled}
      >
        <View
          style={[
            styles.vehicleCardContent,
            isSelected && styles.vehicleCardSelected,
            disabled && styles.vehicleCardDisabled,
          ]}
        >
          <View style={[styles.vehicleVisual, disabled && styles.vehicleVisualDisabled]}>
            {isGarageVehicle && vehicle.photoUrl ? (
              <Image
                source={{ uri: vehicle.photoUrl }}
                style={styles.vehiclePhoto}
                resizeMode="cover"
              />
            ) : (
              <Ionicons
                name={getIcon()}
                size={28}
                color={disabled ? "#9CA3AF" : "#111827"}
              />
            )}
          </View>

          <View style={styles.vehicleInfo}>
            <Text
              style={[
                styles.vehicleName,
                disabled && styles.vehicleNameDisabled,
              ]}
              numberOfLines={1}
            >
              {getDisplayName()}
            </Text>
            <Text
              style={[
                styles.vehicleDescription,
                disabled && styles.vehicleDescriptionDisabled,
              ]}
              numberOfLines={1}
            >
              {getDescription()}{" "}
              {isGarageVehicle && vehicle.licensePlate
                ? `- ${vehicle.licensePlate}`
                : ""}
            </Text>
            <View style={styles.lastWashRow}>
              <Ionicons
                name={disabled ? "alert-circle-outline" : "time-outline"}
                size={15}
                color={disabled ? "#9CA3AF" : "#6B7280"}
              />
              <Text
                style={[
                  styles.lastWashText,
                  disabled && styles.vehicleDescriptionDisabled,
                ]}
                numberOfLines={1}
              >
                {disabled ? statusText : `Last wash: ${lastWash}`}
              </Text>
            </View>
          </View>

          {isSelected ? (
            <Animated.View
              style={[styles.radioSelected, { transform: [{ scale: checkScale }] }]}
            >
              <View style={styles.radioSelectedInner} />
            </Animated.View>
          ) : (
            <View
              style={[
                styles.radioEmpty,
                disabled && styles.radioDisabled,
              ]}
            />
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ---------------------------------------------------------------------------
// Add New Vehicle Button
// ---------------------------------------------------------------------------

function AddNewVehicleButton({
  onPress,
  delay,
}: {
  onPress: () => void;
  delay: number;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(10)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay * 1000),
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[{ opacity, transform: [{ translateY }] }, styles.addNewButton]}
    >
      <TouchableOpacity
        style={styles.addNewButtonInner}
        onPress={onPress}
        activeOpacity={0.9}
      >
        <View style={styles.addIcon}>
          <Ionicons name="add" size={20} color="#FFFFFF" />
        </View>
        <Text style={styles.addNewButtonText}>Add new vehicle</Text>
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
    backgroundColor: "#FFFFFF",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    color: "#6B7280",
  },

  // Header
  header: {
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 16,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  headerTitle: {
    color: "#000000",
    fontSize: 26,
    fontWeight: "800",
  },

  // Scroll
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 104,
  },

  // Subtitle
  subtitle: {
    color: "#6B7280",
    fontSize: 14,
    marginBottom: 16,
  },

  // Vehicle list
  vehicleList: {
    gap: 10,
  },

  // Vehicle card
  vehicleCard: {
    borderRadius: 12,
  },
  vehicleCardInner: {
    borderRadius: 12,
  },
  vehicleCardContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 88,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
  },
  vehicleCardSelected: {
    borderWidth: 2,
    borderColor: "#050505",
    padding: 9,
  },
  vehicleCardDisabled: {
    borderColor: "#E5E7EB",
    backgroundColor: "#F3F4F6",
    opacity: 0.62,
  },

  // Disabled styles
  vehicleNameDisabled: {
    color: "#6B7280",
  },
  vehicleDescriptionDisabled: {
    color: "#4B5563",
  },

  vehicleVisual: {
    width: 62,
    height: 54,
    borderRadius: 10,
    backgroundColor: "#F9FAFB",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  vehicleVisualDisabled: {
    backgroundColor: "#E5E7EB",
  },
  vehiclePhoto: {
    width: "100%",
    height: "100%",
  },

  // Vehicle info
  vehicleInfo: {
    flex: 1,
  },
  vehicleName: {
    color: "#000000",
    fontSize: 15,
    fontWeight: "800",
  },
  vehicleDescription: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "500",
    marginTop: 2,
  },
  lastWashRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
  },
  lastWashText: {
    flex: 1,
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "600",
  },
  radioEmpty: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: "#A3A3A3",
  },
  radioDisabled: {
    borderColor: "#D1D5DB",
  },
  radioSelected: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 5,
    borderColor: "#050505",
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  radioSelectedInner: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#FFFFFF",
  },

  // Add new button
  addNewButton: {
    marginTop: 4,
  },
  addNewButtonInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    minHeight: 60,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "#9CA3AF",
    backgroundColor: "#FFFFFF",
  },
  addNewButtonText: {
    color: "#000000",
    fontWeight: "700",
    fontSize: 14,
  },
  addIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },

  // Empty State
  emptyState: {
    alignItems: "center",
    paddingVertical: 48,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000000",
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 24,
    textAlign: "center",
  },
  emptyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#000000",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  emptyButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  // Continue button
  continueWrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    backgroundColor: "#FFFFFF",
  },
  continueButton: {
    minHeight: 50,
    borderRadius: 12,
    backgroundColor: "#000000",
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
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
  },
  continueButtonTextDisabled: {
    color: "#6B7280",
  },
});
