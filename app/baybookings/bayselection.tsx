import { Ionicons } from "@expo/vector-icons";
import Mapbox, {
  Camera,
  LocationPuck,
  MapView,
  MarkerView,
} from "@rnmapbox/maps";
import * as ExpoLocation from "expo-location";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

Mapbox.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_API_KEY || "");

const { height } = Dimensions.get("window");

interface Bay {
  id: string;
  name: string;
  rating: number;
  reviews: number;
  distance: number;
  driveTime: number;
  lat: number;
  lng: number;
  packages: {
    id: string;
    name: string;
    price: number;
    description: string;
  }[];
}

const BAYS_DATA: Bay[] = [
  {
    id: "bay-1",
    name: "Accra Mall Bay Wash",
    rating: 4.8,
    reviews: 234,
    distance: 1.2,
    driveTime: 5,
    lat: 5.6366,
    lng: -0.1691,
    packages: [
      {
        id: "basic",
        name: "Basic Wash",
        price: 50,
        description: "Exterior wash + tire shine",
      },
      {
        id: "premium",
        name: "Premium Wash",
        price: 80,
        description: "Full wash + interior vacuum + dashboard",
      },
      {
        id: "deluxe",
        name: "Deluxe Detail",
        price: 150,
        description: "Complete detail + wax + engine bay",
      },
    ],
  },
  {
    id: "bay-2",
    name: "Spintex Bay Wash",
    rating: 4.6,
    reviews: 189,
    distance: 2.5,
    driveTime: 8,
    lat: 5.6489,
    lng: -0.1505,
    packages: [
      {
        id: "basic",
        name: "Basic Wash",
        price: 45,
        description: "Exterior wash + tire shine",
      },
      {
        id: "premium",
        name: "Premium Wash",
        price: 75,
        description: "Full wash + interior vacuum + dashboard",
      },
      {
        id: "deluxe",
        name: "Deluxe Detail",
        price: 140,
        description: "Complete detail + wax + engine bay",
      },
    ],
  },
  {
    id: "bay-3",
    name: "Osu Oxford Bay",
    rating: 4.9,
    reviews: 312,
    distance: 3.8,
    driveTime: 12,
    lat: 5.5557,
    lng: -0.1835,
    packages: [
      {
        id: "basic",
        name: "Basic Wash",
        price: 55,
        description: "Exterior wash + tire shine",
      },
      {
        id: "premium",
        name: "Premium Wash",
        price: 85,
        description: "Full wash + interior vacuum + dashboard",
      },
      {
        id: "deluxe",
        name: "Deluxe Detail",
        price: 160,
        description: "Complete detail + wax + engine bay",
      },
    ],
  },
];

export default function BaySelectionScreen() {
  const { vehicleType, vehicleName } = useLocalSearchParams<{
    vehicleType: string;
    vehicleName?: string;
  }>();

  const [selectedBay, setSelectedBay] = useState<Bay | null>(null);
  const [selectedPackageId, setSelectedPackageId] = useState("");
  const [userLocation, setUserLocation] = useState<[number, number]>([
    -0.187, 5.6037,
  ]);
  const sheetY = useRef(new Animated.Value(height)).current;
  const cameraRef = useRef<Camera>(null);

  useEffect(() => {
    getUserLocation();
  }, []);

  const getUserLocation = async () => {
    try {
      const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
      if (status === "granted") {
        const location = await ExpoLocation.getCurrentPositionAsync({
          accuracy: ExpoLocation.Accuracy.Balanced,
        });
        const coords: [number, number] = [
          location.coords.longitude,
          location.coords.latitude,
        ];
        setUserLocation(coords);
        cameraRef.current?.setCamera({
          centerCoordinate: coords,
          zoomLevel: 13,
          animationDuration: 1000,
        });
      }
    } catch (error) {
      console.error("Location error:", error);
    }
  };

  const handleBaySelect = (bay: Bay) => {
    setSelectedBay(bay);
    setSelectedPackageId("");

    // Fly to bay on map
    cameraRef.current?.setCamera({
      centerCoordinate: [bay.lng, bay.lat],
      zoomLevel: 15,
      animationDuration: 800,
    });

    // Slide sheet up
    Animated.spring(sheetY, {
      toValue: 0,
      damping: 25,
      useNativeDriver: true,
    }).start();
  };

  const handleCloseSheet = () => {
    Animated.timing(sheetY, {
      toValue: height,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setSelectedBay(null);
      setSelectedPackageId("");
    });
  };

  const handleSelectThisBay = () => {
    if (!selectedBay || !selectedPackageId) return;
    const selectedPackage = selectedBay.packages.find(
      (p) => p.id === selectedPackageId,
    );
    if (!selectedPackage) return;

    router.push({
      pathname: "/baybookings/dateandtime",
      params: {
        vehicleType,
        vehicleName: vehicleName || "",
        bayId: selectedBay.id,
        bayName: selectedBay.name,
        distance: selectedBay.distance.toString(),
        driveTime: selectedBay.driveTime.toString(),
        packageId: selectedPackage.id,
        packageName: selectedPackage.name,
        packageDescription: selectedPackage.description,
        price: selectedPackage.price.toString(),
      },
    });
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color="#000000" />
        </TouchableOpacity>
        <View style={styles.headerInfoCard}>
          <Text style={styles.headerInfoText}>
            Bays near you • {vehicleType}
          </Text>
        </View>
      </View>

      {/* Mapbox Map */}
      <MapView style={styles.map} styleURL="mapbox://styles/mapbox/streets-v12">
        <Camera
          ref={cameraRef}
          centerCoordinate={userLocation}
          zoomLevel={13}
        />

        {/* User location puck */}
        <LocationPuck puckBearingEnabled puckBearing="heading" />

        {/* Bay Markers */}
        {BAYS_DATA.map((bay, index) => (
          <MarkerView key={bay.id} coordinate={[bay.lng, bay.lat]}>
            <TouchableOpacity
              onPress={() => handleBaySelect(bay)}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.markerContainer,
                  selectedBay?.id === bay.id && styles.markerContainerSelected,
                  index === 0 && styles.markerContainerRecommended,
                ]}
              >
                {index === 0 && (
                  <View style={styles.recommendedBadge}>
                    <Text style={styles.recommendedText}>⭐ Best</Text>
                  </View>
                )}
                <Ionicons
                  name="location"
                  size={28}
                  color={
                    selectedBay?.id === bay.id
                      ? "#FFD700"
                      : index === 0
                        ? "#ffffff"
                        : "#0099FF"
                  }
                />
              </View>
            </TouchableOpacity>
          </MarkerView>
        ))}
      </MapView>

      {/* My Location Button */}
      <TouchableOpacity
        style={styles.myLocationButton}
        onPress={getUserLocation}
        activeOpacity={0.8}
      >
        <Ionicons name="navigate" size={22} color="#0099FF" />
      </TouchableOpacity>

      {/* Bottom Sheet */}
      {selectedBay && (
        <Animated.View
          style={[styles.bottomSheet, { transform: [{ translateY: sheetY }] }]}
        >
          <View style={styles.sheetContent}>
            <View style={styles.dragHandle} />

            <TouchableOpacity
              style={styles.closeButton}
              onPress={handleCloseSheet}
              activeOpacity={0.7}
            >
              <Ionicons name="close" size={16} color="#000000" />
            </TouchableOpacity>

            <Text style={styles.bayName}>{selectedBay.name}</Text>

            <View style={styles.bayMetaRow}>
              <View style={styles.ratingSection}>
                <Ionicons name="star" size={16} color="#eab308" />
                <Text style={styles.ratingText}>{selectedBay.rating}</Text>
                <Text style={styles.reviewsText}>
                  ({selectedBay.reviews} reviews)
                </Text>
              </View>
              <View style={styles.distanceSection}>
                <Ionicons name="location" size={16} color="#6b7280" />
                <Text style={styles.distanceText}>
                  {selectedBay.distance} km • {selectedBay.driveTime} mins
                </Text>
              </View>
            </View>

            <Text style={styles.packagesTitle}>
              Packages for your {vehicleType}:
            </Text>

            <ScrollView
              style={styles.packagesScroll}
              showsVerticalScrollIndicator={false}
            >
              {selectedBay.packages.map((pkg) => {
                const isSelected = selectedPackageId === pkg.id;
                return (
                  <TouchableOpacity
                    key={pkg.id}
                    style={[
                      styles.packageCard,
                      isSelected && styles.packageCardSelected,
                    ]}
                    onPress={() => setSelectedPackageId(pkg.id)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.packageHeader}>
                      <Text style={styles.packageName}>{pkg.name}</Text>
                      <Text style={styles.packagePrice}>GH₵ {pkg.price}</Text>
                    </View>
                    <Text style={styles.packageDescription}>
                      {pkg.description}
                    </Text>
                    <View style={styles.packageRadioWrapper}>
                      <View
                        style={[
                          styles.packageRadio,
                          isSelected && styles.packageRadioSelected,
                        ]}
                      >
                        {isSelected && <View style={styles.packageRadioDot} />}
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TouchableOpacity
              style={[
                styles.selectButton,
                !selectedPackageId && styles.selectButtonDisabled,
              ]}
              onPress={handleSelectThisBay}
              disabled={!selectedPackageId}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.selectButtonText,
                  !selectedPackageId && styles.selectButtonTextDisabled,
                ]}
              >
                Select This Bay →
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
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
    backgroundColor: "rgba(255,255,255,0.95)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerInfoCard: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerInfoText: {
    color: "#000000",
    fontWeight: "700",
    fontSize: 14,
  },
  map: {
    flex: 1,
  },
  markerContainer: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 20,
    padding: 6,
    borderWidth: 2,
    borderColor: "#0099FF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  markerContainerSelected: {
    borderColor: "#FFD700",
    backgroundColor: "#1f2937",
  },
  markerContainerRecommended: {
    backgroundColor: "#0099FF",
    borderColor: "#ffffff",
  },
  recommendedBadge: {
    position: "absolute",
    top: -26,
    backgroundColor: "#0099FF",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    minWidth: 50,
    alignItems: "center",
  },
  recommendedText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "700",
  },
  myLocationButton: {
    position: "absolute",
    bottom: 100,
    right: 24,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
    zIndex: 10,
  },
  bottomSheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 30,
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
    maxHeight: height * 0.75,
  },
  sheetContent: {
    padding: 24,
  },
  dragHandle: {
    width: 48,
    height: 4,
    backgroundColor: "#d1d5db",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 16,
  },
  closeButton: {
    position: "absolute",
    top: 24,
    right: 24,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
  },
  bayName: {
    color: "#000000",
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 8,
    paddingRight: 40,
  },
  bayMetaRow: {
    gap: 8,
    marginBottom: 16,
  },
  ratingSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ratingText: {
    color: "#000000",
    fontWeight: "600",
    fontSize: 14,
  },
  reviewsText: {
    color: "#6b7280",
    fontSize: 14,
  },
  distanceSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  distanceText: {
    color: "#6b7280",
    fontSize: 14,
  },
  packagesTitle: {
    color: "#000000",
    fontWeight: "700",
    fontSize: 15,
    marginBottom: 12,
  },
  packagesScroll: {
    maxHeight: 220,
    marginBottom: 16,
  },
  packageCard: {
    backgroundColor: "#f9fafb",
    borderWidth: 2,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    position: "relative",
  },
  packageCardSelected: {
    borderColor: "#0099FF",
    backgroundColor: "rgba(0,153,255,0.05)",
  },
  packageHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  packageName: {
    color: "#000000",
    fontWeight: "600",
    fontSize: 15,
  },
  packagePrice: {
    color: "#0099FF",
    fontWeight: "700",
    fontSize: 15,
  },
  packageDescription: {
    color: "#6b7280",
    fontSize: 13,
  },
  packageRadioWrapper: {
    position: "absolute",
    top: 16,
    right: 16,
  },
  packageRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#d1d5db",
    alignItems: "center",
    justifyContent: "center",
  },
  packageRadioSelected: {
    borderColor: "#0099FF",
  },
  packageRadioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#0099FF",
  },
  selectButton: {
    backgroundColor: "#0099FF",
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
    shadowColor: "#0099FF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  selectButtonDisabled: {
    backgroundColor: "#d1d5db",
    shadowOpacity: 0,
  },
  selectButtonText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 16,
  },
  selectButtonTextDisabled: {
    color: "#6b7280",
  },
});
