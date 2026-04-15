import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// Firebase imports
import { auth } from "../../config/firebase";
import { getActiveBookings } from "../../services/firestore/bookings";
import { getUserVehicles, Vehicle } from "../../services/firestore/vehicles";

// Vehicle types for manual selection (when no garage vehicles)
const VEHICLE_TYPES = [
  {
    id: "sedan",
    icon: "🚗",
    name: "Sedan",
    description: "Compact cars, sedans",
    priceMultiplier: 1.0,
  },
  {
    id: "suv",
    icon: "🚙",
    name: "SUV",
    description: "Crossovers, SUVs",
    priceMultiplier: 1.2,
  },
  {
    id: "truck",
    icon: "🚚",
    name: "Truck",
    description: "Pickup trucks",
    priceMultiplier: 1.3,
  },
  {
    id: "van",
    icon: "🚐",
    name: "Van",
    description: "Minivans, vans",
    priceMultiplier: 1.15,
  },
];

export default function VehicleSelectionScreen() {
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [selectedManualType, setSelectedManualType] = useState<string>("");
  const [garageVehicles, setGarageVehicles] = useState<Vehicle[]>([]);
  const [activeBookings, setActiveBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showManualSelection, setShowManualSelection] = useState(false);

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

      const vehicles = await getUserVehicles(user.uid);
      const bookings = await getActiveBookings(user.uid);

      setGarageVehicles(vehicles);
      setActiveBookings(bookings);

      // If no vehicles, show manual selection by default
      if (vehicles.length === 0) {
        setShowManualSelection(true);
      }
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
    setSelectedManualType("");
  };

  const handleManualVehicleSelect = (typeId: string) => {
    setSelectedManualType(typeId);
    setSelectedVehicle(null);
  };

  const handleContinue = () => {
    if (selectedVehicle) {
      // Pass vehicle type and details to location screen
      router.push({
        pathname: "/mobilebookings/location",
        params: {
          vehicleType: selectedVehicle.type,
          vehicleName: `${selectedVehicle.make} ${selectedVehicle.model}`,
          vehicleId: selectedVehicle.id,
          vehicleColor: selectedVehicle.color,
          licensePlate: selectedVehicle.licensePlate,
        },
      });
    } else if (selectedManualType) {
      const vehicleType = VEHICLE_TYPES.find(
        (v) => v.id === selectedManualType,
      );
      router.push({
        pathname: "/mobilebookings/location",
        params: {
          vehicleType: selectedManualType,
          vehicleName: vehicleType?.name || selectedManualType,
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
        <ActivityIndicator size="large" color="#FFD700" />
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
          <Ionicons name="arrow-back" size={20} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Choose Your Vehicle</Text>
      </Animated.View>

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.Text style={[styles.subtitle, { opacity: subtitleOpacity }]}>
          {!showManualSelection && garageVehicles.length > 0
            ? "Select from your garage"
            : "What type of vehicle?"}
        </Animated.Text>

        <View style={styles.vehicleList}>
          {/* Garage Vehicles */}
          {!showManualSelection && garageVehicles.length > 0 && (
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

          {/* Manual Vehicle Type Selection (only when no garage vehicles) */}
          {showManualSelection && (
            <>
              {VEHICLE_TYPES.map((vehicle, index) => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  isGarageVehicle={false}
                  isSelected={selectedManualType === vehicle.id}
                  onSelect={() => handleManualVehicleSelect(vehicle.id)}
                  index={index}
                />
              ))}

              {/* Add New Vehicle Button for users with no vehicles */}
              <AddNewVehicleButton
                onPress={handleAddNewVehicle}
                delay={0.5 + VEHICLE_TYPES.length * 0.1}
              />
            </>
          )}

          {/* Empty State */}
          {!showManualSelection && garageVehicles.length === 0 && (
            <View style={styles.emptyState}>
              <Ionicons name="car-outline" size={64} color="#6b7280" />
              <Text style={styles.emptyTitle}>No vehicles in garage</Text>
              <Text style={styles.emptySubtitle}>
                Add your first vehicle to get started
              </Text>
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={handleAddNewVehicle}
                activeOpacity={0.8}
              >
                <Ionicons name="add" size={20} color="#ffffff" />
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
              !selectedManualType &&
              styles.continueButtonDisabled,
          ]}
          onPress={handleContinue}
          disabled={!selectedVehicle && !selectedManualType}
          activeOpacity={0.85}
        >
          <Text
            style={[
              styles.continueButtonText,
              !selectedVehicle &&
                !selectedManualType &&
                styles.continueButtonTextDisabled,
            ]}
          >
            Continue →
          </Text>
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
}: {
  vehicle: any;
  isGarageVehicle: boolean;
  isSelected: boolean;
  onSelect: () => void;
  index: number;
  disabled?: boolean;
  statusText?: string;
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

  const getIcon = () => {
    if (isGarageVehicle) {
      return "🚗";
    }
    return vehicle.icon;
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
        {/* Background */}
        <View
          style={[
            styles.vehicleCardBg,
            isSelected && styles.vehicleCardBgSelected,
            disabled && styles.vehicleCardBgDisabled,
          ]}
        />

        {/* Border */}
        <View
          style={[
            styles.vehicleCardBorder,
            isSelected && styles.vehicleCardBorderSelected,
            disabled && styles.vehicleCardBorderDisabled,
          ]}
        />

        {/* Status Badge */}
        <View
          style={[
            styles.statusBadge,
            disabled ? styles.statusBadgeActive : styles.statusBadgeAvailable,
          ]}
        >
          <Text
            style={[
              styles.statusBadgeText,
              disabled
                ? styles.statusBadgeTextActive
                : styles.statusBadgeTextAvailable,
            ]}
          >
            {statusText.toUpperCase()}
          </Text>
        </View>

        <View style={styles.vehicleCardContent}>
          {/* Icon */}
          {isGarageVehicle ? (
            <View
              style={[styles.garageIcon, disabled && styles.garageIconDisabled]}
            >
              <Text
                style={[
                  styles.garageIconText,
                  disabled && styles.garageIconTextDisabled,
                ]}
              >
                {getIcon()}
              </Text>
            </View>
          ) : (
            <Text
              style={[
                styles.vehicleIcon,
                disabled && styles.vehicleIconDisabled,
              ]}
            >
              {getIcon()}
            </Text>
          )}

          {/* Info */}
          <View style={styles.vehicleInfo}>
            <Text
              style={[
                styles.vehicleName,
                disabled && styles.vehicleNameDisabled,
              ]}
            >
              {getDisplayName()}
            </Text>
            <Text
              style={[
                styles.vehicleDescription,
                disabled && styles.vehicleDescriptionDisabled,
              ]}
            >
              {getDescription()}
            </Text>
          </View>

          {/* Check mark */}
          {isSelected && (
            <Animated.View
              style={[styles.checkmark, { transform: [{ scale: checkScale }] }]}
            >
              <Ionicons name="checkmark" size={16} color="#000000" />
            </Animated.View>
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
        <Ionicons name="add" size={20} color="#FFD700" />
        <Text style={styles.addNewButtonText}>Add New Vehicle</Text>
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
    backgroundColor: "#000000",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#000000",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    color: "#9ca3af",
  },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 24,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "700",
  },

  // Scroll
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 120,
  },

  // Subtitle
  subtitle: {
    color: "#9ca3af",
    fontSize: 16,
    marginBottom: 24,
  },

  // Vehicle list
  vehicleList: {
    gap: 16,
  },

  // Vehicle card
  vehicleCard: {
    borderRadius: 16,
    overflow: "hidden",
  },
  vehicleCardInner: {
    position: "relative",
  },
  vehicleCardBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  vehicleCardBgSelected: {
    backgroundColor: "rgba(255,215,0,0.2)",
  },
  vehicleCardBorder: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#374151",
  },
  vehicleCardBgDisabled: {
    backgroundColor: "rgba(107, 114, 128, 0.2)",
    opacity: 0.6,
  },
  vehicleCardBorderDisabled: {
    borderColor: "#6b7280",
  },

  // Status badge
  statusBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    minWidth: 80,
    alignItems: "center",
  },
  statusBadgeAvailable: {
    backgroundColor: "rgba(34, 197, 94, 0.2)",
    borderWidth: 1,
    borderColor: "#22c55e",
  },
  statusBadgeActive: {
    backgroundColor: "rgba(239, 68, 68, 0.2)",
    borderWidth: 1,
    borderColor: "#ef4444",
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: "700",
  },
  statusBadgeTextAvailable: {
    color: "#22c55e",
  },
  statusBadgeTextActive: {
    color: "#ef4444",
  },

  // Disabled styles
  garageIconDisabled: {
    backgroundColor: "#6b7280",
    opacity: 0.6,
  },
  garageIconTextDisabled: {
    opacity: 0.6,
  },
  vehicleIconDisabled: {
    opacity: 0.6,
  },
  vehicleNameDisabled: {
    color: "#6b7280",
  },
  vehicleDescriptionDisabled: {
    color: "#4b5563",
  },

  // Garage icon
  garageIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#FFD700",
    alignItems: "center",
    justifyContent: "center",
  },
  garageIconText: {
    fontSize: 24,
  },

  // Vehicle icon
  vehicleIcon: {
    fontSize: 40,
  },

  // Vehicle info
  vehicleInfo: {
    flex: 1,
  },
  vehicleName: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "700",
  },
  vehicleDescription: {
    color: "#9ca3af",
    fontSize: 14,
    marginTop: 4,
  },

  // Checkmark
  checkmark: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#FFD700",
    alignItems: "center",
    justifyContent: "center",
  },

  // Add new button
  addNewButton: {
    marginTop: 8,
  },
  addNewButtonInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 20,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "#4b5563",
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  addNewButtonText: {
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 16,
  },

  // Empty State
  emptyState: {
    alignItems: "center",
    paddingVertical: 48,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#9ca3af",
    marginBottom: 24,
    textAlign: "center",
  },
  emptyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFD700",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  emptyButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000000",
  },

  // Continue button
  continueWrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 24,
    backgroundColor: "#000000",
  },
  continueButton: {
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: "#00D4FF",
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
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 16,
  },
  continueButtonTextDisabled: {
    color: "#6b7280",
  },
});
