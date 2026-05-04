import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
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
// Wash Package Data
// ---------------------------------------------------------------------------

const WASH_PACKAGES = [
  {
    id: "basic",
    name: "Basic Wash",
    icon: "water" as const,
    description: "Exterior rinse & wash, dry",
    duration: "~25 minutes",
    prices: { sedan: 40, suv: 50, truck: 55, van: 50 },
  },
  {
    id: "standard",
    name: "Standard Wash",
    icon: "sparkles" as const,
    description: "+ Wheel clean, undercarriage",
    duration: "~40 minutes",
    prices: { sedan: 60, suv: 75, truck: 80, van: 75 },
  },
  {
    id: "premium",
    name: "Premium Wash",
    icon: "ribbon" as const,
    description: "+ Wax, foam polish, tire shine",
    duration: "~60 minutes",
    prices: { sedan: 80, suv: 100, truck: 110, van: 100 },
  },
];

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function WashPackageScreen() {
  const params = useLocalSearchParams<{
    vehicleType: string;
    vehicleName?: string;
    vehicleId?: string;
    vehicleColor?: string;
    licensePlate?: string;
    promoCode?: string;
    serviceType?: string;
  }>();
  const { vehicleType, vehicleName } = params;

  const [selectedPackage, setSelectedPackage] = useState<string>("");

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

  // Helper to get price based on vehicle type
  const getPrice = (packageId: string) => {
    const pkg = WASH_PACKAGES.find((p) => p.id === packageId);
    if (!pkg) return 0;
    return pkg.prices[vehicleType as keyof typeof pkg.prices] || 0;
  };

  // Handler
  const handleContinue = () => {
    if (!selectedPackage) {
      return;
    }

    const selected = WASH_PACKAGES.find((pkg) => pkg.id === selectedPackage);
    router.push({
      pathname: "/mobilebookings/location",
      params: {
        ...params,
        vehicleType,
        vehicleName: vehicleName || "",
        packageId: selectedPackage,
        packageName: selected?.name || "",
        price: getPrice(selectedPackage).toString(),
      },
    });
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
          <Ionicons name="arrow-back" size={22} color="#000000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Choose Your Wash</Text>
      </Animated.View>

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.Text style={[styles.subtitle, { opacity: subtitleOpacity }]}>
          Mobile service • Comes to you
        </Animated.Text>

        <View style={styles.packageList}>
          {WASH_PACKAGES.map((pkg, index) => (
            <PackageCard
              key={pkg.id}
              pkg={pkg}
              vehicleType={vehicleType}
              isSelected={selectedPackage === pkg.id}
              onSelect={() => setSelectedPackage(pkg.id)}
              index={index}
            />
          ))}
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
            !selectedPackage && styles.continueButtonDisabled,
          ]}
          onPress={handleContinue}
          disabled={!selectedPackage}
          activeOpacity={0.85}
        >
          <Text
            style={[
              styles.continueButtonText,
              !selectedPackage && styles.continueButtonTextDisabled,
            ]}
          >
            Continue
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Package Card Component
// ---------------------------------------------------------------------------

function PackageCard({
  pkg,
  vehicleType,
  isSelected,
  onSelect,
  index,
}: {
  pkg: (typeof WASH_PACKAGES)[0];
  vehicleType: string;
  isSelected: boolean;
  onSelect: () => void;
  index: number;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;
  const checkScale = useRef(new Animated.Value(0)).current;

  const price = pkg.prices[vehicleType as keyof typeof pkg.prices] || 0;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(100 + index * 100),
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
      style={[styles.packageCard, { opacity, transform: [{ translateY }] }]}
    >
      <TouchableOpacity
        style={styles.packageCardInner}
        onPress={onSelect}
        activeOpacity={0.9}
      >
        {/* Background */}
        <View
          style={[
            styles.packageCardBg,
            isSelected && styles.packageCardBgSelected,
          ]}
        />

        {/* Border */}
        <View
          style={[
            styles.packageCardBorder,
            isSelected && styles.packageCardBorderSelected,
          ]}
        />

        <View style={styles.packageCardContent}>
          {/* Header row */}
          <View style={styles.packageHeaderRow}>
            <View style={styles.packageHeaderLeft}>
              {/* Icon */}
              <View
                style={[
                  styles.packageIcon,
                  isSelected && styles.packageIconSelected,
                ]}
              >
                <Ionicons
                  name={pkg.icon}
                  size={18}
                  color={isSelected ? "#FFFFFF" : "#111827"}
                />
              </View>

              {/* Name & price */}
              <View style={styles.packageCopy}>
                <Text style={styles.packageName} numberOfLines={1}>
                  {pkg.name}
                </Text>
                <Text style={styles.packageDescription} numberOfLines={1}>
                  {pkg.description}
                </Text>
              </View>
            </View>
            <Text style={styles.packagePrice}>GH₵ {price}</Text>

            {/* Checkmark */}
            {isSelected && (
              <Animated.View
                style={[
                  styles.checkmark,
                  { transform: [{ scale: checkScale }] },
                ]}
              >
                <Ionicons name="checkmark" size={16} color="#000000" />
              </Animated.View>
            )}
          </View>

          {/* Duration */}
          <View style={styles.durationRow}>
            <Ionicons name="time-outline" size={14} color="#6B7280" />
            <Text style={styles.durationText}>{pkg.duration}</Text>
          </View>
        </View>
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

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 18,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  headerTitle: {
    color: "#000000",
    fontSize: 24,
    fontWeight: "800",
  },

  // Scroll
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 104,
  },

  // Subtitle
  subtitle: {
    color: "#6B7280",
    fontSize: 14,
    marginBottom: 14,
  },

  // Package list
  packageList: {
    gap: 10,
  },

  // Package card
  packageCard: {
    borderRadius: 12,
    overflow: "hidden",
  },
  packageCardInner: {
    position: "relative",
  },
  packageCardBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#FFFFFF",
  },
  packageCardBgSelected: {
    backgroundColor: "#FFFFFF",
  },
  packageCardBorder: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  packageCardBorderSelected: {
    borderColor: "#000000",
    borderWidth: 2,
  },
  packageCardContent: {
    minHeight: 78,
    paddingHorizontal: 14,
    paddingVertical: 11,
    justifyContent: "center",
  },

  // Package header
  packageHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  packageHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    minWidth: 0,
  },

  // Package icon
  packageIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  packageIconSelected: {
    backgroundColor: "#000000",
  },
  packageCopy: {
    flex: 1,
    minWidth: 0,
  },

  // Package name & price
  packageName: {
    color: "#000000",
    fontSize: 15,
    fontWeight: "800",
  },
  packagePrice: {
    color: "#000000",
    fontSize: 15,
    fontWeight: "800",
    marginLeft: 10,
  },

  // Checkmark
  checkmark: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },

  // Package description
  packageDescription: {
    color: "#6B7280",
    fontSize: 12,
    marginTop: 3,
  },

  // Duration
  durationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  durationText: {
    color: "#6B7280",
    fontSize: 11,
  },

  // Continue button
  continueWrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
    backgroundColor: "#FFFFFF",
  },
  continueButton: {
    minHeight: 58,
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
