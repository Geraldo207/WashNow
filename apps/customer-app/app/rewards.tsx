import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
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

import { getCurrentUserData } from "../services/firestore/users";

interface Reward {
  id: string;
  title: string;
  points: number;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
}

const REWARDS_CATALOG: Reward[] = [
  {
    id: "discount10",
    title: "10% OFF",
    points: 100,
    description: "Any wash",
    icon: "pricetag-outline",
  },
  {
    id: "basic",
    title: "Free Basic Wash",
    points: 300,
    description: "Anytime",
    icon: "car-sport-outline",
  },
  {
    id: "premium",
    title: "Free Premium Wash",
    points: 700,
    description: "Anytime",
    icon: "sparkles-outline",
  },
  {
    id: "cash20",
    title: "GHC 20 OFF",
    points: 450,
    description: "Any wash",
    icon: "gift-outline",
  },
];

const EARN_ACTIONS = [
  {
    title: "Complete a wash",
    subtitle: "Earn points for every wash",
    points: "+20 pts",
    icon: "car-sport-outline" as const,
  },
  {
    title: "Leave a review",
    subtitle: "Share your experience",
    points: "+10 pts",
    icon: "star-outline" as const,
  },
  {
    title: "Refer a friend",
    subtitle: "When they complete a wash",
    points: "+50 pts",
    icon: "person-add-outline" as const,
  },
];

const TIER_GOALS = {
  Silver: 0,
  Gold: 500,
  Platinum: 1500,
};

const COLORS = {
  text: "#000000",
  muted: "#6B7280",
  border: "#E5E7EB",
  soft: "#F3F4F6",
  white: "#FFFFFF",
  black: "#000000",
  gold: "#F2C75C",
};

export default function RewardsScreen() {
  const [loading, setLoading] = useState(true);
  const [points, setPoints] = useState(0);
  const [tier, setTier] = useState<"Silver" | "Gold" | "Platinum">("Silver");

  useEffect(() => {
    const loadRewards = async () => {
      try {
        const data = await getCurrentUserData();
        if (data) {
          setPoints(data.rewardsPoints || 0);
          setTier(data.rewardsTier || "Silver");
        }
      } finally {
        setLoading(false);
      }
    };

    loadRewards();
  }, []);

  const nextTier = tier === "Silver" ? "Gold" : tier === "Gold" ? "Platinum" : null;
  const currentTierMinimum = TIER_GOALS[tier];
  const nextTierMinimum = nextTier ? TIER_GOALS[nextTier] : TIER_GOALS.Platinum;
  const pointsToNext = nextTier ? Math.max(nextTierMinimum - points, 0) : 0;
  const progressToNextTier = nextTier
    ? ((points - currentTierMinimum) / (nextTierMinimum - currentTierMinimum)) * 100
    : 100;
  const progressWidth = `${Math.max(0, Math.min(progressToNextTier, 100))}%`;

  const handleRedeem = (reward: Reward) => {
    if (points < reward.points) {
      Alert.alert(
        "Not enough points yet",
        `You need ${reward.points - points} more points to redeem this reward.`,
      );
      return;
    }

    Alert.alert(
      "Reward ready",
      `${reward.title} can be connected to a redemption flow next.`,
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={COLORS.black} />
        <Text style={styles.loadingText}>Loading rewards...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => router.back()}
            activeOpacity={0.75}
          >
            <Ionicons name="chevron-back" size={28} color={COLORS.black} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Rewards</Text>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() =>
              Alert.alert(
                "Rewards",
                "Earn points from bookings and redeem them for future wash perks.",
              )
            }
            activeOpacity={0.75}
          >
            <Ionicons name="information-circle-outline" size={28} color={COLORS.black} />
          </TouchableOpacity>
        </View>

        <LinearGradient
          colors={["#242424", "#000000"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.tierCard}
        >
          <View style={styles.tierLeft}>
            <View style={styles.tierTitleRow}>
              <Ionicons name="star" size={18} color={COLORS.white} />
              <Text style={styles.tierTitle}>{tier} Tier</Text>
            </View>
            <Text style={styles.youHave}>You have</Text>
            <Text style={styles.pointsValue}>{points}</Text>
            <Text style={styles.pointsLabel}>points</Text>
          </View>

          <View style={styles.tierDivider} />

          <View style={styles.tierRight}>
            <Text style={styles.nextTierLead}>
              {nextTier ? `${pointsToNext} points to reach` : "Top tier reached"}
            </Text>
            <View style={styles.goldRow}>
              <Text style={styles.goldText}>{nextTier || tier} Tier</Text>
              <View style={styles.goldIcon}>
                <Ionicons name="star" size={14} color={COLORS.gold} />
              </View>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: progressWidth }]} />
            </View>
            <Text style={styles.progressText}>
              {points} / {nextTierMinimum}
            </Text>
          </View>
        </LinearGradient>

        <View style={styles.benefitsCard}>
          <Text style={styles.benefitsTitle}>Your benefits</Text>
          <View style={styles.benefitsRow}>
            <Benefit icon="percent-outline" label="Exclusive discounts" />
            <View style={styles.verticalDivider} />
            <Benefit icon="gift-outline" label="Free wash rewards" />
            <View style={styles.verticalDivider} />
            <Benefit icon="diamond-outline" label="Priority bookings" />
          </View>
        </View>

        <Text style={styles.sectionTitle}>Ways to earn points</Text>
        <View style={styles.groupedCard}>
          {EARN_ACTIONS.map((item, index) => (
            <TouchableOpacity
              key={item.title}
              style={styles.earnRow}
              activeOpacity={0.75}
            >
              <View style={styles.smallIconWrap}>
                <Ionicons name={item.icon} size={20} color={COLORS.black} />
              </View>
              <View style={styles.rowText}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.rowSubtitle} numberOfLines={1}>
                  {item.subtitle}
                </Text>
              </View>
              <Text style={styles.rowPoints}>{item.points}</Text>
              <Ionicons name="chevron-forward" size={22} color={COLORS.black} />
              {index !== EARN_ACTIONS.length - 1 && <View style={styles.rowDivider} />}
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.titleRow}>
          <Text style={styles.sectionTitleNoMargin}>Available rewards</Text>
          <TouchableOpacity activeOpacity={0.7}>
            <Text style={styles.viewAllText}>View all</Text>
          </TouchableOpacity>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.rewardsCarousel}
        >
          {REWARDS_CATALOG.map((reward) => (
            <TouchableOpacity
              key={reward.id}
              style={styles.rewardCard}
              onPress={() => handleRedeem(reward)}
              activeOpacity={0.82}
            >
              <View style={styles.rewardIconBox}>
                <Ionicons name={reward.icon} size={23} color={COLORS.white} />
              </View>
              <Text style={styles.rewardTitle} numberOfLines={2}>
                {reward.title}
              </Text>
              <Text style={styles.rewardSubtitle} numberOfLines={1}>
                {reward.description}
              </Text>
              <Text style={styles.pointsPill}>{reward.points} pts</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.sectionTitle}>Your recent activity</Text>
        <TouchableOpacity style={styles.activityCard} activeOpacity={0.75}>
          <View style={styles.smallIconWrap}>
            <Ionicons name="car-sport-outline" size={20} color={COLORS.black} />
          </View>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle} numberOfLines={1}>
              Premium Car Wash
            </Text>
            <Text style={styles.rowSubtitle} numberOfLines={1}>
              Completed on 12 May, 2025
            </Text>
          </View>
          <Text style={styles.rowPoints}>+20 pts</Text>
          <Ionicons name="chevron-forward" size={22} color={COLORS.black} />
        </TouchableOpacity>
      </ScrollView>

      <RewardsBottomNav />
    </SafeAreaView>
  );
}

function Benefit({
  icon,
  label,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
}) {
  return (
    <View style={styles.benefitItem}>
      <View style={styles.benefitIcon}>
        <Ionicons name={icon} size={22} color={COLORS.black} />
      </View>
      <Text style={styles.benefitText} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

function RewardsBottomNav() {
  const items = [
    { label: "Home", icon: "home-outline" as const, route: "/homescreen" },
    { label: "Bookings", icon: "calendar-outline" as const, route: "/bookings" },
    { label: "Garage", icon: "car-sport-outline" as const, route: "/garage" },
    { label: "Rewards", icon: "star" as const, route: "/rewards" },
    { label: "Account", icon: "person-outline" as const, route: "/profile" },
  ];

  return (
    <View style={styles.bottomNav}>
      {items.map((item) => {
        const active = item.label === "Rewards";
        return (
          <TouchableOpacity
            key={item.label}
            style={styles.navItem}
            onPress={() => {
              if (!active) router.push(item.route);
            }}
            activeOpacity={0.75}
          >
            <View style={[styles.navIconWrap, active && styles.navIconActive]}>
              <Ionicons
                name={item.icon}
                size={active ? 19 : 26}
                color={active ? COLORS.white : "#6B7280"}
              />
            </View>
            <Text style={[styles.navLabel, active && styles.navLabelActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  loadingScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.white,
  },
  loadingText: {
    color: COLORS.muted,
    marginTop: 10,
    fontSize: 14,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 14,
    paddingBottom: 112,
  },
  header: {
    height: 48,
    marginHorizontal: 20,
    marginBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    color: COLORS.text,
    fontSize: 24,
    fontWeight: "800",
    marginLeft: 10,
  },
  tierCard: {
    height: 130,
    marginHorizontal: 20,
    borderRadius: 18,
    paddingHorizontal: 28,
    paddingVertical: 22,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
  },
  tierLeft: {
    flex: 1,
  },
  tierTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 18,
  },
  tierTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: "800",
  },
  youHave: {
    color: COLORS.white,
    fontSize: 16,
    lineHeight: 20,
  },
  pointsValue: {
    color: COLORS.white,
    fontSize: 46,
    fontWeight: "900",
    lineHeight: 50,
  },
  pointsLabel: {
    color: COLORS.white,
    fontSize: 16,
    lineHeight: 20,
  },
  tierDivider: {
    width: 1,
    height: 78,
    backgroundColor: "rgba(255,255,255,0.35)",
    marginHorizontal: 28,
  },
  tierRight: {
    flex: 1.16,
  },
  nextTierLead: {
    color: COLORS.white,
    fontSize: 16,
    lineHeight: 20,
    marginBottom: 5,
  },
  goldRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginBottom: 18,
  },
  goldText: {
    color: COLORS.gold,
    fontSize: 18,
    fontWeight: "800",
  },
  goldIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.24)",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: COLORS.white,
  },
  progressText: {
    marginTop: 7,
    color: "rgba(255,255,255,0.82)",
    fontSize: 16,
    lineHeight: 20,
  },
  benefitsCard: {
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    paddingHorizontal: 22,
    paddingVertical: 16,
  },
  benefitsTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 14,
  },
  benefitsRow: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
  },
  benefitItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  benefitIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  benefitText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 17,
  },
  verticalDivider: {
    width: 1,
    height: 44,
    backgroundColor: COLORS.border,
    marginHorizontal: 14,
  },
  sectionTitle: {
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 12,
    color: COLORS.text,
    fontSize: 20,
    fontWeight: "800",
    lineHeight: 24,
  },
  groupedCard: {
    marginHorizontal: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    overflow: "hidden",
  },
  earnRow: {
    height: 60,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
  },
  smallIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.soft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  rowTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 19,
  },
  rowSubtitle: {
    marginTop: 2,
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 17,
  },
  rowPoints: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: "800",
    marginLeft: 10,
    marginRight: 10,
  },
  rowDivider: {
    position: "absolute",
    left: 64,
    right: 14,
    bottom: 0,
    height: 1,
    backgroundColor: COLORS.border,
  },
  titleRow: {
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitleNoMargin: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: "800",
    lineHeight: 24,
  },
  viewAllText: {
    color: "#4B5563",
    fontSize: 16,
    lineHeight: 20,
  },
  rewardsCarousel: {
    paddingLeft: 20,
    paddingRight: 8,
  },
  rewardCard: {
    width: 148,
    height: 144,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    padding: 12,
    marginRight: 12,
  },
  rewardIconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.black,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 11,
  },
  rewardTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "800",
    lineHeight: 17,
    minHeight: 34,
  },
  rewardSubtitle: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 16,
    marginTop: 2,
  },
  pointsPill: {
    alignSelf: "flex-start",
    overflow: "hidden",
    marginTop: "auto",
    borderRadius: 11,
    backgroundColor: COLORS.soft,
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 25,
    paddingHorizontal: 10,
  },
  activityCard: {
    height: 60,
    marginHorizontal: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
  },
  bottomNav: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 86,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingBottom: 12,
    paddingHorizontal: 12,
  },
  navItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  navIconWrap: {
    width: 34,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  navIconActive: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.black,
  },
  navLabel: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 17,
  },
  navLabelActive: {
    color: COLORS.text,
    fontWeight: "800",
  },
});
