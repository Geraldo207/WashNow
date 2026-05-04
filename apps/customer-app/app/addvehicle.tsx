import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import Animated, {
    FadeIn,
    FadeInDown,
    useAnimatedStyle,
    useSharedValue,
    withSequence,
    withSpring,
    withTiming,
} from "react-native-reanimated";

// Firebase imports
import { getCurrentUserData } from "../services/firestore/users";
import {
  addVehicleToGarage,
  getVehicleById,
  updateVehicleInGarage,
} from "../services/firestore/vehicles";

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

interface FormErrors {
  make?: string;
  model?: string;
  year?: string;
  color?: string;
  licensePlate?: string;
  type?: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const POPULAR_MAKES = [
  "Toyota",
  "Honda",
  "Mercedes-Benz",
  "BMW",
  "Ford",
  "Nissan",
  "Hyundai",
  "Kia",
  "Volkswagen",
  "Mazda",
  "Lexus",
  "Audi",
  "Chevrolet",
  "Subaru",
  "Jeep",
];

const VEHICLE_TYPES = [
  {
    id: "sedan" as const,
    label: "Sedan",
    icon: "car",
    description: "Standard car",
  },
  {
    id: "suv" as const,
    label: "SUV",
    icon: "car-sport",
    description: "Sports utility vehicle",
  },
  {
    id: "truck" as const,
    label: "Truck",
    icon: "car",
    description: "Pickup truck",
  },
  {
    id: "motorcycle" as const,
    label: "Motorcycle",
    icon: "bicycle",
    description: "Two-wheeler",
  },
];

const POPULAR_COLORS = [
  { name: "Black", hex: "#000000" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Silver", hex: "#C0C0C0" },
  { name: "Gray", hex: "#808080" },
  { name: "Red", hex: "#DC2626" },
  { name: "Blue", hex: "#2563EB" },
  { name: "Green", hex: "#000000" },
  { name: "Yellow", hex: "#FFD700" },
  { name: "Orange", hex: "#EA580C" },
  { name: "Brown", hex: "#4B5563" },
  { name: "Gold", hex: "#FFD700" },
  { name: "Navy", hex: "#1E3A8A" },
];

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function AddVehicleScreen() {
  const { vehicleId } = useLocalSearchParams<{ vehicleId?: string }>();
  const isEditMode = Boolean(vehicleId);

  // Form state
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [color, setColor] = useState("");
  const [licensePlate, setLicensePlate] = useState("");
  const [vehicleType, setVehicleType] = useState<
    "sedan" | "suv" | "truck" | "motorcycle"
  >("sedan");
  const [isPrimary, setIsPrimary] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);

  // UI state
  const [errors, setErrors] = useState<FormErrors>({});
  const [showMakeSuggestions, setShowMakeSuggestions] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  // Animation for success
  const checkScale = useSharedValue(0);
  const checkOpacity = useSharedValue(0);

  // ============================================================================
  // EFFECTS
  // ============================================================================

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const userData = await getCurrentUserData();
        if (userData?.id) {
          setUserId(userData.id);
        } else {
          Alert.alert("Error", "User not found. Please sign in again.");
          router.replace("/phonenumber");
        }
      } catch (error) {
        console.error("Error fetching user:", error);
      }
    };
    fetchUser();
  }, []);

  useEffect(() => {
    const fetchVehicle = async () => {
      if (!vehicleId) return;

      try {
        const vehicle = await getVehicleById(vehicleId);
        if (!vehicle) {
          Alert.alert("Error", "Vehicle not found");
          router.back();
          return;
        }

        setMake(vehicle.make);
        setModel(vehicle.model);
        setYear(vehicle.year.toString());
        setColor(vehicle.color);
        setLicensePlate(vehicle.licensePlate);
        setVehicleType(vehicle.type);
        setIsPrimary(vehicle.isPrimary);
        setPhoto(vehicle.photoUrl || null);
      } catch (error) {
        console.error("Error loading vehicle:", error);
        Alert.alert("Error", "Failed to load vehicle details");
      }
    };

    fetchVehicle();
  }, [vehicleId]);

  useEffect(() => {
    if (showSuccess) {
      checkScale.value = withSequence(
        withSpring(0, { damping: 10 }),
        withSpring(1, { damping: 8 }),
      );
      checkOpacity.value = withTiming(1, { duration: 300 });
    }
  }, [showSuccess]);

  // ============================================================================
  // VALIDATION
  // ============================================================================

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!make.trim()) {
      newErrors.make = "Vehicle make is required";
    }

    if (!model.trim()) {
      newErrors.model = "Vehicle model is required";
    }

    if (!year.trim()) {
      newErrors.year = "Year is required";
    } else {
      const yearNum = parseInt(year);
      const currentYear = new Date().getFullYear();
      if (yearNum < 1900 || yearNum > currentYear + 1) {
        newErrors.year = `Year must be between 1900 and ${currentYear + 1}`;
      }
    }

    if (!color.trim()) {
      newErrors.color = "Color is required";
    }

    if (!licensePlate.trim()) {
      newErrors.licensePlate = "License plate is required";
    } else if (licensePlate.length < 3) {
      newErrors.licensePlate = "License plate must be at least 3 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ============================================================================
  // HANDLERS
  // ============================================================================

  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission needed",
        "Please grant camera roll permission to upload photos",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      setPhoto(`data:image/jpeg;base64,${result.assets[0].base64}`);
    }
  };

  // 🔥 FIXED: handleSubmit without undefined values
  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    if (!userId) {
      Alert.alert("Error", "Please sign in to add a vehicle");
      return;
    }

    setIsSubmitting(true);

    try {
      // Build vehicle object without undefined fields
      const newVehicle: any = {
        userId,
        make: make.trim(),
        model: model.trim(),
        year: parseInt(year),
        color: color.trim(),
        licensePlate: licensePlate.trim().toUpperCase(),
        type: vehicleType,
        isPrimary,
      };

      // Only add photoUrl if a photo was actually selected
      if (photo) {
        newVehicle.photoUrl = photo;
      }

      if (isEditMode && vehicleId) {
        await updateVehicleInGarage(vehicleId, newVehicle);
      } else {
        await addVehicleToGarage(newVehicle);
      }

      setIsSubmitting(false);
      setShowSuccess(true);

      // Auto-dismiss and go back after 2 seconds
      setTimeout(() => {
        router.back();
      }, 2000);
    } catch (error: any) {
      console.error("Error adding vehicle:", error);
      Alert.alert(
        "Error",
        error.message || "Failed to add vehicle. Please try again.",
      );
      setIsSubmitting(false);
    }
  };

  const filteredMakes = POPULAR_MAKES.filter((m) =>
    m.toLowerCase().includes(make.toLowerCase()),
  );

  const checkAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
    opacity: checkOpacity.value,
  }));

  // ============================================================================
  // SUCCESS OVERLAY
  // ============================================================================

  if (showSuccess) {
    return (
      <View style={styles.successContainer}>
        <Animated.View style={[styles.checkCircle, checkAnimatedStyle]}>
          <Ionicons name="checkmark" size={48} color="#FFFFFF" />
        </Animated.View>
        <Animated.Text style={styles.successTitle} entering={FadeIn.delay(300)}>
          Vehicle {isEditMode ? "Updated" : "Added"}!
        </Animated.Text>
        <Animated.Text
          style={styles.successSubtitle}
          entering={FadeIn.delay(400)}
        >
          {make} {model} {isEditMode ? "updated" : "added"} in your garage
        </Animated.Text>
      </View>
    );
  }

  // ============================================================================
  // MAIN RENDER
  // ============================================================================

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>
            {isEditMode ? "Edit Vehicle" : "Add Vehicle"}
          </Text>
          <Text style={styles.headerSubtitle}>
            {isEditMode
              ? "Update your garage details"
              : "Add a new car to your garage"}
          </Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Photo Upload */}
        <Animated.View entering={FadeInDown.delay(100)}>
          <Text style={styles.label}>Vehicle Photo (Optional)</Text>
          <TouchableOpacity
            style={styles.photoUpload}
            onPress={handlePickImage}
            activeOpacity={0.8}
          >
            {photo ? (
              <View style={styles.photoPreviewContainer}>
                <Image source={{ uri: photo }} style={styles.photoPreview} />
                <TouchableOpacity
                  style={styles.removePhotoButton}
                  onPress={() => setPhoto(null)}
                >
                  <Ionicons name="close" size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.photoPlaceholder}>
                <Ionicons name="camera" size={48} color="#6B7280" />
                <Text style={styles.photoPlaceholderText}>
                  Tap to upload photo
                </Text>
                <Text style={styles.photoPlaceholderSub}>
                  PNG, JPG up to 10MB
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </Animated.View>

        {/* Vehicle Make */}
        <Animated.View entering={FadeInDown.delay(150)}>
          <Text style={styles.label}>
            <Ionicons name="car" size={14} color="#6B7280" /> Vehicle Make *
          </Text>
          <TextInput
            style={[styles.input, errors.make && styles.inputError]}
            value={make}
            onChangeText={(text) => {
              setMake(text);
              setShowMakeSuggestions(true);
              if (errors.make) setErrors({ ...errors, make: undefined });
            }}
            onFocus={() => setShowMakeSuggestions(true)}
            placeholder="e.g., Toyota"
            placeholderTextColor="#6B7280"
          />
          {errors.make && <Text style={styles.errorText}>{errors.make}</Text>}

          {/* Make Suggestions */}
          {showMakeSuggestions && make && filteredMakes.length > 0 && (
            <View style={styles.suggestionsContainer}>
              {filteredMakes.slice(0, 5).map((suggestion) => (
                <TouchableOpacity
                  key={suggestion}
                  style={styles.suggestionItem}
                  onPress={() => {
                    setMake(suggestion);
                    setShowMakeSuggestions(false);
                  }}
                >
                  <Text style={styles.suggestionText}>{suggestion}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </Animated.View>

        {/* Vehicle Model */}
        <Animated.View entering={FadeInDown.delay(200)}>
          <Text style={styles.label}>Vehicle Model *</Text>
          <TextInput
            style={[styles.input, errors.model && styles.inputError]}
            value={model}
            onChangeText={(text) => {
              setModel(text);
              if (errors.model) setErrors({ ...errors, model: undefined });
            }}
            placeholder="e.g., Camry"
            placeholderTextColor="#6B7280"
          />
          {errors.model && <Text style={styles.errorText}>{errors.model}</Text>}
        </Animated.View>

        {/* Year */}
        <Animated.View entering={FadeInDown.delay(250)}>
          <Text style={styles.label}>
            <Ionicons name="calendar" size={14} color="#6B7280" /> Year *
          </Text>
          <TextInput
            style={[styles.input, errors.year && styles.inputError]}
            value={year}
            onChangeText={(text) => {
              setYear(text);
              if (errors.year) setErrors({ ...errors, year: undefined });
            }}
            placeholder="2024"
            keyboardType="number-pad"
            placeholderTextColor="#6B7280"
          />
          {errors.year && <Text style={styles.errorText}>{errors.year}</Text>}
        </Animated.View>

        {/* Color */}
        <Animated.View entering={FadeInDown.delay(300)}>
          <Text style={styles.label}>
            <Ionicons name="color-palette" size={14} color="#6B7280" /> Color *
          </Text>
          <TouchableOpacity
            style={[styles.colorInput, errors.color && styles.inputError]}
            onPress={() => setShowColorPicker(true)}
            activeOpacity={0.7}
          >
            <View style={styles.colorPreview}>
              {color && (
                <View
                  style={[
                    styles.colorSwatch,
                    {
                      backgroundColor:
                        POPULAR_COLORS.find((c) => c.name === color)?.hex ||
                        "#000000",
                    },
                  ]}
                />
              )}
              <Text style={color ? styles.colorText : styles.colorPlaceholder}>
                {color || "Select a color"}
              </Text>
            </View>
            <Ionicons name="chevron-down" size={20} color="#6B7280" />
          </TouchableOpacity>
          {errors.color && <Text style={styles.errorText}>{errors.color}</Text>}
        </Animated.View>

        {/* License Plate */}
        <Animated.View entering={FadeInDown.delay(350)}>
          <Text style={styles.label}>
            <Ionicons name="pricetag-outline" size={14} color="#6B7280" />{" "}
            License Plate *
          </Text>
          <TextInput
            style={[styles.input, errors.licensePlate && styles.inputError]}
            value={licensePlate}
            onChangeText={(text) => {
              setLicensePlate(text.toUpperCase());
              if (errors.licensePlate)
                setErrors({ ...errors, licensePlate: undefined });
            }}
            placeholder="GH-1234-20"
            autoCapitalize="characters"
            placeholderTextColor="#6B7280"
          />
          {errors.licensePlate && (
            <Text style={styles.errorText}>{errors.licensePlate}</Text>
          )}
        </Animated.View>

        {/* Vehicle Type */}
        <Animated.View entering={FadeInDown.delay(400)}>
          <Text style={styles.label}>
            <Ionicons name="car-sport" size={14} color="#6B7280" /> Vehicle Type
            *
          </Text>
          <View style={styles.vehicleTypesGrid}>
            {VEHICLE_TYPES.map((type) => {
              const isSelected = vehicleType === type.id;
              return (
                <TouchableOpacity
                  key={type.id}
                  style={[
                    styles.vehicleTypeCard,
                    isSelected && styles.vehicleTypeCardSelected,
                  ]}
                  onPress={() => setVehicleType(type.id)}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={type.icon as any}
                    size={32}
                    color={isSelected ? "#276EF1" : "#6B7280"}
                  />
                  <Text
                    style={[
                      styles.vehicleTypeLabel,
                      isSelected && styles.vehicleTypeLabelSelected,
                    ]}
                  >
                    {type.label}
                  </Text>
                  <Text style={styles.vehicleTypeDesc}>{type.description}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>

        {/* Set as Primary */}
        <Animated.View entering={FadeInDown.delay(450)}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => setIsPrimary(!isPrimary)}
            activeOpacity={0.8}
          >
            <View style={styles.primaryButtonContent}>
              <View>
                <Text style={styles.primaryButtonTitle}>
                  Set as Primary Vehicle
                </Text>
                <Text style={styles.primaryButtonSubtitle}>
                  Use this vehicle by default for bookings
                </Text>
              </View>
              <View
                style={[styles.checkbox, isPrimary && styles.checkboxChecked]}
              >
                {isPrimary && (
                  <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                )}
              </View>
            </View>
          </TouchableOpacity>
        </Animated.View>

        {/* Submit Button */}
        <Animated.View
          entering={FadeInDown.delay(500)}
          style={styles.submitContainer}
        >
          <TouchableOpacity
            style={[
              styles.submitButton,
              isSubmitting && styles.submitButtonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={isSubmitting}
            activeOpacity={0.8}
          >
            {isSubmitting ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="#FFFFFF" />
                <Text style={styles.submitButtonText}>
                  {isEditMode ? "Updating Vehicle..." : "Adding Vehicle..."}
                </Text>
              </View>
            ) : (
              <Text style={styles.submitButtonText}>
                {isEditMode ? "Update Vehicle" : "Add Vehicle to Garage"}
              </Text>
            )}
          </TouchableOpacity>
          <Text style={styles.helperText}>* Required fields</Text>
        </Animated.View>
      </ScrollView>

      {/* Color Picker Modal */}
      <Modal
        visible={showColorPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowColorPicker(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowColorPicker(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Color</Text>
              <TouchableOpacity onPress={() => setShowColorPicker(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <View style={styles.colorGrid}>
              {POPULAR_COLORS.map((c) => (
                <TouchableOpacity
                  key={c.name}
                  style={styles.colorItem}
                  onPress={() => {
                    setColor(c.name);
                    setShowColorPicker(false);
                  }}
                >
                  <View
                    style={[
                      styles.colorCircle,
                      {
                        backgroundColor: c.hex,
                        borderColor: c.hex === "#FFFFFF" ? "#ccc" : c.hex,
                      },
                    ]}
                  />
                  <Text style={styles.colorItemName}>{c.name}</Text>
                  {color === c.name && (
                    <View style={styles.colorCheckmark}>
                      <Ionicons name="checkmark" size={12} color="#276EF1" />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  successContainer: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  checkCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "#000000",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#000000",
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 16,
    color: "#6B7280",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 16,
    backgroundColor: "#FFFFFF",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#000000",
    textAlign: "center",
  },
  headerSubtitle: {
    fontSize: 12,
    color: "#6B7280",
    textAlign: "center",
    marginTop: 2,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: "#D1D5DB",
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#000000",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: "#000000",
  },
  inputError: {
    borderColor: "#EF4444",
  },
  errorText: {
    fontSize: 12,
    color: "#EF4444",
    marginTop: 4,
  },
  suggestionsContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    marginTop: 4,
    overflow: "hidden",
  },
  suggestionItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
  },
  suggestionText: {
    fontSize: 14,
    color: "#000000",
  },
  photoUpload: {
    marginTop: 8,
  },
  photoPlaceholder: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#000000",
    borderRadius: 16,
    height: 160,
    justifyContent: "center",
    alignItems: "center",
    borderStyle: "dashed",
  },
  photoPlaceholderText: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 12,
  },
  photoPlaceholderSub: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 4,
  },
  photoPreviewContainer: {
    position: "relative",
  },
  photoPreview: {
    width: "100%",
    height: 200,
    borderRadius: 16,
  },
  removePhotoButton: {
    position: "absolute",
    top: 12,
    right: 12,
    backgroundColor: "rgba(0, 0, 0, 0.08)",
    borderRadius: 20,
    padding: 8,
  },
  colorInput: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#000000",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  colorPreview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  colorSwatch: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#000000",
  },
  colorText: {
    fontSize: 16,
    color: "#000000",
  },
  colorPlaceholder: {
    fontSize: 16,
    color: "#6B7280",
  },
  vehicleTypesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 8,
  },
  vehicleTypeCard: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#000000",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
  },
  vehicleTypeCardSelected: {
    borderColor: "#000000",
    backgroundColor: "rgba(39, 110, 241, 0.08)",
  },
  vehicleTypeLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000000",
    marginTop: 8,
  },
  vehicleTypeLabelSelected: {
    color: "#276EF1",
  },
  vehicleTypeDesc: {
    fontSize: 10,
    color: "#6B7280",
    marginTop: 4,
  },
  primaryButton: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#000000",
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
  },
  primaryButtonContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  primaryButtonTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000000",
  },
  primaryButtonSubtitle: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 4,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#6B7280",
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxChecked: {
    backgroundColor: "#000000",
    borderColor: "#000000",
  },
  submitContainer: {
    marginTop: 24,
    marginBottom: 40,
  },
  submitButton: {
    backgroundColor: "#000000",
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  helperText: {
    fontSize: 12,
    color: "#6B7280",
    textAlign: "center",
    marginTop: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.08)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 20,
    width: "90%",
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000000",
  },
  colorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
  },
  colorItem: {
    width: "22%",
    alignItems: "center",
    marginBottom: 12,
    position: "relative",
  },
  colorCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    marginBottom: 4,
  },
  colorItemName: {
    fontSize: 11,
    color: "#6B7280",
  },
  colorCheckmark: {
    position: "absolute",
    bottom: 20,
    right: 4,
  },
});
