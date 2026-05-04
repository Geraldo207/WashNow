import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import CustomerBottomNav from "../components/CustomerBottomNav";

const COLORS = {
  background: "#FFFFFF",
  text: "#000000",
  muted: "#6B7280",
  border: "#E5E7EB",
  soft: "#F5F5F5",
  black: "#000000",
  white: "#FFFFFF",
};

type Offer = {
  id: string;
  badge: string;
  title: string;
  description: string;
  expires: string;
  code: string;
  icon: keyof typeof Ionicons.glyphMap;
  bookingType?: "mobile" | "bay";
};

type BayDeal = {
  id: string;
  name: string;
  location: string;
  rating: string;
  distance: string;
  badge: string;
  code: string;
};

const ACTIVE_OFFERS: Offer[] = [
  {
    id: "today20",
    badge: "GHC 20 OFF",
    title: "GHC 20 off your next wash",
    description: "Minimum spend GHC 60",
    expires: "Expires in 2 days",
    code: "WASH20",
    icon: "pricetag-outline",
  },
  {
    id: "tyre",
    badge: "FREE ADD-ON",
    title: "Free tyre shine",
    description: "On all Standard Washes",
    expires: "Expires in 5 days",
    code: "TYRESHINE",
    icon: "sparkles-outline",
  },
  {
    id: "bay10",
    badge: "10% OFF",
    title: "10% off Bay Wash",
    description: "At selected partner bays",
    expires: "Expires in 7 days",
    code: "BAY10",
    icon: "business-outline",
    bookingType: "bay",
  },
];

const BAY_DEALS: BayDeal[] = [
  {
    id: "washcom",
    name: "WashCom House",
    location: "East Legon, Near A&C Mall",
    rating: "4.7 (128 reviews)",
    distance: "1.2 km away",
    badge: "GHC 10 OFF",
    code: "WASHCOM10",
  },
  {
    id: "sparkle",
    name: "Sparkle Bay",
    location: "Spintex Road",
    rating: "4.5 (96 reviews)",
    distance: "2.3 km away",
    badge: "GHC 15 OFF",
    code: "SPARKLE15",
  },
];

const EXPIRING_SOON: Offer = {
  id: "weekend",
  badge: "GHC 15 OFF",
  title: "Weekend Special",
  description: "GHC 15 off on Deluxe Wash",
  expires: "Ends in 12 hours",
  code: "WEEKEND15",
  icon: "timer-outline",
};

export default function OffersScreen() {
  const [promoCode, setPromoCode] = useState("");

  const handleOfferPress = (code: string, bookingType: "mobile" | "bay" = "mobile") => {
    router.push({
      pathname: bookingType === "bay" ? "/baybookings" : "/mobilebookings",
      params: { promoCode: code },
    });
  };

  const applyManualPromo = () => {
    const code = promoCode.trim();
    if (!code) return;
    handleOfferPress(code);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>Offers</Text>
            <Text style={styles.subtitle}>Save more on every wash</Text>
          </View>
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={() => router.push("/mobilebookings")}
            activeOpacity={0.78}
          >
            <Ionicons name="pricetag-outline" size={24} color={COLORS.black} />
          </TouchableOpacity>
        </View>

        <SectionHeader title="Active Offers" />
        <View style={styles.stack}>
          {ACTIVE_OFFERS.map((offer) => (
            <OfferCard
              key={offer.id}
              offer={offer}
              onPress={() => handleOfferPress(offer.code, offer.bookingType)}
            />
          ))}
        </View>

        <Text style={styles.sectionTitleStandalone}>Have a promo code?</Text>
        <View style={styles.promoRow}>
          <Ionicons name="pricetag-outline" size={24} color={COLORS.black} />
          <TextInput
            style={styles.promoInput}
            value={promoCode}
            onChangeText={setPromoCode}
            placeholder="Enter promo code"
            placeholderTextColor="#8A8F98"
            autoCapitalize="characters"
            returnKeyType="done"
            onSubmitEditing={applyManualPromo}
          />
          <TouchableOpacity
            style={styles.applyButton}
            onPress={applyManualPromo}
            activeOpacity={0.82}
          >
            <Text style={styles.applyButtonText}>Apply</Text>
          </TouchableOpacity>
        </View>

        <SectionHeader title="Nearby Bay Deals" />
        <View style={styles.stack}>
          {BAY_DEALS.map((deal) => (
            <TouchableOpacity
              key={deal.id}
              style={styles.bayDealCard}
              onPress={() => handleOfferPress(deal.code, "bay")}
              activeOpacity={0.84}
            >
              <View style={styles.bayIconWrap}>
                <Ionicons name="business-outline" size={28} color={COLORS.white} />
              </View>
              <View style={styles.bayCopy}>
                <Text style={styles.bayName} numberOfLines={1}>
                  {deal.name}
                </Text>
                <View style={styles.metaRow}>
                  <Ionicons name="location-outline" size={15} color={COLORS.black} />
                  <Text style={styles.bayMeta} numberOfLines={1}>
                    {deal.location}
                  </Text>
                </View>
                <View style={styles.metaRow}>
                  <Ionicons name="star-outline" size={15} color={COLORS.black} />
                  <Text style={styles.bayMeta} numberOfLines={1}>
                    {deal.rating}
                  </Text>
                </View>
              </View>
              <View style={styles.bayRight}>
                <Text style={styles.lightBadge}>{deal.badge}</Text>
                <Text style={styles.distanceText}>{deal.distance}</Text>
              </View>
              <Ionicons name="chevron-forward" size={22} color={COLORS.black} />
            </TouchableOpacity>
          ))}
        </View>

        <SectionHeader title="Expiring Soon" />
        <OfferCard
          offer={EXPIRING_SOON}
          compact
          onPress={() => handleOfferPress(EXPIRING_SOON.code)}
        />
      </ScrollView>

      <CustomerBottomNav activeTab="offers" />
    </View>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <TouchableOpacity style={styles.viewAllButton} activeOpacity={0.7}>
        <Text style={styles.viewAllText}>View all</Text>
        <Ionicons name="chevron-forward" size={20} color={COLORS.black} />
      </TouchableOpacity>
    </View>
  );
}

function OfferCard({
  offer,
  compact = false,
  onPress,
}: {
  offer: Offer;
  compact?: boolean;
  onPress: () => void;
}) {
  return (
    <View style={[styles.offerCard, compact && styles.offerCardCompact]}>
      <View style={[styles.offerIcon, compact && styles.offerIconCompact]}>
        <Ionicons
          name={offer.icon}
          size={compact ? 26 : 30}
          color={COLORS.white}
        />
      </View>
      <View style={styles.offerCopy}>
        {!compact && <Text style={styles.offerBadge}>{offer.badge}</Text>}
        <Text style={styles.offerTitle} numberOfLines={1}>
          {offer.title}
        </Text>
        <Text style={styles.offerDescription} numberOfLines={1}>
          {offer.description}
        </Text>
        <View style={styles.expiresRow}>
          <Ionicons name="time-outline" size={15} color={COLORS.black} />
          <Text style={styles.expiresText} numberOfLines={1}>
            {offer.expires}
          </Text>
        </View>
      </View>
      <TouchableOpacity style={styles.useButton} onPress={onPress} activeOpacity={0.82}>
        <Text style={styles.useButtonText}>Use Now</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 132,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: COLORS.text,
    fontSize: 32,
    fontWeight: "900",
    lineHeight: 38,
  },
  subtitle: {
    marginTop: 4,
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 19,
  },
  headerIconButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionHeader: {
    marginTop: 2,
    marginBottom: 9,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: "800",
    lineHeight: 24,
  },
  sectionTitleStandalone: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: "800",
    lineHeight: 24,
    marginTop: 24,
    marginBottom: 9,
  },
  viewAllButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  viewAllText: {
    color: "#4B5563",
    fontSize: 14,
    fontWeight: "500",
  },
  stack: {
    gap: 8,
  },
  offerCard: {
    minHeight: 78,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  offerCardCompact: {
    minHeight: 76,
  },
  offerIcon: {
    width: 46,
    height: 46,
    borderRadius: 10,
    backgroundColor: COLORS.black,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  offerIconCompact: {
    width: 44,
    height: 44,
  },
  offerCopy: {
    flex: 1,
    minWidth: 0,
  },
  offerBadge: {
    alignSelf: "flex-start",
    overflow: "hidden",
    borderRadius: 7,
    backgroundColor: COLORS.black,
    color: COLORS.white,
    fontSize: 10,
    fontWeight: "800",
    lineHeight: 17,
    paddingHorizontal: 8,
    marginBottom: 3,
  },
  offerTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 19,
  },
  offerDescription: {
    color: "#4B5563",
    fontSize: 12,
    lineHeight: 16,
    marginTop: 1,
  },
  expiresRow: {
    marginTop: 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  expiresText: {
    flex: 1,
    color: "#4B5563",
    fontSize: 12,
    lineHeight: 16,
  },
  useButton: {
    minWidth: 74,
    height: 36,
    borderRadius: 9,
    backgroundColor: COLORS.black,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    marginLeft: 8,
  },
  useButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "800",
  },
  promoRow: {
    minHeight: 54,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 24,
  },
  promoInput: {
    flex: 1,
    minWidth: 0,
    color: COLORS.text,
    fontSize: 14,
    paddingVertical: 8,
  },
  applyButton: {
    height: 36,
    minWidth: 70,
    borderRadius: 9,
    backgroundColor: COLORS.black,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  applyButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "800",
  },
  bayDealCard: {
    minHeight: 74,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  bayIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.black,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  bayCopy: {
    flex: 1,
    minWidth: 0,
  },
  bayName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 19,
    marginBottom: 1,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
  },
  bayMeta: {
    flex: 1,
    color: "#4B5563",
    fontSize: 12,
    lineHeight: 16,
  },
  bayRight: {
    alignItems: "flex-end",
    justifyContent: "center",
    minWidth: 72,
    marginLeft: 6,
  },
  lightBadge: {
    overflow: "hidden",
    borderRadius: 8,
    backgroundColor: COLORS.soft,
    color: COLORS.text,
    fontSize: 10,
    fontWeight: "800",
    lineHeight: 20,
    paddingHorizontal: 8,
    marginBottom: 4,
  },
  distanceText: {
    color: "#4B5563",
    fontSize: 12,
    lineHeight: 16,
  },
});
