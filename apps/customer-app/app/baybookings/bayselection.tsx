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
  Alert,
  Animated,
  ActivityIndicator,
  Dimensions,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

Mapbox.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_API_KEY || "");

const { height } = Dimensions.get("window");
type SheetState = "expanded" | "collapsed" | "hidden";
type BaySearchState = "searching" | "found";

const DEFAULT_SEARCH_LOCATION = {
  label: "East Legon",
  coordinate: [-0.1691, 5.6366] as [number, number],
};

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
    name: "WashCom House",
    rating: 4.7,
    reviews: 128,
    distance: 1.2,
    driveTime: 5,
    lat: 5.6366,
    lng: -0.1691,
    packages: [
      {
        id: "basic",
        name: "Basic Wash",
        price: 60,
        description: "Exterior wash, Tyre shine",
      },
      {
        id: "standard",
        name: "Standard Wash",
        price: 90,
        description: "Exterior wash, Interior vacuum, Dashboard wipe, Tyre shine",
      },
      {
        id: "deluxe",
        name: "Deluxe Wash",
        price: 120,
        description:
          "Exterior wash, Interior vacuum, Dashboard cleaning, Tyre shine, Air freshener",
      },
      {
        id: "premium",
        name: "Premium Wash",
        price: 160,
        description: "Everything in Deluxe, Seat trim, Deep cleaning, Premium polish",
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
  const params = useLocalSearchParams<{
    vehicleType: string;
    vehicleName?: string;
    vehicleId?: string;
    vehicleColor?: string;
    licensePlate?: string;
    serviceType?: string;
  }>();
  const { vehicleType, vehicleName } = params;

  const [selectedBay, setSelectedBay] = useState<Bay | null>(null);
  const [selectedPackageId, setSelectedPackageId] = useState("");
  const [currentLocation, setCurrentLocation] = useState<[number, number]>([
    -0.187, 5.6037,
  ]);
  const [searchLocation, setSearchLocation] = useState(DEFAULT_SEARCH_LOCATION);
  const [bays, setBays] = useState<Bay[]>(BAYS_DATA);
  const [sheetState, setSheetState] = useState<SheetState>("collapsed");
  const [searchState, setSearchState] = useState<BaySearchState>("searching");
  const [isPickingArea, setIsPickingArea] = useState(false);
  const sheetDragY = useRef(new Animated.Value(0)).current;
  const cameraRef = useRef<Camera>(null);
  const selectedBayRef = useRef<Bay | null>(null);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    getUserLocation();

    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  useEffect(() => {
    refetchBaysForSearchLocation(searchLocation.coordinate);
    cameraRef.current?.setCamera({
      centerCoordinate: searchLocation.coordinate,
      zoomLevel: 13.6,
      animationDuration: 700,
    });
  }, [searchLocation]);

  useEffect(() => {
    selectedBayRef.current = selectedBay;
  }, [selectedBay]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 10,
      onPanResponderMove: (_, gesture) => {
        sheetDragY.setValue(gesture.dy);
      },
      onPanResponderRelease: (_, gesture) => {
        sheetDragY.setValue(0);

        if (gesture.dy > 90) {
          setSheetState((current) => (current === "expanded" ? "collapsed" : "hidden"));
        } else if (gesture.dy < -45) {
          setSheetState("expanded");
        }
      },
    }),
  ).current;

  const refetchBaysForSearchLocation = (coordinate: [number, number]) => {
    setSearchState("searching");
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);

    const [lng, lat] = coordinate;
    const nearbyBays = BAYS_DATA.map((bay) => {
      const approximateDistance =
        Math.sqrt(Math.pow(bay.lng - lng, 2) + Math.pow(bay.lat - lat, 2)) * 111;
      return {
        ...bay,
        distance: Number(Math.max(0.4, approximateDistance).toFixed(1)),
      };
    }).sort((a, b) => a.distance - b.distance);

    setBays(nearbyBays);
    setSelectedBay(null);
    setSelectedPackageId("");
    setSheetState("hidden");

    searchTimerRef.current = setTimeout(() => {
      setSearchState("found");
      setSheetState("collapsed");
    }, 1200);
  };

  const setSearchArea = (label: string, coordinate: [number, number]) => {
    setIsPickingArea(false);
    setSearchLocation({ label, coordinate });
  };

  const handleChangeArea = () => {
    Alert.alert("Change search area", "Choose where to search for bay washes.", [
      {
        text: "Use current location",
        onPress: () => setSearchArea("Current location", currentLocation),
      },
      {
        text: "Search East Legon",
        onPress: () => setSearchArea("East Legon", [-0.1691, 5.6366]),
      },
      {
        text: "Search Spintex",
        onPress: () => setSearchArea("Spintex", [-0.1505, 5.6489]),
      },
      {
        text: "Pick on map",
        onPress: () => {
          setIsPickingArea(true);
          setSheetState("collapsed");
        },
      },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const handleMapPress = (event: any) => {
    if (!isPickingArea) return;
    const coordinates = event?.geometry?.coordinates;
    if (!Array.isArray(coordinates) || coordinates.length < 2) return;
    setSearchArea("Custom area", [coordinates[0], coordinates[1]]);
  };

  const handleToggleSheet = () => {
    setSheetState((current) => (current === "expanded" ? "collapsed" : "expanded"));
  };

  const handleCloseSheet = () => {
    setSelectedBay(null);
    setSelectedPackageId("");
    setSheetState("hidden");
  };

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
        setCurrentLocation(coords);
      }
    } catch (error) {
      console.error("Location error:", error);
    }
  };

  const handleBaySelect = (bay: Bay) => {
    setSelectedBay(bay);
    setSelectedPackageId("");
    setSheetState("expanded");

    cameraRef.current?.setCamera({
      centerCoordinate: [bay.lng, bay.lat],
      zoomLevel: 15,
      animationDuration: 800,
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
        ...params,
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
          <Ionicons name="chevron-back" size={30} color="#000000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {searchState === "searching" ? "Finding bays" : "Bays nearby"}
        </Text>
        <Text style={styles.headerSubtitle}>
          {searchState === "searching"
            ? `Searching near ${searchLocation.label} for available bay washes.`
            : `We found ${bays.length} bay${bays.length === 1 ? "" : "s"} near ${searchLocation.label}.`}
        </Text>
        {searchState === "found" ? (
          <View style={styles.headerActions}>
            <View style={styles.distancePill}>
              <Ionicons name="location-outline" size={21} color="#000000" />
              <Text style={styles.distancePillText}>
                Within {selectedBay?.distance || bays[0]?.distance || 1.2} km
              </Text>
            </View>
            <TouchableOpacity
              style={styles.changeAreaButton}
              onPress={handleChangeArea}
              activeOpacity={0.8}
            >
              <Text style={styles.changeAreaLabel}>Searching near</Text>
              <Text style={styles.changeAreaText} numberOfLines={1}>
                {searchLocation.label}
              </Text>
              <Text style={styles.changeAreaAction}>Change</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.searchingPill}>
            <ActivityIndicator size="small" color="#000000" />
            <Text style={styles.searchingPillText}>Checking bay availability</Text>
          </View>
        )}
        {isPickingArea && (
          <Text style={styles.pickHint}>Tap the map to choose a new search area.</Text>
        )}
      </View>

      <MapView
        style={styles.map}
        styleURL="mapbox://styles/mapbox/light-v11"
        logoEnabled={false}
        attributionEnabled={false}
        compassEnabled={false}
        onPress={handleMapPress}
      >
        <Camera
          ref={cameraRef}
          centerCoordinate={searchLocation.coordinate}
          zoomLevel={13}
        />

        <LocationPuck puckBearingEnabled puckBearing="heading" />

        {searchState === "found" && bays.map((bay, index) => (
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
                <Ionicons
                  name="business-outline"
                  size={30}
                  color="#FFFFFF"
                />
              </View>
              <View style={styles.markerDot} />
            </TouchableOpacity>
          </MarkerView>
        ))}
      </MapView>
      {searchState === "searching" && (
        <View pointerEvents="none" style={styles.mapSearchOverlay}>
          <View style={styles.searchRadar}>
            <ActivityIndicator size="large" color="#000000" />
          </View>
          <Text style={styles.searchOverlayTitle}>Searching bays</Text>
          <Text style={styles.searchOverlaySubtitle}>
            Finding nearby bays with packages for your {vehicleName || "vehicle"}.
          </Text>
        </View>
      )}

      <TouchableOpacity
        style={styles.myLocationButton}
        onPress={getUserLocation}
        activeOpacity={0.8}
      >
        <Ionicons name="locate" size={30} color="#000000" />
      </TouchableOpacity>

      {searchState === "found" && sheetState === "hidden" && (
        <TouchableOpacity
          style={styles.showSheetButton}
          onPress={() => setSheetState("collapsed")}
          activeOpacity={0.84}
        >
          <Ionicons name="business-outline" size={20} color="#FFFFFF" />
          <Text style={styles.showSheetText}>{bays.length} bays</Text>
          <Ionicons name="chevron-up" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      )}

      {/* Bottom Sheet */}
      {searchState === "found" && sheetState !== "hidden" && (
        <Animated.View
          style={[
            styles.bottomSheet,
            sheetState === "collapsed" && styles.bottomSheetCollapsed,
            { transform: [{ translateY: sheetDragY }] },
          ]}
        >
          <View
            style={[
              styles.sheetContent,
              sheetState === "collapsed" && styles.sheetContentCollapsed,
            ]}
          >
            <TouchableOpacity
              style={styles.handleButton}
              onPress={handleToggleSheet}
              activeOpacity={0.8}
              {...panResponder.panHandlers}
            >
              <View style={styles.dragHandle} />
            </TouchableOpacity>

            {sheetState === "collapsed" && (
              <View
                style={styles.collapsedPreview}
              >
                <View style={styles.collapsedIcon}>
                  <Ionicons name="business-outline" size={22} color="#FFFFFF" />
                </View>
                <View style={styles.collapsedCopy}>
                  <Text style={styles.collapsedTitle}>
                    {bays.length} bays found near {searchLocation.label}
                  </Text>
                  <Text style={styles.collapsedSubtitle}>
                    Pull up or tap a bay below.
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.expandButton}
                  onPress={handleToggleSheet}
                  activeOpacity={0.78}
                >
                  <Ionicons name="chevron-up" size={22} color="#000000" />
                </TouchableOpacity>
              </View>
            )}

            {sheetState === "collapsed" && (
              <View style={styles.collapsedBayList}>
                {bays.slice(0, 2).map((bay) => (
                  <TouchableOpacity
                    key={bay.id}
                    style={styles.collapsedBayRow}
                    onPress={() => handleBaySelect(bay)}
                    activeOpacity={0.82}
                  >
                    <Text style={styles.collapsedBayName} numberOfLines={1}>
                      {bay.name}
                    </Text>
                    <Text style={styles.collapsedBayMeta}>
                      {bay.distance} km · {bay.driveTime} min
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {sheetState === "expanded" && (
              <>

            <TouchableOpacity
              style={styles.closeButton}
              onPress={handleCloseSheet}
              activeOpacity={0.7}
            >
              <Ionicons name="close" size={16} color="#000000" />
            </TouchableOpacity>

            <ScrollView
              style={styles.expandedSheetScroll}
              contentContainerStyle={styles.expandedSheetContent}
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled
            >
              <Text style={styles.packagesTitle}>Nearby bays</Text>
              <Text style={styles.packagesSubtitle}>
                Choose from the list or tap a marker on the map.
              </Text>

              <View style={styles.bayList}>
                {bays.map((bay) => {
                  const isSelected = selectedBay?.id === bay.id;
                  return (
                    <TouchableOpacity
                      key={bay.id}
                      style={[styles.bayListRow, isSelected && styles.bayListRowSelected]}
                      onPress={() => handleBaySelect(bay)}
                      activeOpacity={0.82}
                    >
                      <View style={styles.bayListIcon}>
                        <Ionicons name="business-outline" size={19} color="#FFFFFF" />
                      </View>
                      <View style={styles.bayListCopy}>
                        <Text style={styles.bayListName}>{bay.name}</Text>
                        <Text style={styles.bayListMeta}>
                          {bay.distance} km away · {bay.driveTime} min drive · {bay.rating} rating
                        </Text>
                      </View>
                      <Ionicons
                        name={isSelected ? "checkmark-circle" : "chevron-forward"}
                        size={21}
                        color="#000000"
                      />
                    </TouchableOpacity>
                  );
                })}
              </View>

              {selectedBay ? (
                <>
                  <View style={styles.sheetDivider} />

                  <View style={styles.bayHeaderRow}>
                    <View style={styles.bayIcon}>
                      <Ionicons name="business-outline" size={48} color="#FFFFFF" />
                    </View>
                    <View style={styles.bayHeaderCopy}>
                      <Text style={styles.bayName}>{selectedBay.name}</Text>
                      <View style={styles.ratingSection}>
                        <Ionicons name="star-outline" size={22} color="#000000" />
                        <Text style={styles.ratingText}>{selectedBay.rating}</Text>
                        <Text style={styles.reviewsText}>
                          ({selectedBay.reviews} reviews)
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.bayMetaRow}>
                    <View style={styles.distanceSection}>
                      <Ionicons name="location-outline" size={22} color="#000000" />
                      <Text style={styles.distanceText}>
                        {selectedBay.name.split(" Bay")[0]}
                      </Text>
                    </View>
                    <Text style={styles.awayText}>{selectedBay.distance} km away</Text>
                  </View>

                  <Text style={styles.packagesTitle}>Select a package</Text>
                  <Text style={styles.packagesSubtitle}>
                    Choose the package that suits your needs.
                  </Text>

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
                    <View
                      style={[
                        styles.packageRadio,
                        isSelected && styles.packageRadioSelected,
                      ]}
                    >
                      {isSelected && <View style={styles.packageRadioDot} />}
                    </View>
                    <Ionicons
                      name={
                        pkg.id === "deluxe"
                          ? "shield-checkmark-outline"
                          : pkg.id === "premium"
                            ? "sparkles-outline"
                            : "car-sport-outline"
                      }
                      size={22}
                      color="#000000"
                    />
                    <View style={styles.packageHeader}>
                      <View style={styles.packageCopy}>
                        <Text style={styles.packageName}>{pkg.name}</Text>
                        <Text style={styles.packageDescription}>
                          {pkg.description}
                        </Text>
                      </View>
                      <Text style={styles.packagePrice}>GHS {pkg.price}.00</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
                </>
              ) : (
                <View style={styles.selectBayPrompt}>
                  <Ionicons name="hand-left-outline" size={24} color="#000000" />
                  <Text style={styles.selectBayPromptText}>
                    Select a bay to view packages and continue.
                  </Text>
                </View>
              )}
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
              <Text style={styles.selectButtonText}>Continue</Text>
            </TouchableOpacity>
              </>
            )}
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 24,
  },
  backButton: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginBottom: 28,
  },
  headerTitle: {
    fontSize: 36,
    lineHeight: 42,
    fontWeight: "800",
    color: "#000000",
    marginBottom: 18,
  },
  headerSubtitle: {
    fontSize: 19,
    lineHeight: 28,
    color: "#4B5563",
    marginBottom: 22,
  },
  distancePill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  distancePillText: {
    fontSize: 17,
    color: "#4B5563",
  },
  searchingPill: {
    alignSelf: "flex-start",
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  searchingPillText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#000000",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 10,
  },
  changeAreaButton: {
    flex: 1,
    minHeight: 58,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 9,
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  changeAreaLabel: {
    color: "#6B7280",
    fontSize: 11,
    fontWeight: "700",
  },
  changeAreaText: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "800",
    marginTop: 2,
  },
  changeAreaAction: {
    color: "#4B5563",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
  },
  pickHint: {
    marginTop: 10,
    alignSelf: "flex-start",
    color: "#000000",
    fontSize: 13,
    fontWeight: "800",
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  map: {
    flex: 1,
  },
  mapSearchOverlay: {
    position: "absolute",
    left: 24,
    right: 24,
    top: height * 0.39,
    alignItems: "center",
    zIndex: 12,
  },
  searchRadar: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 6,
    marginBottom: 18,
  },
  searchOverlayTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: "#000000",
    textAlign: "center",
  },
  searchOverlaySubtitle: {
    marginTop: 7,
    fontSize: 14,
    lineHeight: 20,
    color: "#4B5563",
    textAlign: "center",
  },
  markerContainer: {
    alignItems: "center",
    justifyContent: "center",
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#000000",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 8,
  },
  markerContainerSelected: {
    backgroundColor: "#000000",
  },
  markerContainerRecommended: {
    backgroundColor: "#000000",
    borderColor: "#FFFFFF",
  },
  markerDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: "#000000",
    alignSelf: "center",
    marginTop: 8,
  },
  myLocationButton: {
    position: "absolute",
    bottom: height * 0.42,
    right: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
    zIndex: 10,
  },
  showSheetButton: {
    position: "absolute",
    left: 24,
    bottom: 24,
    minHeight: 52,
    borderRadius: 26,
    backgroundColor: "#000000",
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    zIndex: 28,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 7,
  },
  showSheetText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  bottomSheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 30,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
    maxHeight: height * 0.86,
  },
  bottomSheetCollapsed: {
    maxHeight: 218,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  sheetContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 24,
    maxHeight: height * 0.86,
  },
  sheetContentCollapsed: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 18,
    maxHeight: 218,
  },
  handleButton: {
    alignItems: "center",
    justifyContent: "center",
  },
  dragHandle: {
    width: 58,
    height: 5,
    backgroundColor: "#D1D5DB",
    borderRadius: 3,
    alignSelf: "center",
    marginBottom: 16,
  },
  collapsedPreview: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  expandButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F4F6",
  },
  collapsedIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  collapsedCopy: {
    flex: 1,
    minWidth: 0,
  },
  collapsedTitle: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "800",
  },
  collapsedSubtitle: {
    color: "#6B7280",
    fontSize: 13,
    marginTop: 4,
  },
  collapsedBayList: {
    gap: 8,
  },
  collapsedBayRow: {
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  collapsedBayName: {
    flex: 1,
    color: "#000000",
    fontSize: 13,
    fontWeight: "800",
  },
  collapsedBayMeta: {
    color: "#4B5563",
    fontSize: 12,
    fontWeight: "700",
  },
  closeButton: {
    position: "absolute",
    top: 28,
    right: 24,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  expandedSheetScroll: {
    flexGrow: 0,
    maxHeight: height * 0.68,
    marginBottom: 14,
  },
  expandedSheetContent: {
    paddingBottom: 6,
  },
  bayList: {
    gap: 10,
    marginBottom: 18,
  },
  bayListRow: {
    minHeight: 68,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    backgroundColor: "#FFFFFF",
  },
  bayListRowSelected: {
    borderColor: "#000000",
    borderWidth: 2,
    backgroundColor: "#F9FAFB",
  },
  bayListIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  bayListCopy: {
    flex: 1,
    minWidth: 0,
  },
  bayListName: {
    color: "#000000",
    fontSize: 15,
    fontWeight: "800",
  },
  bayListMeta: {
    marginTop: 4,
    color: "#4B5563",
    fontSize: 12,
    lineHeight: 16,
  },
  selectBayPrompt: {
    minHeight: 70,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#F9FAFB",
  },
  selectBayPromptText: {
    flex: 1,
    color: "#111827",
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
  },
  bayHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    marginBottom: 16,
  },
  bayIcon: {
    width: 86,
    height: 86,
    borderRadius: 15,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  bayHeaderCopy: {
    flex: 1,
    minWidth: 0,
  },
  bayName: {
    color: "#000000",
    fontSize: 25,
    lineHeight: 31,
    fontWeight: "800",
    marginBottom: 10,
    paddingRight: 40,
  },
  bayMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    marginBottom: 20,
  },
  ratingSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  ratingText: {
    color: "#000000",
    fontWeight: "500",
    fontSize: 17,
  },
  reviewsText: {
    color: "#6B7280",
    fontSize: 17,
  },
  distanceSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  distanceText: {
    color: "#4B5563",
    fontSize: 17,
    flex: 1,
  },
  awayText: {
    color: "#4B5563",
    fontSize: 17,
  },
  sheetDivider: {
    height: 1,
    backgroundColor: "#E5E7EB",
    marginBottom: 16,
  },
  packagesTitle: {
    color: "#000000",
    fontWeight: "800",
    fontSize: 18,
    marginBottom: 5,
  },
  packagesSubtitle: {
    color: "#4B5563",
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 12,
  },
  packagesScroll: {
    flexGrow: 0,
    maxHeight: height * 0.3,
    marginBottom: 14,
  },
  packagesScrollContent: {
    paddingBottom: 4,
  },
  packageCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 9,
    minHeight: 64,
  },
  packageCardSelected: {
    borderColor: "#000000",
    borderWidth: 2,
    backgroundColor: "#FFFFFF",
  },
  packageHeader: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  packageCopy: {
    flex: 1,
    minWidth: 0,
  },
  packageName: {
    color: "#000000",
    fontWeight: "800",
    fontSize: 15,
    lineHeight: 20,
    marginBottom: 2,
  },
  packagePrice: {
    color: "#000000",
    fontWeight: "800",
    fontSize: 14,
    minWidth: 76,
    textAlign: "right",
  },
  packageDescription: {
    color: "#4B5563",
    fontSize: 12,
    lineHeight: 16,
  },
  packageRadio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: "#D1D5DB",
    alignItems: "center",
    justifyContent: "center",
  },
  packageRadioSelected: {
    borderColor: "#000000",
  },
  packageRadioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#000000",
  },
  selectButton: {
    backgroundColor: "#000000",
    minHeight: 58,
    borderRadius: 12,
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
  selectButtonDisabled: {
    backgroundColor: "#E5E7EB",
    shadowOpacity: 0,
  },
  selectButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
  },
});
