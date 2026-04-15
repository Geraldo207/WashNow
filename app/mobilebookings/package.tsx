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
  const { vehicleType, vehicleName } = useLocalSearchParams<{
    vehicleType: string;
    vehicleName?: string;
  }>();

  const [selectedPackage, setSelectedPackage] = useState<string>("standard");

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
    router.push({
      pathname: "/mobilebookings/location",
      params: {
        vehicleType,
        vehicleName: vehicleName || "",
        packageId: selectedPackage,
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
          <Ionicons name="arrow-back" size={20} color="#ffffff" />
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
          style={styles.continueButton}
          onPress={handleContinue}
          activeOpacity={0.85}
        >
          <Text style={styles.continueButtonText}>Continue →</Text>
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
                  size={20}
                  color={isSelected ? "#FFD700" : "#9ca3af"}
                />
              </View>

              {/* Name & price */}
              <View>
                <Text style={styles.packageName}>{pkg.name}</Text>
                <Text style={styles.packagePrice}>GH₵ {price}</Text>
              </View>
            </View>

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

          {/* Description */}
          <Text style={styles.packageDescription}>{pkg.description}</Text>

          {/* Duration */}
          <View style={styles.durationRow}>
            <Text style={styles.durationIcon}>⏱</Text>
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

  // Package list
  packageList: {
    gap: 16,
  },

  // Package card
  packageCard: {
    borderRadius: 16,
    overflow: "hidden",
  },
  packageCardInner: {
    position: "relative",
  },
  packageCardBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  packageCardBgSelected: {
    backgroundColor: "rgba(255,215,0,0.2)",
  },
  packageCardBorder: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#374151",
  },
  packageCardBorderSelected: {
    borderColor: "#FFD700",
  },
  packageCardContent: {
    padding: 20,
  },

  // Package header
  packageHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  packageHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },

  // Package icon
  packageIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#374151",
    alignItems: "center",
    justifyContent: "center",
  },
  packageIconSelected: {
    backgroundColor: "rgba(255,215,0,0.2)",
  },

  // Package name & price
  packageName: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "700",
  },
  packagePrice: {
    color: "#FFD700",
    fontSize: 20,
    fontWeight: "700",
    marginTop: 2,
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

  // Package description
  packageDescription: {
    color: "#9ca3af",
    fontSize: 14,
    marginBottom: 8,
  },

  // Duration
  durationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  durationIcon: {
    fontSize: 12,
    color: "#6b7280",
  },
  durationText: {
    color: "#6b7280",
    fontSize: 12,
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
  continueButtonText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 16,
  },
});
