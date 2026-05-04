import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface WashPackage {
  id: string;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  description: string;
  duration: string;
  prices: {
    sedan: number;
    suv: number;
    truck: number;
    van: number;
  };
}

// ---------------------------------------------------------------------------
// Wash Package Data
// ---------------------------------------------------------------------------

const WASH_PACKAGES: WashPackage[] = [
  {
    id: "basic",
    name: "Basic Wash",
    icon: "water",
    description: "Exterior wash + tire shine",
    duration: "~20 minutes",
    prices: { sedan: 40, suv: 50, truck: 55, van: 50 },
  },
  {
    id: "premium",
    name: "Premium Wash",
    icon: "sparkles",
    description: "Full wash + interior vacuum + dashboard",
    duration: "~35 minutes",
    prices: { sedan: 70, suv: 85, truck: 90, van: 85 },
  },
  {
    id: "deluxe",
    name: "Deluxe Detail",
    icon: "trophy",
    description: "Complete detail + wax + engine bay",
    duration: "~50 minutes",
    prices: { sedan: 120, suv: 150, truck: 170, van: 150 },
  },
];

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function BayPackageScreen() {
  const params = useLocalSearchParams<{
    vehicleType?: string;
    vehicleName?: string;
    bayName?: string;
    bayId?: string;
  }>();

  const [selectedPackage, setSelectedPackage] = useState<string>("");

  const vehicleType = params.vehicleType || "sedan";
  const bayName = params.bayName || "Premium Wash Bay";

  const getPrice = (packageId: string): number => {
    const pkg = WASH_PACKAGES.find((p) => p.id === packageId);
    return pkg?.prices[vehicleType as keyof typeof pkg.prices] || 0;
  };

  const handleContinue = () => {
    if (selectedPackage) {
      const price = getPrice(selectedPackage);
      const pkg = WASH_PACKAGES.find((p) => p.id === selectedPackage);

      router.push({
        pathname: "/baybookings/dateandtime",
        params: {
          ...params,
          packageId: selectedPackage,
          packageName: pkg?.name,
          packageDescription: pkg?.description,
          price: price.toString(),
        },
      });
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <Animated.View
        entering={FadeInDown.duration(300).delay(0)}
        style={styles.header}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#000000" />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>Choose Your Package</Text>
          <Text style={styles.headerSubtitle}>
            {bayName} • {vehicleType}
          </Text>
        </View>
      </Animated.View>

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {WASH_PACKAGES.map((pkg, index) => {
          const price = getPrice(pkg.id);
          const isSelected = selectedPackage === pkg.id;

          return (
            <Animated.View
              key={pkg.id}
              entering={FadeInDown.duration(400).delay(100 + index * 100)}
            >
              <TouchableOpacity
                style={[
                  styles.packageCard,
                  isSelected && styles.packageCardSelected,
                ]}
                onPress={() => setSelectedPackage(pkg.id)}
                activeOpacity={0.8}
              >
                <View style={styles.packageContent}>
                  <View style={styles.packageTop}>
                    <View style={styles.packageLeft}>
                      <View
                        style={[
                          styles.packageIcon,
                          isSelected && styles.packageIconSelected,
                        ]}
                      >
                        <Ionicons
                          name={pkg.icon}
                          size={20}
                          color={isSelected ? "#276EF1" : "#6B7280"}
                        />
                      </View>
                      <View>
                        <Text style={styles.packageName}>{pkg.name}</Text>
                        <Text style={styles.packagePrice}>₵{price}</Text>
                      </View>
                    </View>

                    {isSelected && (
                      <Animated.View
                        entering={FadeInDown.duration(200)}
                        style={styles.checkCircle}
                      >
                        <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                      </Animated.View>
                    )}
                  </View>

                  <Text style={styles.packageDescription}>
                    {pkg.description}
                  </Text>

                  <View style={styles.packageDuration}>
                    <Ionicons name="time-outline" size={14} color="#6B7280" />
                    <Text style={styles.packageDurationText}>
                      {pkg.duration}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            </Animated.View>
          );
        })}
      </ScrollView>

      {/* Continue Button */}
      <Animated.View
        entering={FadeInDown.duration(300).delay(500)}
        style={styles.buttonContainer}
      >
        <TouchableOpacity
          style={[
            styles.continueButton,
            !selectedPackage && styles.continueButtonDisabled,
          ]}
          onPress={handleContinue}
          disabled={!selectedPackage}
          activeOpacity={0.8}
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
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 16,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0, 0, 0, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000000",
  },
  headerSubtitle: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },

  // Scroll
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 104,
  },

  // Package Card
  packageCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#000000",
    marginBottom: 10,
    overflow: "hidden",
  },
  packageCardSelected: {
    backgroundColor: "rgba(39, 110, 241, 0.08)",
    borderColor: "#000000",
  },
  packageContent: {
    padding: 14,
  },
  packageTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  packageLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  packageIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  packageIconSelected: {
    backgroundColor: "rgba(39, 110, 241, 0.08)",
  },
  packageName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#000000",
  },
  packagePrice: {
    fontSize: 17,
    fontWeight: "700",
    color: "#276EF1",
    marginTop: 2,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  packageDescription: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 7,
  },
  packageDuration: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  packageDurationText: {
    fontSize: 11,
    color: "#6B7280",
  },

  // Button
  buttonContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    backgroundColor: "#FFFFFF",
  },
  continueButton: {
    minHeight: 50,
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
    elevation: 0,
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  continueButtonTextDisabled: {
    color: "#6B7280",
  },
});
