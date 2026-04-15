import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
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

Mapbox.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_API_KEY || "");

const { height } = Dimensions.get("window");
const STORAGE_KEY = "@washnow_recent_locations";
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";

interface LocationData {
  name: string;
  address: string;
  lat: number;
  lng: number;
  timestamp?: number;
}

const POPULAR_AREAS = [
  "Accra Mall, Spintex Road",
  "Osu Oxford Street",
  "Airport Residential Area",
  "East Legon",
  "Cantonments",
  "Labone",
  "Adabraka",
  "Tema",
];

export default function LocationScreen() {
  const { vehicleType, vehicleName, packageId, price } = useLocalSearchParams<{
    vehicleType: string;
    vehicleName?: string;
    packageId: string;
    price: string;
  }>();

  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(
    null,
  );
  const [pinCoords, setPinCoords] = useState<[number, number]>([
    -0.187, 5.6037,
  ]); // [lng, lat]
  const [recentLocations, setRecentLocations] = useState<LocationData[]>([]);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const cameraRef = useRef<Camera>(null);

  useEffect(() => {
    loadRecentLocations();
    requestLocationPermission();
  }, []);

  const requestLocationPermission = async () => {
    const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
    if (status === "granted") {
      handleUseCurrentLocation();
    }
    setIsLoading(false);
  };

  const loadRecentLocations = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const locations = JSON.parse(stored);
        locations.sort(
          (a: LocationData, b: LocationData) =>
            (b.timestamp || 0) - (a.timestamp || 0),
        );
        setRecentLocations(locations.slice(0, 5));
      }
    } catch (error) {
      console.error("Failed to load recent locations:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveToRecentLocations = async (location: LocationData) => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      let locations: LocationData[] = stored ? JSON.parse(stored) : [];
      locations = locations.filter(
        (loc) =>
          !(
            Math.abs(loc.lat - location.lat) < 0.0001 &&
            Math.abs(loc.lng - location.lng) < 0.0001
          ),
      );
      const newLocation = { ...location, timestamp: Date.now() };
      locations.unshift(newLocation);
      if (locations.length > 20) locations = locations.slice(0, 20);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(locations));
      setRecentLocations(locations.slice(0, 5));
    } catch (error) {
      console.error("Failed to save location:", error);
    }
  };

  const reverseGeocode = async (lat: number, lng: number) => {
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`;
      const response = await fetch(url);
      const data = await response.json();
      return {
        name: data.address?.road || data.address?.suburb || "Selected Location",
        address: data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      };
    } catch {
      return {
        name: "Selected Location",
        address: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      };
    }
  };

  const handleMapPress = async (event: any) => {
    const coords = event.geometry.coordinates;
    const lng = coords[0];
    const lat = coords[1];
    setPinCoords([lng, lat]);

    const geocoded = await reverseGeocode(lat, lng);
    const location: LocationData = {
      name: geocoded.name,
      address: geocoded.address,
      lat,
      lng,
    };
    setSelectedLocation(location);
    saveToRecentLocations(location);
  };

  const handleUseCurrentLocation = async () => {
    setIsDetecting(true);
    try {
      const location = await ExpoLocation.getCurrentPositionAsync({
        accuracy: ExpoLocation.Accuracy.Balanced,
      });
      const { latitude, longitude } = location.coords;
      setPinCoords([longitude, latitude]);

      cameraRef.current?.setCamera({
        centerCoordinate: [longitude, latitude],
        zoomLevel: 15,
        animationDuration: 1000,
      });

      const geocoded = await reverseGeocode(latitude, longitude);
      const newLocation: LocationData = {
        name: geocoded.name,
        address: geocoded.address,
        lat: latitude,
        lng: longitude,
      };
      setSelectedLocation(newLocation);
      saveToRecentLocations(newLocation);
      setShowMap(true);
    } catch (error) {
      Alert.alert(
        "Location Error",
        "Could not get your current location. Please search manually.",
      );
    } finally {
      setIsDetecting(false);
    }
  };

  const searchPlaces = async (text: string) => {
    if (!text.trim() || text.length < 3) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const url = `${NOMINATIM_URL}?q=${encodeURIComponent(
        text + ", Ghana",
      )}&format=json&addressdetails=1&limit=8&countrycodes=gh`;
      const response = await fetch(url);
      const data = await response.json();
      setSearchResults(data || []);
    } catch {
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchTextChange = (text: string) => {
    setSearchText(text);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (text.length >= 3) {
      searchTimeoutRef.current = setTimeout(() => searchPlaces(text), 500);
    } else {
      setSearchResults([]);
    }
  };

  const handleSelectSearchResult = async (result: any) => {
    const lat = parseFloat(result.lat);
    const lng = parseFloat(result.lon);
    setPinCoords([lng, lat]);

    cameraRef.current?.setCamera({
      centerCoordinate: [lng, lat],
      zoomLevel: 15,
      animationDuration: 1000,
    });

    const location: LocationData = {
      name: result.display_name.split(",")[0],
      address: result.display_name,
      lat,
      lng,
    };
    setSelectedLocation(location);
    saveToRecentLocations(location);
    setSearchText("");
    setSearchResults([]);
    setShowMap(true);
  };

  const handleConfirm = () => {
    if (!selectedLocation) return;
    router.push({
      pathname: "/mobilebookings/dateandtimeselection",
      params: {
        vehicleType,
        vehicleName: vehicleName || "",
        packageId,
        price,
        location: `${selectedLocation.name}, ${selectedLocation.address}`,
        lat: selectedLocation.lat.toString(),
        lng: selectedLocation.lng.toString(),
      },
    });
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Where are you?</Text>
      </View>

      {/* Search */}
      <View style={styles.searchWrapper}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search" size={20} color="#9ca3af" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search for your location..."
            placeholderTextColor="#6b7280"
            value={searchText}
            onChangeText={handleSearchTextChange}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {isSearching && <ActivityIndicator size="small" color="#FFD700" />}
          {searchText.length > 0 && !isSearching && (
            <TouchableOpacity
              onPress={() => {
                setSearchText("");
                setSearchResults([]);
              }}
            >
              <Ionicons name="close-circle" size={20} color="#6b7280" />
            </TouchableOpacity>
          )}
        </View>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <View style={styles.searchResultsContainer}>
            <ScrollView
              style={styles.searchResultsScroll}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
            >
              {searchResults.map((item, index) => (
                <TouchableOpacity
                  key={item.place_id || index}
                  style={styles.searchResultItem}
                  onPress={() => handleSelectSearchResult(item)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="location-outline" size={18} color="#FFD700" />
                  <View style={styles.searchResultTextContainer}>
                    <Text style={styles.searchResultMainText}>
                      {item.display_name.split(",")[0]}
                    </Text>
                    <Text
                      style={styles.searchResultSecondaryText}
                      numberOfLines={1}
                    >
                      {item.display_name.split(",").slice(1, 3).join(",")}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </View>

      {/* Map with draggable pin */}
      {showMap ? (
        <View style={styles.mapContainer}>
          <MapView
            style={styles.map}
            onPress={handleMapPress}
            styleURL="mapbox://styles/mapbox/streets-v12"
          >
            <Camera
              ref={cameraRef}
              centerCoordinate={pinCoords}
              zoomLevel={15}
            />
            <LocationPuck puckBearingEnabled puckBearing="heading" />
            {selectedLocation && (
              <MarkerView coordinate={pinCoords}>
                <View style={styles.pinContainer}>
                  <Ionicons name="location" size={40} color="#ef4444" />
                </View>
              </MarkerView>
            )}
          </MapView>
          <Text style={styles.mapHint}>Tap anywhere on map to adjust pin</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Use Current Location */}
          <TouchableOpacity
            style={styles.currentLocationButton}
            onPress={handleUseCurrentLocation}
            activeOpacity={0.85}
            disabled={isDetecting}
          >
            {isDetecting ? (
              <ActivityIndicator size="small" color="#FFD700" />
            ) : (
              <Ionicons name="navigate" size={20} color="#FFD700" />
            )}
            <Text style={styles.currentLocationText}>
              {isDetecting ? "Detecting location..." : "Use Current Location"}
            </Text>
          </TouchableOpacity>

          {/* Popular Areas */}
          <View style={styles.popularSection}>
            <Text style={styles.popularTitle}>Popular Areas</Text>
            <View style={styles.popularChips}>
              {POPULAR_AREAS.map((area) => (
                <TouchableOpacity
                  key={area}
                  style={styles.popularChip}
                  onPress={() => handleSearchTextChange(area)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.popularChipText}>{area}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Recent Locations */}
          {recentLocations.length > 0 && (
            <View style={styles.recentSection}>
              <Text style={styles.recentTitle}>Recent Locations</Text>
              {recentLocations.map((location, index) => (
                <TouchableOpacity
                  key={`${location.lat}-${index}`}
                  style={styles.recentItem}
                  onPress={() => {
                    setSelectedLocation(location);
                    setPinCoords([location.lng, location.lat]);
                    setShowMap(true);
                  }}
                  activeOpacity={0.7}
                >
                  <Ionicons name="time" size={16} color="#FFD700" />
                  <View style={styles.recentItemContent}>
                    <Text style={styles.recentItemName}>{location.name}</Text>
                    <Text style={styles.recentItemAddress} numberOfLines={1}>
                      {location.address}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>
      )}

      {/* Selected Location Card */}
      {selectedLocation && (
        <View style={styles.selectedCard}>
          <View style={styles.selectedIconWrapper}>
            <Ionicons name="location" size={20} color="#FFD700" />
          </View>
          <View style={styles.selectedTextWrapper}>
            <Text style={styles.selectedName}>{selectedLocation.name}</Text>
            <Text style={styles.selectedAddress} numberOfLines={1}>
              {selectedLocation.address}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              setSelectedLocation(null);
              setShowMap(false);
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="close-circle" size={22} color="#6b7280" />
          </TouchableOpacity>
        </View>
      )}

      {/* Confirm Button */}
      {selectedLocation && (
        <View style={styles.confirmWrapper}>
          <TouchableOpacity
            style={styles.confirmButton}
            onPress={handleConfirm}
            activeOpacity={0.85}
          >
            <Text style={styles.confirmButtonText}>Confirm Location ✓</Text>
          </TouchableOpacity>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 16,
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
  searchWrapper: {
    paddingHorizontal: 24,
    marginBottom: 16,
    zIndex: 1000,
  },
  searchInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1f2937",
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#374151",
    paddingHorizontal: 16,
    height: 52,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    color: "#ffffff",
    fontSize: 15,
  },
  searchResultsContainer: {
    position: "absolute",
    top: 60,
    left: 0,
    right: 0,
    backgroundColor: "#1f2937",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#374151",
    maxHeight: 280,
    zIndex: 1001,
    elevation: 10,
  },
  searchResultsScroll: {
    maxHeight: 280,
  },
  searchResultItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#374151",
  },
  searchResultTextContainer: {
    flex: 1,
  },
  searchResultMainText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "500",
  },
  searchResultSecondaryText: {
    color: "#9ca3af",
    fontSize: 12,
    marginTop: 2,
  },
  mapContainer: {
    flex: 1,
    position: "relative",
  },
  map: {
    flex: 1,
  },
  mapHint: {
    position: "absolute",
    bottom: 16,
    alignSelf: "center",
    backgroundColor: "rgba(0,0,0,0.7)",
    color: "#ffffff",
    fontSize: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  pinContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 200,
  },
  currentLocationButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#FFD700",
    backgroundColor: "rgba(255,215,0,0.1)",
    marginBottom: 24,
  },
  currentLocationText: {
    color: "#FFD700",
    fontWeight: "700",
    fontSize: 16,
  },
  popularSection: {
    marginBottom: 24,
  },
  popularTitle: {
    color: "#6b7280",
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 12,
  },
  popularChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  popularChip: {
    backgroundColor: "#1f2937",
    borderWidth: 1,
    borderColor: "#374151",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  popularChipText: {
    color: "#ffffff",
    fontSize: 13,
  },
  recentSection: {
    marginBottom: 24,
  },
  recentTitle: {
    color: "#6b7280",
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 12,
  },
  recentItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#1f2937",
  },
  recentItemContent: {
    flex: 1,
  },
  recentItemName: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "500",
  },
  recentItemAddress: {
    color: "#6b7280",
    fontSize: 12,
    marginTop: 2,
  },
  selectedCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#1f2937",
    borderWidth: 2,
    borderColor: "#FFD700",
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 24,
    marginBottom: 8,
  },
  selectedIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255,215,0,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  selectedTextWrapper: {
    flex: 1,
  },
  selectedName: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 14,
    marginBottom: 2,
  },
  selectedAddress: {
    color: "#9ca3af",
    fontSize: 12,
  },
  confirmWrapper: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    paddingTop: 8,
    backgroundColor: "#000000",
  },
  confirmButton: {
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
  confirmButtonText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 16,
  },
});
