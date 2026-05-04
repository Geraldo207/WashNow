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
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { AppTheme } from "../../constants/theme";

const { colors, radii, shadows } = AppTheme;

Mapbox.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_API_KEY || "");

const STORAGE_KEY = "@washnow_recent_locations";
const GEOAPIFY_BASE_URL = "https://api.geoapify.com";
const GEOAPIFY_API_KEY =
  process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY ||
  "ee52a018d9444790972e0c7544c5e8a4";
const NEARBY_LANDMARK_CATEGORIES =
  "commercial.shopping_mall,commercial.supermarket,catering,accommodation.hotel";

interface LocationData {
  name: string;
  address: string;
  lat: number;
  lng: number;
  timestamp?: number;
}

interface SearchResultItem {
  id: string | number;
  title: string;
  subtitle: string;
  lat: number;
  lng: number;
  fullAddress: string;
  placeId?: string;
}

interface NearbyPlace {
  id: string;
  name: string;
  address: string;
  distance?: number;
  lat: number;
  lng: number;
}

export default function LocationScreen() {
  const params = useLocalSearchParams<{
    vehicleType: string;
    vehicleName?: string;
    vehicleId?: string;
    vehicleColor?: string;
    licensePlate?: string;
    promoCode?: string;
    serviceType?: string;
    packageId: string;
    packageName?: string;
    price: string;
    editFrom?: string;
    dateTime?: string;
    formattedDate?: string;
    formattedTime?: string;
  }>();
  const { vehicleType, vehicleName, packageId, packageName, price } = params;

  const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(
    null,
  );
  const [pinCoords, setPinCoords] = useState<[number, number]>([
    -0.187, 5.6037,
  ]); // [lng, lat]
  const [recentLocations, setRecentLocations] = useState<LocationData[]>([]);
  const [isDetecting, setIsDetecting] = useState(false);
  const [, setIsLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [isEditingLocation, setIsEditingLocation] = useState(false);
  const [nearbyPlaces, setNearbyPlaces] = useState<NearbyPlace[]>([]);
  const [isLoadingNearby, setIsLoadingNearby] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cameraRef = useRef<Camera>(null);
  const searchInputRef = useRef<TextInput>(null);

  useEffect(() => {
    loadRecentLocations();
    requestLocationPermission();
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  const getSearchVariants = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return [];

    const variants = [trimmed];
    if (/^lapaz$/i.test(trimmed)) {
      variants.unshift("La Paz");
    }
    if (!/ghana$/i.test(trimmed)) {
      variants.push(`${trimmed}, Ghana`);
    }

    return [...new Set(variants)];
  };

  const createGeoapifyUrl = (
    path: string,
    params: Record<string, string>,
  ) => {
    const searchParams = new URLSearchParams({
      ...params,
      apiKey: GEOAPIFY_API_KEY,
    });
    return `${GEOAPIFY_BASE_URL}${path}?${searchParams}`;
  };

  const getCurrentProximityBias = () =>
    `proximity:${pinCoords[0]},${pinCoords[1]}`;

  const mapGeoapifyFeatureToSearchResult = (
    feature: any,
    fallbackTitle: string,
  ): SearchResultItem => {
    const properties = feature?.properties || {};
    const coords = feature?.geometry?.coordinates || [];

    return {
      id:
        properties.place_id ||
        properties.datasource?.raw?.osm_id ||
        properties.formatted ||
        properties.address_line1 ||
        fallbackTitle,
      title:
        properties.name ||
        properties.address_line1 ||
        properties.street ||
        properties.suburb ||
        properties.district ||
        properties.city ||
        fallbackTitle,
      subtitle: properties.address_line2 || properties.formatted || "",
      lat: coords[1],
      lng: coords[0],
      fullAddress:
        properties.formatted ||
        [properties.address_line1, properties.address_line2]
          .filter(Boolean)
          .join(", ") ||
        fallbackTitle,
      placeId: properties.place_id,
    };
  };

  const loadNearbyPlaces = async (lat: number, lng: number) => {
    if (!GEOAPIFY_API_KEY) return;

    setIsLoadingNearby(true);
    try {
      const response = await fetch(
        createGeoapifyUrl("/v2/places", {
          categories: NEARBY_LANDMARK_CATEGORIES,
          filter: `circle:${lng},${lat},1200`,
          bias: `proximity:${lng},${lat}`,
          limit: "6",
          lang: "en",
        }),
      );

      if (!response.ok) {
        throw new Error(`Geoapify places failed with ${response.status}`);
      }

      const data = await response.json();
      const features = Array.isArray(data?.features) ? data.features : [];
      const places = features
        .filter((feature: any) => {
          const coords = feature?.geometry?.coordinates;
          return Array.isArray(coords) && coords.length >= 2;
        })
        .map((feature: any): NearbyPlace => {
          const properties = feature.properties || {};
          const coords = feature.geometry.coordinates;
          return {
            id:
              properties.place_id ||
              properties.formatted ||
              `${coords[0]}-${coords[1]}`,
            name:
              properties.name ||
              properties.address_line1 ||
              properties.categories?.[0]?.replace(/\./g, " ") ||
              "Nearby place",
            address:
              properties.address_line2 ||
              properties.formatted ||
              `${coords[1].toFixed(5)}, ${coords[0].toFixed(5)}`,
            distance: properties.distance,
            lat: coords[1],
            lng: coords[0],
          };
        });

      setNearbyPlaces(places);
    } catch (error) {
      console.error("Failed to load nearby landmarks:", error);
      setNearbyPlaces([]);
    } finally {
      setIsLoadingNearby(false);
    }
  };

  const getPlaceDetails = async (placeId: string) => {
    if (!placeId) return null;

    const response = await fetch(
      createGeoapifyUrl("/v2/place-details", {
        id: placeId,
        features: "details",
        lang: "en",
      }),
    );

    if (!response.ok) {
      throw new Error(`Geoapify place details failed with ${response.status}`);
    }

    const data = await response.json();
    const feature = Array.isArray(data?.features) ? data.features[0] : null;
    const properties = feature?.properties || {};

    return {
      name: properties.name || properties.address_line1,
      address: properties.formatted,
    };
  };

  const searchWithGeoapify = async (
    query: string,
  ): Promise<SearchResultItem[]> => {
    if (!GEOAPIFY_API_KEY) {
      return [];
    }

    const response = await fetch(
      createGeoapifyUrl("/v1/geocode/autocomplete", {
        text: query,
        filter: "countrycode:gh",
        bias: getCurrentProximityBias(),
        limit: "10",
        lang: "en",
      }),
    );
    if (!response.ok) {
      throw new Error(`Geoapify search failed with ${response.status}`);
    }

    const data = await response.json();
    const features = Array.isArray(data?.features) ? data.features : [];

    return features
      .filter((feature: any) => {
        const coords = feature?.geometry?.coordinates;
        return Array.isArray(coords) && coords.length >= 2;
      })
      .map((feature: any) => mapGeoapifyFeatureToSearchResult(feature, query));
  };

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
      const response = await fetch(
        createGeoapifyUrl("/v1/geocode/reverse", {
          lat: lat.toString(),
          lon: lng.toString(),
          lang: "en",
        }),
      );
      if (!response.ok) {
        throw new Error(
          `Geoapify reverse geocode failed with ${response.status}`,
        );
      }
      const data = await response.json();
      const feature = Array.isArray(data?.features) ? data.features[0] : null;
      const properties = feature?.properties || {};

      return {
        name:
          properties.name ||
          properties.address_line1 ||
          properties.street ||
          properties.suburb ||
          "Selected Location",
        address:
          properties.formatted ||
          [properties.address_line1, properties.address_line2]
            .filter(Boolean)
            .join(", ") ||
          `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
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
    loadNearbyPlaces(lat, lng);
    setIsEditingLocation(false);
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
      loadNearbyPlaces(latitude, longitude);
      setIsEditingLocation(false);
      setShowMap(false);
    } catch {
      Alert.alert(
        "Location Error",
        "Could not get your current location. Please search manually.",
      );
    } finally {
      setIsDetecting(false);
    }
  };

  const searchPlaces = async (text: string) => {
    if (!text.trim()) {
      setSearchResults([]);
      setHasSearched(false);
      return;
    }

    setIsSearching(true);
    setHasSearched(true);
    try {
      const variants = getSearchVariants(text);
      let results: SearchResultItem[] = [];

      for (const variant of variants) {
        results = await searchWithGeoapify(variant);
        if (results.length > 0) break;
      }

      setSearchResults(results);
    } catch (error) {
      console.error("Location search failed:", error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchTextChange = (text: string) => {
    setSearchText(text);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    setIsEditingLocation(true);
    if (text.trim().length >= 1) {
      searchTimeoutRef.current = setTimeout(() => searchPlaces(text), 250);
    } else {
      setSearchResults([]);
      setHasSearched(false);
    }
  };

  const handleSelectSearchResult = async (result: SearchResultItem) => {
    setPinCoords([result.lng, result.lat]);

    cameraRef.current?.setCamera({
      centerCoordinate: [result.lng, result.lat],
      zoomLevel: 15,
      animationDuration: 1000,
    });

    let location: LocationData = {
      name: result.title,
      address: result.fullAddress,
      lat: result.lat,
      lng: result.lng,
    };

    if (result.placeId) {
      try {
        const details = await getPlaceDetails(result.placeId);
        location = {
          ...location,
          name: details?.name || location.name,
          address: details?.address || location.address,
        };
      } catch (error) {
        console.error("Place details lookup failed:", error);
      }
    }

    setSelectedLocation(location);
    saveToRecentLocations(location);
    loadNearbyPlaces(result.lat, result.lng);
    setSearchText("");
    setSearchResults([]);
    setHasSearched(false);
    setIsEditingLocation(false);
    setShowMap(false);
  };

  const handleSelectNearbyPlace = (place: NearbyPlace) => {
    const location: LocationData = {
      name: place.name,
      address: place.address,
      lat: place.lat,
      lng: place.lng,
    };

    setPinCoords([place.lng, place.lat]);
    setSelectedLocation(location);
    saveToRecentLocations(location);
    loadNearbyPlaces(place.lat, place.lng);
    setSearchText("");
    setSearchResults([]);
    setHasSearched(false);
    setIsEditingLocation(false);
    setShowMap(false);

    cameraRef.current?.setCamera({
      centerCoordinate: [place.lng, place.lat],
      zoomLevel: 16,
      animationDuration: 800,
    });
  };

  const handleClearLocation = () => {
    setSelectedLocation(null);
    setNearbyPlaces([]);
    setSearchResults([]);
    setSearchText("");
    setHasSearched(false);
    setIsEditingLocation(true);
    setShowMap(false);
    setTimeout(() => searchInputRef.current?.focus(), 50);
  };

  const handleOpenMap = () => {
    setShowMap(true);
    const [lng, lat] = pinCoords;
    cameraRef.current?.setCamera({
      centerCoordinate: [lng, lat],
      zoomLevel: 15,
      animationDuration: 500,
    });
  };

  const handleConfirm = () => {
    if (!selectedLocation) return;

    const nextParams = {
      ...params,
      vehicleType,
      vehicleName: vehicleName || "",
      packageId,
      packageName: packageName || "",
      price,
      location: `${selectedLocation.name}, ${selectedLocation.address}`,
      lat: selectedLocation.lat.toString(),
      lng: selectedLocation.lng.toString(),
    };

    if (params.editFrom === "review") {
      router.push({
        pathname: "/mobilebookings/review",
        params: nextParams,
      });
      return;
    }

    router.push({
      pathname: "/mobilebookings/dateandtimeselection",
      params: nextParams,
    });
  };

  const locationInputValue = isEditingLocation
    ? searchText
    : selectedLocation?.address || searchText;
  const showSearchSuggestions =
    isEditingLocation &&
    searchResults.length > 0 &&
    searchText.trim().length > 0;
  const showNearbySuggestions =
    !isEditingLocation && nearbyPlaces.length > 0 && !showMap;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Wash location</Text>
      </View>

      {showMap ? (
        <View style={styles.mapMode}>
          <View style={styles.mapContainer}>
            <MapView
              style={styles.map}
              onPress={handleMapPress}
              styleURL="mapbox://styles/mapbox/light-v11"
            >
              <Camera
                ref={cameraRef}
                centerCoordinate={pinCoords}
                zoomLevel={15}
              />
              <LocationPuck puckBearingEnabled puckBearing="heading" />
              <MarkerView coordinate={pinCoords}>
                <View style={styles.pinContainer}>
                  <Ionicons name="location" size={42} color={colors.danger} />
                </View>
              </MarkerView>
            </MapView>
            <Text style={styles.mapHint}>Tap the map to place the wash pin</Text>
          </View>

          {selectedLocation && (
            <View style={styles.mapSelectionBar}>
              <View style={styles.selectedTextWrapper}>
                <Text style={styles.selectedName}>{selectedLocation.name}</Text>
                <Text style={styles.selectedAddress} numberOfLines={1}>
                  {selectedLocation.address}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.mapDoneButton}
                onPress={() => setShowMap(false)}
                activeOpacity={0.85}
              >
                <Text style={styles.mapDoneText}>Done</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.plannerContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.locationPlanner}>
            <View style={styles.routeRail}>
              <View style={styles.originDot} />
              <View style={styles.routeLine} />
              <View style={styles.destinationSquare} />
            </View>

            <View style={styles.locationInputWrap}>
              <TextInput
                ref={searchInputRef}
                style={styles.locationInput}
                placeholder={
                  isDetecting ? "Detecting your location..." : "Enter wash location"
                }
                placeholderTextColor={colors.input.placeholder}
                value={locationInputValue}
                onChangeText={handleSearchTextChange}
                onFocus={() => {
                  if (selectedLocation && !isEditingLocation) {
                    setSearchText("");
                  }
                  setIsEditingLocation(true);
                }}
                returnKeyType="search"
                autoCapitalize="words"
                autoCorrect={false}
              />
              {isSearching || isDetecting ? (
                <ActivityIndicator size="small" color={colors.text} />
              ) : (
                (selectedLocation || searchText.length > 0) && (
                  <TouchableOpacity
                    style={styles.clearLocationButton}
                    onPress={handleClearLocation}
                    activeOpacity={0.75}
                  >
                    <Ionicons name="close" size={18} color={colors.text} />
                  </TouchableOpacity>
                )
              )}
            </View>
          </View>

          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.actionRow}
              onPress={handleOpenMap}
              activeOpacity={0.75}
            >
              <View style={styles.actionIcon}>
                <Ionicons name="map-outline" size={20} color={colors.text} />
              </View>
              <View style={styles.actionText}>
                <Text style={styles.actionTitle}>Set location on map</Text>
                <Text style={styles.actionSubtitle}>
                  Move the pin if the address is not exact
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionRow}
              onPress={() => {
                setIsEditingLocation(true);
                setSearchText("");
                setSearchResults([]);
                setTimeout(() => searchInputRef.current?.focus(), 50);
              }}
              activeOpacity={0.75}
            >
              <View style={styles.actionIcon}>
                <Ionicons name="business-outline" size={20} color={colors.text} />
              </View>
              <View style={styles.actionText}>
                <Text style={styles.actionTitle}>Search in a different city</Text>
                <Text style={styles.actionSubtitle}>
                  Type any suburb, landmark, or area in Ghana
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {showSearchSuggestions && (
            <View style={styles.suggestionSection}>
              {searchResults.map((item, index) => (
                <TouchableOpacity
                  key={item.id || index}
                  style={styles.suggestionItem}
                  onPress={() => handleSelectSearchResult(item)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="location" size={22} color={colors.text} />
                  <View style={styles.suggestionText}>
                    <Text style={styles.suggestionTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.suggestionSubtitle} numberOfLines={1}>
                      {item.subtitle}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {hasSearched &&
            !isSearching &&
            isEditingLocation &&
            searchText.trim().length >= 1 &&
            searchResults.length === 0 && (
              <View style={styles.noResultsCard}>
                <Ionicons name="search-outline" size={18} color={colors.textMuted} />
                <Text style={styles.noResultsText}>
                  No matches found yet. Try a nearby landmark, suburb, or area.
                </Text>
              </View>
            )}

          {showNearbySuggestions && (
            <View style={styles.suggestionSection}>
              <Text style={styles.sectionTitle}>Places near you</Text>
              {nearbyPlaces.map((place) => (
                <TouchableOpacity
                  key={place.id}
                  style={styles.suggestionItem}
                  onPress={() => handleSelectNearbyPlace(place)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="location" size={22} color={colors.text} />
                  <View style={styles.suggestionText}>
                    <Text style={styles.suggestionTitle} numberOfLines={1}>
                      {place.name}
                    </Text>
                    <Text style={styles.suggestionSubtitle} numberOfLines={1}>
                      {typeof place.distance === "number"
                        ? `${Math.round(place.distance)}m away • ${place.address}`
                        : place.address}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {recentLocations.length > 0 && (
            <View style={styles.suggestionSection}>
              <Text style={styles.sectionTitle}>Recent locations</Text>
              {recentLocations.map((location, index) => (
                <TouchableOpacity
                  key={`${location.lat}-${index}`}
                  style={styles.suggestionItem}
                  onPress={() => {
                    setSelectedLocation(location);
                    setPinCoords([location.lng, location.lat]);
                    loadNearbyPlaces(location.lat, location.lng);
                    setIsEditingLocation(false);
                    setShowMap(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Ionicons name="time-outline" size={22} color={colors.text} />
                  <View style={styles.suggestionText}>
                    <Text style={styles.suggestionTitle} numberOfLines={1}>
                      {location.name}
                    </Text>
                    <Text style={styles.suggestionSubtitle} numberOfLines={1}>
                      {location.address}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>
      )}

      {selectedLocation && !isEditingLocation && (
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
    backgroundColor: colors.canvas,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 22,
    backgroundColor: colors.canvas,
  },
  backButton: {
    position: "absolute",
    left: 24,
    bottom: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "700",
  },
  plannerContent: {
    paddingBottom: 180,
    backgroundColor: colors.canvas,
  },
  locationPlanner: {
    flexDirection: "row",
    gap: 16,
    backgroundColor: colors.surface,
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  routeRail: {
    width: 22,
    alignItems: "center",
    paddingTop: 17,
  },
  originDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  routeLine: {
    width: 2,
    height: 42,
    marginVertical: 5,
    backgroundColor: colors.primary,
  },
  destinationSquare: {
    width: 10,
    height: 10,
    backgroundColor: colors.primary,
  },
  locationInputWrap: {
    minHeight: 58,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.input.background,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  locationInput: {
    flex: 1,
    color: colors.input.text,
    fontSize: 18,
    fontWeight: "500",
  },
  clearLocationButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.overlay.light,
    alignItems: "center",
    justifyContent: "center",
  },
  quickActions: {
    borderTopWidth: 8,
    borderBottomWidth: 8,
    borderColor: colors.surface,
    backgroundColor: colors.surface,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 24,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.surface,
  },
  actionIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  actionText: {
    flex: 1,
  },
  actionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  actionSubtitle: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  suggestionSection: {
    backgroundColor: colors.surface,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "800",
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 6,
  },
  suggestionItem: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.surface,
  },
  suggestionText: {
    flex: 1,
  },
  suggestionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "700",
  },
  suggestionSubtitle: {
    color: colors.textMuted,
    fontSize: 14,
    marginTop: 3,
  },
  mapMode: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  searchWrapper: {
    paddingHorizontal: 24,
    marginBottom: 16,
    zIndex: 1000,
  },
  searchInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.input.background,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.input.border,
    paddingHorizontal: 16,
    height: 52,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    color: colors.input.text,
    fontSize: 15,
  },
  searchResultsContainer: {
    position: "absolute",
    top: 60,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    maxHeight: 280,
    zIndex: 1001,
    elevation: 10,
  },
  searchResultsScroll: {
    maxHeight: 280,
  },
  noResultsCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginHorizontal: 24,
    marginTop: 16,
    padding: 14,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  noResultsText: {
    flex: 1,
    color: colors.textSubtle,
    fontSize: 13,
    lineHeight: 18,
  },
  searchResultItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchResultTextContainer: {
    flex: 1,
  },
  searchResultMainText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "500",
  },
  searchResultSecondaryText: {
    color: colors.textMuted,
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
    backgroundColor: colors.overlay.light,
    color: colors.text,
    fontSize: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radii.round,
  },
  pinContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  mapSelectionBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  mapDoneButton: {
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  mapDoneText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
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
    borderRadius: radii.xl,
    borderWidth: 2,
    borderColor: colors.booking.mobile,
    backgroundColor: colors.booking.mobileSurface,
    marginBottom: 24,
  },
  currentLocationText: {
    color: colors.booking.mobile,
    fontWeight: "700",
    fontSize: 16,
  },
  popularSection: {
    marginBottom: 24,
  },
  popularTitle: {
    color: colors.textMuted,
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
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.round,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  popularChipText: {
    color: colors.text,
    fontSize: 13,
  },
  recentSection: {
    marginBottom: 24,
  },
  recentTitle: {
    color: colors.textMuted,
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
    borderBottomColor: colors.surface,
  },
  recentItemContent: {
    flex: 1,
  },
  recentItemName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "500",
  },
  recentItemAddress: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  nearbySection: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.surface,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  nearbyHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 10,
  },
  nearbyHeaderText: {
    flex: 1,
  },
  nearbyTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  nearbySubtitle: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  nearbyList: {
    gap: 10,
    paddingRight: 24,
  },
  nearbyChip: {
    width: 190,
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  nearbyChipText: {
    flex: 1,
  },
  nearbyName: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "600",
  },
  nearbyDistance: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 3,
  },
  nearbyEmpty: {
    color: colors.textMuted,
    fontSize: 12,
  },
  selectedCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.booking.mobile,
    borderRadius: radii.xl,
    padding: 16,
    marginHorizontal: 24,
    marginBottom: 8,
  },
  selectedIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.booking.mobileSurface,
    alignItems: "center",
    justifyContent: "center",
  },
  selectedTextWrapper: {
    flex: 1,
  },
  selectedName: {
    color: colors.text,
    fontWeight: "700",
    fontSize: 14,
    marginBottom: 2,
  },
  selectedAddress: {
    color: colors.textMuted,
    fontSize: 12,
  },
  confirmWrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
    backgroundColor: colors.surface,
  },
  confirmButton: {
    minHeight: 58,
    borderRadius: 12,
    backgroundColor: colors.button.primaryBackground,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 14,
    ...shadows.button,
  },
  confirmButtonText: {
    color: colors.button.primaryText,
    fontWeight: "700",
    fontSize: 16,
  },
});
