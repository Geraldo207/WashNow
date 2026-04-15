import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface PaymentMethod {
  id: string;
  name: string;
  description: string;
  icon: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: "card",
    name: "Credit / Debit Card",
    description: "Visa, Mastercard, Verve",
    icon: "💳",
  },
  {
    id: "mobile-money",
    name: "Mobile Money",
    description: "MTN, Vodafone, AirtelTigo",
    icon: "📱",
  },
  {
    id: "cash",
    name: "Cash",
    description: "Pay with cash after service",
    icon: "👛",
  },
  {
    id: "wallet",
    name: "Wallet",
    description: "Pay with your WashNow wallet",
    icon: "👛",
  },
];

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export default function AddPaymentScreen() {
  const router = useRouter();
  const { email, firstName, lastName } = useLocalSearchParams<{
    email: string;
    firstName: string;
    lastName: string;
  }>();

  const [selectedMethod, setSelectedMethod] = useState("");

  // Animated values
  const backOpacity = useRef(new Animated.Value(0)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoY = useRef(new Animated.Value(-20)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentY = useRef(new Animated.Value(20)).current;
  const bottomOpacity = useRef(new Animated.Value(0)).current;
  const bottomY = useRef(new Animated.Value(20)).current;
  const infoOpacity = useRef(new Animated.Value(0)).current;

  const cardAnims = useRef(
    PAYMENT_METHODS.map(() => ({
      opacity: new Animated.Value(0),
      x: new Animated.Value(-20),
    })),
  ).current;

  // ---------------------------------------------------------------------------
  // Mount animations
  // ---------------------------------------------------------------------------

  useEffect(() => {
    Animated.parallel([
      Animated.timing(backOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(logoY, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.delay(100),
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.delay(200),
        Animated.parallel([
          Animated.timing(contentOpacity, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(contentY, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(300),
        Animated.parallel([
          Animated.timing(bottomOpacity, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(bottomY, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ]),
      ]),
      ...cardAnims.map((anim, index) =>
        Animated.sequence([
          Animated.delay(100 * index),
          Animated.parallel([
            Animated.timing(anim.opacity, {
              toValue: 1,
              duration: 300,
              useNativeDriver: true,
            }),
            Animated.timing(anim.x, {
              toValue: 0,
              duration: 300,
              useNativeDriver: true,
            }),
          ]),
        ]),
      ),
      Animated.sequence([
        Animated.delay(500),
        Animated.timing(infoOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------

  const handleContinue = () => {
    if (!selectedMethod) return;

    if (selectedMethod === "card") {
      // Card → enter card details
      router.push({
        pathname: "/paymentdetail",
        params: { email, firstName, lastName, paymentMethod: "card" },
      });
    } else if (selectedMethod === "mobile-money") {
      // Mobile money → enter mobile money details
      router.push({
        pathname: "/paymentdetail",
        params: { email, firstName, lastName, paymentMethod: "mobile-money" },
      });
    } else {
      // Cash or Wallet — no details needed, go straight to welcome
      router.push({
        pathname: "/welcomepage",
        params: { email, firstName, lastName, paymentMethod: selectedMethod },
      });
    }
  };

  const handleSkip = () => {
    router.push({
      pathname: "/welcomepage",
      params: { email, firstName, lastName, paymentMethod: "mobile-money" },
    });
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <View style={styles.root}>
      {/* Back Button */}
      <Animated.View style={[styles.backWrapper, { opacity: backOpacity }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <View style={styles.arrowIcon} />
        </TouchableOpacity>
      </Animated.View>

      {/* Logo */}
      <Animated.View
        style={[
          styles.logoWrapper,
          { opacity: logoOpacity, transform: [{ translateY: logoY }] },
        ]}
      >
        <Image
          source={require("../assets/images/logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />
      </Animated.View>

      {/* Title & subtitle */}
      <Animated.View style={[styles.titleWrapper, { opacity: titleOpacity }]}>
        <Text style={styles.title}>Add a payment method</Text>
        <Text style={styles.subtitle}>
          Choose how you'd like to pay for your wash (optional)
        </Text>
      </Animated.View>

      {/* Scrollable payment methods + info box */}
      <Animated.View
        style={[
          styles.contentWrapper,
          { opacity: contentOpacity, transform: [{ translateY: contentY }] },
        ]}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {PAYMENT_METHODS.map((method, index) => {
            const isSelected = selectedMethod === method.id;
            return (
              <Animated.View
                key={method.id}
                style={{
                  opacity: cardAnims[index].opacity,
                  transform: [{ translateX: cardAnims[index].x }],
                  marginBottom: 12,
                }}
              >
                <TouchableOpacity
                  onPress={() => setSelectedMethod(method.id)}
                  activeOpacity={0.8}
                  style={[
                    styles.methodCard,
                    isSelected && styles.methodCardSelected,
                  ]}
                >
                  {/* Icon */}
                  <View
                    style={[
                      styles.iconWrapper,
                      isSelected && styles.iconWrapperSelected,
                    ]}
                  >
                    <Text style={styles.iconText}>{method.icon}</Text>
                  </View>

                  {/* Content */}
                  <View style={styles.methodContent}>
                    <Text style={styles.methodName}>{method.name}</Text>
                    <Text style={styles.methodDescription}>
                      {method.description}
                    </Text>
                  </View>

                  {/* Radio */}
                  <View
                    style={[styles.radio, isSelected && styles.radioSelected]}
                  >
                    {isSelected && <View style={styles.radioDot} />}
                  </View>
                </TouchableOpacity>
              </Animated.View>
            );
          })}

          {/* Info box */}
          <Animated.View style={[styles.infoBox, { opacity: infoOpacity }]}>
            <Text style={styles.infoText}>
              💡 <Text style={styles.infoTextBold}>Tip:</Text> You can add or
              change your payment method anytime in Settings
            </Text>
          </Animated.View>
        </ScrollView>
      </Animated.View>

      {/* Bottom — continue + skip */}
      <Animated.View
        style={[
          styles.bottomSection,
          { opacity: bottomOpacity, transform: [{ translateY: bottomY }] },
        ]}
      >
        <TouchableOpacity
          onPress={handleContinue}
          disabled={!selectedMethod}
          activeOpacity={0.85}
          style={[
            styles.continueButton,
            !selectedMethod && styles.continueButtonDisabled,
          ]}
        >
          <Text
            style={[
              styles.continueButtonText,
              !selectedMethod && styles.continueButtonTextDisabled,
            ]}
          >
            Continue
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleSkip}
          activeOpacity={0.7}
          style={styles.skipButton}
        >
          <Text style={styles.skipButtonText}>Skip for now</Text>
        </TouchableOpacity>

        <Text style={styles.secureText}>
          Your payment information is encrypted and secure
        </Text>
      </Animated.View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },

  // Back
  backWrapper: {
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 16,
  },
  backButton: {
    alignSelf: "flex-start",
    padding: 4,
  },
  arrowIcon: {
    width: 10,
    height: 10,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: "#374151",
    transform: [{ rotate: "45deg" }],
  },

  // Logo
  logoWrapper: {
    alignItems: "center",
    paddingBottom: 12,
  },
  logo: {
    height: 180,
    width: 260,
  },

  // Title
  titleWrapper: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  title: {
    fontSize: 24,
    color: "#000000",
    fontWeight: "400",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#4b5563",
  },

  // Content
  contentWrapper: {
    flex: 1,
    paddingHorizontal: 24,
  },
  scrollContent: {
    paddingBottom: 8,
  },

  // Payment method card
  methodCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#e5e7eb",
    backgroundColor: "rgba(255,255,255,0.8)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  methodCardSelected: {
    borderColor: "#06b6d4",
    backgroundColor: "rgba(236,254,255,0.8)",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  iconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  iconWrapperSelected: {
    backgroundColor: "#06b6d4",
  },
  iconText: {
    fontSize: 22,
  },
  methodContent: {
    flex: 1,
  },
  methodName: {
    fontSize: 16,
    color: "#000000",
    marginBottom: 4,
  },
  methodDescription: {
    fontSize: 14,
    color: "#6b7280",
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#d1d5db",
    alignItems: "center",
    justifyContent: "center",
  },
  radioSelected: {
    borderColor: "#06b6d4",
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#06b6d4",
  },

  // Info box
  infoBox: {
    backgroundColor: "#eff6ff",
    borderWidth: 1,
    borderColor: "#bfdbfe",
    borderRadius: 8,
    padding: 16,
    marginBottom: 6,
  },
  infoText: {
    fontSize: 14,
    color: "#374151",
    lineHeight: 20,
  },
  infoTextBold: {
    fontWeight: "600",
  },

  // Bottom
  bottomSection: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    paddingTop: 16,
    backgroundColor: "#f9fafb",
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
  },
  continueButton: {
    height: 48,
    borderRadius: 8,
    backgroundColor: "#06b6d4",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  continueButtonDisabled: {
    backgroundColor: "#d1d5db",
  },
  continueButtonText: {
    fontSize: 16,
    color: "#ffffff",
    fontWeight: "500",
  },
  continueButtonTextDisabled: {
    color: "#6b7280",
  },
  skipButton: {
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  skipButtonText: {
    fontSize: 16,
    color: "#374151",
  },
  secureText: {
    fontSize: 12,
    color: "#6b7280",
    textAlign: "center",
    lineHeight: 18,
    paddingTop: 8,
  },
});
