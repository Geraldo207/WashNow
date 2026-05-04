import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { Booking, getActiveBookings } from "../services/firestore/bookings";
import { getCurrentUserData } from "../services/firestore/users";
import {
  deleteVehicleFromGarage,
  getUserVehicles,
  Vehicle,
} from "../services/firestore/vehicles";

function isBayBooking(booking: Booking): booking is Booking {
  return booking.type === "bay";
}

function GarageServiceSheet({
  vehicle,
  visible,
  bayDisabled,
  onClose,
  onDeleteVehicle,
  onSelectService,
}: {
  vehicle: Vehicle | null;
  visible: boolean;
  bayDisabled: boolean;
  onClose: () => void;
  onDeleteVehicle: (vehicle: Vehicle) => void;
  onSelectService: (serviceType: "mobile" | "bay") => void;
}) {
  const translateY = useSharedValue(520);

  React.useEffect(() => {
    translateY.value = visible
      ? withSpring(0, { damping: 22, stiffness: 190 })
      : withTiming(520, { duration: 240 });
  }, [translateY, visible]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!visible || !vehicle) return null;

  const vehicleName = `${vehicle.make} ${vehicle.model}`;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.sheetOverlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <Animated.View style={[styles.serviceSheet, animatedStyle]}>
          <TouchableOpacity activeOpacity={1}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleBlock}>
                <Text style={styles.sheetTitle}>{vehicleName}</Text>
                <Text style={styles.sheetPlate}>{vehicle.licensePlate}</Text>
                <Text style={styles.sheetMeta}>
                  {vehicle.year} - {vehicle.color} - {vehicle.type}
                </Text>
              </View>
              <View style={styles.sheetActions}>
                <TouchableOpacity
                  style={styles.sheetIconButton}
                  onPress={() => {
                    onClose();
                    router.push({
                      pathname: "/addvehicle",
                      params: { vehicleId: vehicle.id },
                    });
                  }}
                  activeOpacity={0.72}
                >
                  <Ionicons name="pencil" size={18} color="#050505" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.sheetIconButton}
                  onPress={() => onDeleteVehicle(vehicle)}
                  activeOpacity={0.72}
                >
                  <Ionicons name="trash-outline" size={18} color="#EF4444" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.serviceTileRow}>
              <TouchableOpacity
                style={styles.serviceTile}
                onPress={() => onSelectService("mobile")}
                activeOpacity={0.84}
              >
                <Ionicons name="sparkles" size={26} color="#B48A00" />
                <Text style={styles.serviceTileTitle}>Mobile wash</Text>
                <Text style={styles.serviceTileSubtitle}>Washer comes to you</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.serviceTile, bayDisabled && styles.serviceTileDisabled]}
                onPress={() => !bayDisabled && onSelectService("bay")}
                disabled={bayDisabled}
                activeOpacity={bayDisabled ? 1 : 0.84}
              >
                <Ionicons
                  name="car-sport"
                  size={26}
                  color={bayDisabled ? "#6B7280" : "#276EF1"}
                />
                <Text style={styles.serviceTileTitle}>Bay wash</Text>
                <Text style={styles.serviceTileSubtitle}>
                  {bayDisabled ? "Bay wash in progress" : "Choose a bay"}
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Animated.View>
      </TouchableOpacity>
    </Modal>
  );
}

export default function GarageScreen() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [showServiceSheet, setShowServiceSheet] = useState(false);
  const [hasActiveBay, setHasActiveBay] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadVehicles = useCallback(async () => {
    try {
      const user = await getCurrentUserData();
      if (!user?.id) {
        setVehicles([]);
        return;
      }

      const garageVehicles = await getUserVehicles(user.id);
      const activeBookings = await getActiveBookings(user.id);
      setVehicles(garageVehicles);
      setHasActiveBay(activeBookings.filter(isBayBooking).length > 0);
    } catch (error) {
      console.error("Error loading garage:", error);
      Alert.alert("Error", "Failed to load your garage. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadVehicles();
    }, [loadVehicles]),
  );

  const handleDelete = (vehicle: Vehicle) => {
    const vehicleName = `${vehicle.make} ${vehicle.model}`;

    Alert.alert(
      "Delete vehicle?",
      `${vehicleName} will be removed from your garage.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteVehicleFromGarage(vehicle.id);
              setVehicles((current) =>
                current.filter((item) => item.id !== vehicle.id),
              );
            } catch (error) {
              console.error("Error deleting vehicle:", error);
              Alert.alert("Error", "Failed to delete vehicle.");
            }
          },
        },
      ],
    );
  };

  const handleVehiclePress = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setShowServiceSheet(true);
  };

  const handleServiceSelect = (serviceType: "mobile" | "bay") => {
    if (!selectedVehicle) return;

    const params = {
      vehicleId: selectedVehicle.id,
      vehicleType: selectedVehicle.type,
      vehicleName: `${selectedVehicle.make} ${selectedVehicle.model}`,
      vehicleColor: selectedVehicle.color,
      licensePlate: selectedVehicle.licensePlate,
      serviceType,
    };

    setShowServiceSheet(false);

    if (serviceType === "mobile") {
      router.push({
        pathname: "/mobilebookings/package",
        params,
      });
      return;
    }

    router.push({
      pathname: "/baybookings/bayselection",
      params,
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <ActivityIndicator size="large" color="#000000" />
        <Text style={styles.loadingText}>Loading your garage...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={22} color="#000000" />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.title}>My Garage</Text>
          <Text style={styles.subtitle}>
            {vehicles.length} saved vehicle{vehicles.length === 1 ? "" : "s"}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => router.push("/addvehicle")}
          activeOpacity={0.7}
        >
          <Ionicons name="add" size={24} color="#000000" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {vehicles.length === 0 ? (
          <TouchableOpacity
            style={styles.emptyCard}
            onPress={() => router.push("/addvehicle")}
            activeOpacity={0.85}
          >
            <Ionicons name="car-outline" size={48} color="#6B7280" />
            <Text style={styles.emptyTitle}>No vehicles yet</Text>
            <Text style={styles.emptySubtitle}>
              Add your first car to use it across bookings.
            </Text>
            <View style={styles.addButton}>
              <Text style={styles.addButtonText}>Add Vehicle</Text>
            </View>
          </TouchableOpacity>
        ) : (
          vehicles.map((vehicle) => (
            <TouchableOpacity
              key={vehicle.id}
              style={styles.vehicleCard}
              onPress={() => handleVehiclePress(vehicle)}
              activeOpacity={0.86}
            >
              <View style={styles.vehicleIcon}>
                <Ionicons name="car" size={30} color="#6B7280" />
              </View>
              <View style={styles.vehicleInfo}>
                <View style={styles.vehicleTitleRow}>
                  <Text style={styles.vehicleName}>
                    {vehicle.make} {vehicle.model}
                  </Text>
                  {vehicle.isPrimary && (
                    <View style={styles.primaryBadge}>
                      <Text style={styles.primaryBadgeText}>Primary</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.vehicleMeta}>
                  {vehicle.year} • {vehicle.color} • {vehicle.type}
                </Text>
                <Text style={styles.vehiclePlate}>{vehicle.licensePlate}</Text>
              </View>
              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={styles.cardActionButton}
                  onPress={() =>
                    router.push({
                      pathname: "/addvehicle",
                      params: { vehicleId: vehicle.id },
                    })
                  }
                  activeOpacity={0.7}
                >
                  <Ionicons name="pencil" size={18} color="#000000" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cardActionButton}
                  onPress={() => handleDelete(vehicle)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="trash-outline" size={18} color="#EF4444" />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
      <GarageServiceSheet
        visible={showServiceSheet}
        vehicle={selectedVehicle}
        bayDisabled={hasActiveBay}
        onClose={() => setShowServiceSheet(false)}
        onDeleteVehicle={(vehicle) => {
          setShowServiceSheet(false);
          handleDelete(vehicle);
        }}
        onSelectService={handleServiceSelect}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F3F4F6",
  },
  loadingScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  loadingText: {
    color: "#6B7280",
    marginTop: 12,
    fontSize: 15,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 20,
    backgroundColor: "#FFFFFF",
    gap: 14,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#000000",
  },
  subtitle: {
    marginTop: 2,
    fontSize: 14,
    color: "#6B7280",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    gap: 14,
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.06)",
    padding: 28,
    alignItems: "center",
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#000000",
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 20,
  },
  addButton: {
    marginTop: 6,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 22,
    backgroundColor: "#000000",
  },
  addButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  vehicleCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.06)",
    padding: 16,
  },
  vehicleIcon: {
    width: 62,
    height: 62,
    borderRadius: 16,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  vehicleInfo: {
    flex: 1,
  },
  vehicleTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 4,
  },
  vehicleName: {
    fontSize: 17,
    fontWeight: "800",
    color: "#000000",
  },
  vehicleMeta: {
    fontSize: 13,
    color: "#6B7280",
    textTransform: "capitalize",
    marginBottom: 3,
  },
  vehiclePlate: {
    fontSize: 12,
    fontWeight: "700",
    color: "#000000",
  },
  primaryBadge: {
    borderRadius: 12,
    backgroundColor: "rgba(0, 0, 0, 0.08)",
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  primaryBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#000000",
  },
  cardActions: {
    gap: 8,
  },
  cardActionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.28)",
    justifyContent: "flex-end",
  },
  serviceSheet: {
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
  sheetHeader: {
    minHeight: 78,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 14,
    marginBottom: 20,
  },
  sheetTitleBlock: {
    flex: 1,
  },
  sheetTitle: {
    color: "#050505",
    fontSize: 21,
    fontWeight: "800",
    lineHeight: 26,
    marginBottom: 5,
  },
  sheetPlate: {
    color: "#050505",
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 5,
  },
  sheetMeta: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  sheetActions: {
    flexDirection: "row",
    gap: 8,
  },
  sheetIconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  serviceTileRow: {
    flexDirection: "row",
    gap: 12,
  },
  serviceTile: {
    flex: 1,
    minHeight: 132,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    padding: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  serviceTileDisabled: {
    opacity: 0.52,
  },
  serviceTileTitle: {
    color: "#050505",
    fontSize: 15,
    fontWeight: "800",
    textAlign: "center",
    marginTop: 10,
    marginBottom: 5,
  },
  serviceTileSubtitle: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "600",
    lineHeight: 15,
    textAlign: "center",
  },
});
