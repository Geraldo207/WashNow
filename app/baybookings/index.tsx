import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
    Animated,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Vehicle {
  id: string;
  name: string;
  type: string;
  color: string;
}

// ---------------------------------------------------------------------------
// Vehicle Data
// ---------------------------------------------------------------------------

const VEHICLE_TYPES = [
  {
    id: "sedan",
    icon: "🚗",
    name: "Sedan",
    description: "Compact cars, sedans",
  },
  {
    id: "suv",
    icon: "🚙",
    name: "SUV",
    description: "Crossovers, SUVs",
  },
  {
    id: "truck",
    icon: "🚚",
    name: "Truck",
    description: "Pickup trucks",
  },
  {
    id: "van",
    icon: "🚐",
    name: "Van",
    description: "Minivans, vans",
  },
];

// Demo garage vehicles
const DEMO_GARAGE: Vehicle[] = [
  {
    id: "1",
    name: "Toyota Camry",
    type: "Sedan",
    color: "Silver",
  },
];

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function BayVehicleSelectionScreen() {
  const [selectedVehicle, setSelectedVehicle] = useState<string>("");
  const [selectedVehicleName, setSelectedVehicleName] = useState<string>("");
  const [showManualSelection, setShowManualSelection] = useState(
    DEMO_GARAGE.length === 0,
  );

  const garageVehicles = DEMO_GARAGE;

  // Animated values
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(-20)).current;
  const subtitleOpacity = useRef(new Animated.Value(0)).current;
  const buttonOpacity = useRef(new Animated.Value(0)).current;
  const buttonY = useRef(new Animated.Value(20)).current;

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

  // Handlers
  const handleGarageVehicleSelect = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle.id);
    setSelectedVehicleName(vehicle.name);
  };

  const handleManualVehicleSelect = (typeId: string) => {
    setSelectedVehicle(typeId);
    setSelectedVehicleName("");
  };

  const handleContinue = () => {
    if (selectedVehicle) {
      router.push({
        pathname: "/baybookings/bayselection",
        params: {
          vehicleType: selectedVehicle,
          vehicleName: selectedVehicleName || undefined,
        },
      });
    }
  };

  // Render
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
              {garageVehicles.map((vehicle, index) => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  isGarageVehicle
                  isSelected={selectedVehicle === vehicle.id}
                  onSelect={() => handleGarageVehicleSelect(vehicle)}
                  index={index}
                />
              ))}

              {/* Add New Vehicle Button */}
              <AddNewVehicleButton
                onPress={() => setShowManualSelection(true)}
                delay={0.3 + garageVehicles.length * 0.1}
              />
            </>
          )}

          {/* Manual Vehicle Type Selection */}
          {showManualSelection && (
            <>
              {VEHICLE_TYPES.map((vehicle, index) => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  isGarageVehicle={false}
                  isSelected={selectedVehicle === vehicle.id}
                  onSelect={() => handleManualVehicleSelect(vehicle.id)}
                  index={index}
                />
              ))}

              {/* Back to Garage Button */}
              {garageVehicles.length > 0 && (
                <BackToGarageButton
                  onPress={() => {
                    setShowManualSelection(false);
                    setSelectedVehicle("");
                  }}
                />
              )}
            </>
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
            !selectedVehicle && styles.continueButtonDisabled,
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
}: {
  vehicle: any;
  isGarageVehicle: boolean;
  isSelected: boolean;
  onSelect: () => void;
  index: number;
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

  return (
    <Animated.View
      style={[styles.vehicleCard, { opacity, transform: [{ translateX }] }]}
    >
      <TouchableOpacity
        style={styles.vehicleCardInner}
        onPress={onSelect}
        activeOpacity={0.9}
      >
        {/* Background */}
        <View
          style={[
            styles.vehicleCardBg,
            isSelected && styles.vehicleCardBgSelected,
          ]}
        />

        {/* Border */}
        <View
          style={[
            styles.vehicleCardBorder,
            isSelected && styles.vehicleCardBorderSelected,
          ]}
        />

        <View style={styles.vehicleCardContent}>
          {/* Icon */}
          {isGarageVehicle ? (
            <View style={styles.garageIcon}>
              <Text style={styles.garageIconText}>🚗</Text>
            </View>
          ) : (
            <Text style={styles.vehicleIcon}>{vehicle.icon}</Text>
          )}

          {/* Info */}
          <View style={styles.vehicleInfo}>
            <Text style={styles.vehicleName}>{vehicle.name}</Text>
            <Text style={styles.vehicleDescription}>
              {isGarageVehicle
                ? `${vehicle.type} • ${vehicle.color}`
                : vehicle.description}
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
// Back to Garage Button
// ---------------------------------------------------------------------------

function BackToGarageButton({ onPress }: { onPress: () => void }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(10)).current;

  useEffect(() => {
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
    ]).start();
  }, []);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      <TouchableOpacity
        style={styles.backToGarageButton}
        onPress={onPress}
        activeOpacity={0.9}
      >
        <Text style={styles.backToGarageText}>← Back to My Garage</Text>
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
  vehicleCardBorderSelected: {
    borderColor: "#FFD700",
  },
  vehicleCardContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    padding: 20,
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

  // Back to garage button
  backToGarageButton: {
    marginTop: 8,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.05)",
    alignItems: "center",
  },
  backToGarageText: {
    color: "#9ca3af",
    fontWeight: "600",
    fontSize: 15,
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
