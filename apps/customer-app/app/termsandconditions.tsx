import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { acceptTerms, getCurrentUserData } from "../services/firestore/users";

const TERMS_SECTIONS = [
  {
    title: "Using WashNow",
    body:
      "WashNow connects you with mobile washers and bay locations for booked vehicle care. By continuing, you confirm the account details and booking information you provide are accurate.",
  },
  {
    title: "Booking and access",
    body:
      "You are responsible for making the vehicle available at the selected time, choosing a safe service location, and sharing any access instructions that could affect arrival or completion.",
  },
  {
    title: "Pricing and payment",
    body:
      "Displayed prices may include wash costs, travel fees, bay fees, and tax depending on the service type. Payment authorizations can occur before service confirmation where required.",
  },
  {
    title: "Cancellations and no-shows",
    body:
      "Cancellations close to the service window may attract a fee when time, travel, or bay inventory has already been committed. Repeated no-shows may limit booking privileges.",
  },
  {
    title: "Vehicle condition",
    body:
      "WashNow is not responsible for undisclosed pre-existing defects, weak paint, loose trim, damaged electronics, or items left unsecured inside the vehicle before service begins.",
  },
  {
    title: "Privacy and communication",
    body:
      "We use your contact details, location details, and booking history to deliver service, support issues, and improve operations. Operational updates may be sent by SMS, phone, or in-app messaging.",
  },
];

export default function TermsAndConditionsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    email?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
  }>();

  const [accepted, setAccepted] = useState(false);
  const [scrolledToBottom, setScrolledToBottom] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const progress = useMemo(() => (scrolledToBottom ? 100 : 62), [scrolledToBottom]);

  const handleScroll = (event: any) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const isBottom =
      layoutMeasurement.height + contentOffset.y >= contentSize.height - 24;
    if (isBottom) setScrolledToBottom(true);
  };

  const handleContinue = async () => {
    if (!accepted || !scrolledToBottom) {
      Alert.alert(
        "Finish reviewing the terms",
        "Scroll through the full agreement and confirm acceptance to continue.",
      );
      return;
    }

    setIsSaving(true);

    try {
      const userData = await getCurrentUserData();

      if (userData?.id) {
        await acceptTerms(userData.id);
      }

      router.push({
        pathname: "/setuppin",
        params: {
          phone: params.phone,
          email: params.email,
          firstName: params.firstName,
          lastName: params.lastName,
        },
      });
    } catch (error: any) {
      Alert.alert(
        "Could not save your acceptance",
        error?.message || "Please try again in a moment.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-back" size={20} color="#000000" />
        </TouchableOpacity>
        <Text style={styles.headerMeta}>Account setup</Text>
      </View>

      <View style={styles.hero}>
        <Text style={styles.heroTitle}>Review the terms before continuing</Text>
        <Text style={styles.heroSubtitle}>
          This covers booking expectations, payments, cancellations, and how we
          use account information to deliver service.
        </Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <Text style={styles.progressText}>
          {scrolledToBottom
            ? "You have reached the end of the agreement."
            : "Read through the agreement to unlock acceptance."}
        </Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.summaryCard}>
          <Ionicons name="document-text-outline" size={18} color="#276EF1" />
          <Text style={styles.summaryText}>
            Last updated April 23, 2026. These terms apply to both mobile and bay
            booking experiences in the app.
          </Text>
        </View>

        {TERMS_SECTIONS.map((section, index) => (
          <View key={section.title} style={styles.sectionCard}>
            <View style={styles.sectionIndex}>
              <Text style={styles.sectionIndexText}>{index + 1}</Text>
            </View>
            <View style={styles.sectionBodyWrap}>
              <Text style={styles.sectionTitle}>{section.title}</Text>
              <Text style={styles.sectionBody}>{section.body}</Text>
            </View>
          </View>
        ))}

        <View style={styles.footerNote}>
          <Ionicons
            name={scrolledToBottom ? "checkmark-circle" : "chevron-down-circle-outline"}
            size={18}
            color={scrolledToBottom ? "#000000" : "#FFD700"}
          />
          <Text style={styles.footerNoteText}>
            {scrolledToBottom
              ? "Ready to accept and continue."
              : "Keep scrolling to review the full agreement."}
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.checkboxRow}
          activeOpacity={0.85}
          onPress={() => scrolledToBottom && setAccepted((value) => !value)}
        >
          <View
            style={[
              styles.checkbox,
              !scrolledToBottom && styles.checkboxDisabled,
              accepted && styles.checkboxChecked,
            ]}
          >
            {accepted && <Ionicons name="checkmark" size={15} color="#FFFFFF" />}
          </View>
          <Text
            style={[
              styles.checkboxText,
              !scrolledToBottom && styles.checkboxTextDisabled,
            ]}
          >
            I have read and agree to the terms, privacy expectations, and booking
            conditions.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.primaryButton,
            (!accepted || !scrolledToBottom || isSaving) &&
              styles.primaryButtonDisabled,
          ]}
          activeOpacity={0.9}
          onPress={handleContinue}
          disabled={!accepted || !scrolledToBottom || isSaving}
        >
          {isSaving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Text style={styles.primaryButtonText}>Accept and continue</Text>
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  headerMeta: {
    color: "#6B7280",
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  hero: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 16,
  },
  heroTitle: {
    color: "#000000",
    fontSize: 29,
    fontWeight: "800",
    lineHeight: 35,
    marginBottom: 10,
  },
  heroSubtitle: {
    color: "#6B7280",
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 18,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: "#000000",
    overflow: "hidden",
    marginBottom: 8,
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: "#000000",
  },
  progressText: {
    color: "#4B5563",
    fontSize: 13,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 24,
    gap: 14,
  },
  summaryCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#000000",
    padding: 16,
  },
  summaryText: {
    flex: 1,
    color: "#4B5563",
    fontSize: 13,
    lineHeight: 20,
  },
  sectionCard: {
    flexDirection: "row",
    gap: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#000000",
    padding: 18,
  },
  sectionIndex: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  sectionIndexText: {
    color: "#276EF1",
    fontSize: 13,
    fontWeight: "800",
  },
  sectionBodyWrap: {
    flex: 1,
  },
  sectionTitle: {
    color: "#000000",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 6,
  },
  sectionBody: {
    color: "#6B7280",
    fontSize: 14,
    lineHeight: 21,
  },
  footerNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#000000",
    padding: 14,
  },
  footerNoteText: {
    flex: 1,
    color: "#4B5563",
    fontSize: 13,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 24,
    gap: 14,
    backgroundColor: "#FFFFFF",
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  checkboxDisabled: {
    borderColor: "#000000",
    backgroundColor: "#FFFFFF",
  },
  checkboxChecked: {
    backgroundColor: "#000000",
    borderColor: "#FFD700",
  },
  checkboxText: {
    flex: 1,
    color: "#000000",
    fontSize: 14,
    lineHeight: 21,
  },
  checkboxTextDisabled: {
    color: "#6B7280",
  },
  primaryButton: {
    height: 56,
    borderRadius: 18,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
  },
  primaryButtonDisabled: {
    opacity: 0.45,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
});
