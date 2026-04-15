import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
    Dimensions,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

const { width } = Dimensions.get("window");

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Reward {
  id: string;
  title: string;
  points: number;
  description: string;
  icon: string;
  category: "discount" | "freebie" | "upgrade" | "special";
}

// ---------------------------------------------------------------------------
// Mock Data
// ---------------------------------------------------------------------------

const REWARDS_CATALOG: Reward[] = [
  {
    id: "1",
    title: "₵10 Off Any Wash",
    points: 500,
    description: "Valid for 30 days",
    icon: "💵",
    category: "discount",
  },
  {
    id: "2",
    title: "Free Basic Wash",
    points: 800,
    description: "Mobile or Bay",
    icon: "🚗",
    category: "freebie",
  },
  {
    id: "3",
    title: "Premium Upgrade",
    points: 1000,
    description: "Upgrade to Premium for free",
    icon: "⭐",
    category: "upgrade",
  },
  {
    id: "4",
    title: "₵20 Off Premium",
    points: 1200,
    description: "Valid for 60 days",
    icon: "💎",
    category: "discount",
  },
  {
    id: "5",
    title: "Free Deluxe Detail",
    points: 2500,
    description: "Complete detail service",
    icon: "✨",
    category: "freebie",
  },
  {
    id: "6",
    title: "Month of Free Washes",
    points: 5000,
    description: "4 washes per month",
    icon: "🎉",
    category: "special",
  },
];

const EARN_ACTIONS = [
  { action: "Complete a wash", points: "+50 pts", icon: "flash" },
  { action: "Refer a friend", points: "+200 pts", icon: "people" },
  { action: "Leave a review", points: "+25 pts", icon: "star" },
  { action: "Monthly bonus", points: "+100 pts", icon: "trophy" },
  { action: "Complete 5 washes/month", points: "+150 pts", icon: "target" },
] as const;

const TIER_BENEFITS = {
  Silver: {
    color: "#C0C0C0",
    benefits: ["Earn 1x points", "Standard rewards", "Basic support"],
    minPoints: 0,
  },
  Gold: {
    color: "#FFD700",
    benefits: [
      "Earn 1.5x points",
      "Priority rewards",
      "Premium support",
      "Exclusive offers",
    ],
    minPoints: 1000,
  },
  Platinum: {
    color: "#E5E4E2",
    benefits: [
      "Earn 2x points",
      "VIP rewards",
      "24/7 priority support",
      "First access",
      "Special gifts",
    ],
    minPoints: 5000,
  },
};

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function RewardsScreen() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  // Mock user data
  const userPoints = 1250;
  const userTier = "Gold" as keyof typeof TIER_BENEFITS;
  const userName = "Kofi";

  // Calculate progress
  const currentTierData = TIER_BENEFITS[userTier];
  const nextTier =
    userTier === "Silver" ? "Gold" : userTier === "Gold" ? "Platinum" : null;
  const nextTierMinPoints = nextTier ? TIER_BENEFITS[nextTier].minPoints : 0;
  const progressToNextTier = nextTier
    ? ((userPoints - currentTierData.minPoints) /
        (nextTierMinPoints - currentTierData.minPoints)) *
      100
    : 100;
  const pointsToNextTier = nextTier ? nextTierMinPoints - userPoints : 0;
  const pointsToNextReward = 250;
  const rewardProgress = (userPoints % 500) / 500;

  // Filter rewards
  const filteredRewards =
    selectedCategory === "all"
      ? REWARDS_CATALOG
      : REWARDS_CATALOG.filter((r) => r.category === selectedCategory);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Rewards</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Points Card */}
        <Animated.View
          entering={FadeInDown.duration(400).delay(0)}
          style={styles.heroCard}
        >
          {/* Background decorations */}
          <View style={styles.heroDecor1} />
          <View style={styles.heroDecor2} />

          <View style={styles.heroContent}>
            {/* User Info */}
            <View style={styles.userRow}>
              <View style={styles.avatarCircle}>
                <Ionicons name="trophy" size={32} color="#ffffff" />
              </View>
              <View>
                <Text style={styles.heroGreeting}>Hey {userName}! 👋</Text>
                <Text style={styles.heroTier}>{userTier} Tier Member</Text>
              </View>
            </View>

            {/* Points Balance */}
            <View style={styles.pointsCard}>
              <View style={styles.pointsRow}>
                <Text style={styles.pointsValue}>{userPoints}</Text>
                <Text style={styles.pointsLabel}>Points</Text>
              </View>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${rewardProgress * 100}%` },
                  ]}
                />
              </View>
              <Text style={styles.progressText}>
                {pointsToNextReward} points to next reward
              </Text>
            </View>

            {/* Tier Progress */}
            {nextTier && (
              <View style={styles.tierProgressCard}>
                <View style={styles.tierProgressRow}>
                  <Text style={styles.tierProgressLabel}>
                    Progress to {nextTier}
                  </Text>
                  <Text style={styles.tierProgressPoints}>
                    {pointsToNextTier} pts needed
                  </Text>
                </View>
                <View style={styles.progressBar}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.min(progressToNextTier, 100)}%` },
                    ]}
                  />
                </View>
              </View>
            )}
          </View>
        </Animated.View>

        {/* Tier Benefits */}
        <Animated.View
          entering={FadeInDown.duration(400).delay(100)}
          style={styles.section}
        >
          <View style={styles.sectionHeader}>
            <Ionicons name="trophy" size={20} color="#FFD700" />
            <Text style={styles.sectionTitle}>
              Your {userTier} Tier Benefits
            </Text>
          </View>
          <View style={styles.benefitsList}>
            {currentTierData.benefits.map((benefit, i) => (
              <View key={i} style={styles.benefitRow}>
                <View style={styles.benefitDot} />
                <Text style={styles.benefitText}>{benefit}</Text>
              </View>
            ))}
          </View>
        </Animated.View>

        {/* How to Earn */}
        <Animated.View
          entering={FadeInDown.duration(400).delay(200)}
          style={styles.section}
        >
          <View style={styles.sectionHeader}>
            <Ionicons name="trending-up" size={20} color="#0099FF" />
            <Text style={styles.sectionTitle}>How to Earn Points</Text>
          </View>
          <View style={styles.earnList}>
            {EARN_ACTIONS.map((item, i) => (
              <View key={i} style={styles.earnItem}>
                <View style={styles.earnLeft}>
                  <Ionicons name={item.icon as any} size={20} color="#0099FF" />
                  <Text style={styles.earnAction}>{item.action}</Text>
                </View>
                <Text style={styles.earnPoints}>{item.points}</Text>
              </View>
            ))}
          </View>
        </Animated.View>

        {/* Referral Card */}
        <Animated.View
          entering={FadeInDown.duration(400).delay(300)}
          style={styles.referralCard}
        >
          <View style={styles.referralDecor} />
          <View style={styles.referralContent}>
            <View style={styles.referralIconCircle}>
              <Ionicons name="people" size={24} color="#ffffff" />
            </View>
            <View style={styles.referralText}>
              <Text style={styles.referralTitle}>Refer & Earn</Text>
              <Text style={styles.referralDescription}>
                Invite friends and get{" "}
                <Text style={styles.referralBold}>200 points</Text> for each
                referral!
              </Text>
              <TouchableOpacity
                style={styles.referralButton}
                activeOpacity={0.8}
              >
                <Text style={styles.referralButtonText}>
                  Share Referral Code
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>

        {/* Rewards Catalog */}
        <Animated.View
          entering={FadeInDown.duration(400).delay(400)}
          style={styles.catalogSection}
        >
          <View style={styles.sectionHeader}>
            <Ionicons name="gift" size={20} color="#0099FF" />
            <Text style={styles.sectionTitle}>Available Rewards</Text>
          </View>

          {/* Category Filter */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScroll}
          >
            {[
              { id: "all", label: "All" },
              { id: "discount", label: "Discounts" },
              { id: "freebie", label: "Freebies" },
              { id: "upgrade", label: "Upgrades" },
              { id: "special", label: "Special" },
            ].map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.filterButton,
                  selectedCategory === cat.id && styles.filterButtonActive,
                ]}
                onPress={() => setSelectedCategory(cat.id)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.filterButtonText,
                    selectedCategory === cat.id &&
                      styles.filterButtonTextActive,
                  ]}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Rewards List */}
          <View style={styles.rewardsList}>
            {filteredRewards.map((reward) => {
              const canRedeem = userPoints >= reward.points;
              return (
                <TouchableOpacity
                  key={reward.id}
                  style={[
                    styles.rewardCard,
                    canRedeem
                      ? styles.rewardCardActive
                      : styles.rewardCardDisabled,
                  ]}
                  disabled={!canRedeem}
                  activeOpacity={0.8}
                >
                  <View style={styles.rewardContent}>
                    <Text style={styles.rewardIcon}>{reward.icon}</Text>
                    <View style={styles.rewardDetails}>
                      <Text style={styles.rewardTitle}>{reward.title}</Text>
                      <Text style={styles.rewardDescription}>
                        {reward.description}
                      </Text>
                      <View style={styles.rewardFooter}>
                        <View style={styles.rewardPoints}>
                          <Ionicons name="star" size={16} color="#FFD700" />
                          <Text
                            style={[
                              styles.rewardPointsText,
                              canRedeem
                                ? styles.rewardPointsActive
                                : styles.rewardPointsDisabled,
                            ]}
                          >
                            {reward.points} points
                          </Text>
                        </View>
                        {canRedeem && (
                          <Ionicons
                            name="chevron-forward"
                            size={20}
                            color="#0099FF"
                          />
                        )}
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>

        {/* Tier Comparison */}
        <Animated.View
          entering={FadeInDown.duration(400).delay(500)}
          style={styles.section}
        >
          <Text style={styles.sectionTitle}>All Tier Benefits</Text>
          <View style={styles.tiersList}>
            {Object.entries(TIER_BENEFITS).map(([tier, data]) => (
              <View
                key={tier}
                style={[
                  styles.tierCard,
                  tier === userTier && styles.tierCardCurrent,
                ]}
              >
                <View style={styles.tierHeader}>
                  <Ionicons name="trophy" size={20} color={data.color} />
                  <Text style={styles.tierName}>{tier}</Text>
                  {tier === userTier && (
                    <View style={styles.currentBadge}>
                      <Text style={styles.currentBadgeText}>Current</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.tierMinPoints}>
                  {data.minPoints === 0
                    ? "Starting tier"
                    : `Requires ${data.minPoints}+ points`}
                </Text>
                <View style={styles.tierBenefits}>
                  {data.benefits.map((benefit, i) => (
                    <View key={i} style={styles.tierBenefitRow}>
                      <View style={styles.tierBenefitDot} />
                      <Text style={styles.tierBenefitText}>{benefit}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>
        </Animated.View>
      </ScrollView>
    </View>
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
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 16,
    backgroundColor: "rgba(0,0,0,0.8)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.1)",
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
    fontSize: 20,
    fontWeight: "700",
    color: "#ffffff",
  },
  headerSpacer: {
    width: 40,
  },

  // Scroll
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },

  // Hero Card
  heroCard: {
    borderRadius: 24,
    backgroundColor: "#FFD700",
    padding: 24,
    marginBottom: 24,
    overflow: "hidden",
    position: "relative",
  },
  heroDecor1: {
    position: "absolute",
    top: -80,
    right: -80,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  heroDecor2: {
    position: "absolute",
    bottom: -64,
    left: -64,
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  heroContent: {
    zIndex: 10,
  },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroGreeting: {
    fontSize: 24,
    fontWeight: "700",
    color: "#ffffff",
  },
  heroTier: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
  },

  // Points Card
  pointsCard: {
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  pointsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  pointsValue: {
    fontSize: 36,
    fontWeight: "700",
    color: "#ffffff",
  },
  pointsLabel: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
  },
  progressBar: {
    height: 8,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 8,
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#ffffff",
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    color: "rgba(255,255,255,0.8)",
  },

  // Tier Progress
  tierProgressCard: {
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 16,
    padding: 16,
  },
  tierProgressRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  tierProgressLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#ffffff",
  },
  tierProgressPoints: {
    fontSize: 14,
    color: "#ffffff",
  },

  // Section
  section: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    padding: 24,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
  },

  // Benefits
  benefitsList: {
    gap: 8,
  },
  benefitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  benefitDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#FFD700",
  },
  benefitText: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
  },

  // Earn Actions
  earnList: {
    gap: 8,
  },
  earnItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    padding: 16,
  },
  earnLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  earnAction: {
    fontSize: 14,
    color: "#ffffff",
  },
  earnPoints: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0099FF",
  },

  // Referral Card
  referralCard: {
    borderRadius: 24,
    backgroundColor: "#0099FF",
    padding: 24,
    marginBottom: 24,
    overflow: "hidden",
    position: "relative",
  },
  referralDecor: {
    position: "absolute",
    top: -64,
    right: -64,
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  referralContent: {
    flexDirection: "row",
    gap: 12,
    zIndex: 10,
  },
  referralIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  referralText: {
    flex: 1,
  },
  referralTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 4,
  },
  referralDescription: {
    fontSize: 14,
    color: "rgba(255,255,255,0.9)",
    marginBottom: 16,
  },
  referralBold: {
    fontWeight: "700",
  },
  referralButton: {
    backgroundColor: "#ffffff",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignSelf: "flex-start",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  referralButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0099FF",
  },

  // Catalog
  catalogSection: {
    marginBottom: 24,
  },
  filterScroll: {
    gap: 8,
    paddingBottom: 16,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  filterButtonActive: {
    backgroundColor: "#0099FF",
    borderColor: "#0099FF",
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "rgba(255,255,255,0.6)",
  },
  filterButtonTextActive: {
    color: "#ffffff",
  },

  // Rewards List
  rewardsList: {
    gap: 12,
  },
  rewardCard: {
    borderRadius: 16,
    padding: 16,
  },
  rewardCardActive: {
    backgroundColor: "rgba(255,255,255,0.1)",
    borderWidth: 2,
    borderColor: "#0099FF",
  },
  rewardCardDisabled: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    opacity: 0.5,
  },
  rewardContent: {
    flexDirection: "row",
    gap: 12,
  },
  rewardIcon: {
    fontSize: 32,
  },
  rewardDetails: {
    flex: 1,
  },
  rewardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 4,
  },
  rewardDescription: {
    fontSize: 14,
    color: "rgba(255,255,255,0.6)",
    marginBottom: 8,
  },
  rewardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rewardPoints: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  rewardPointsText: {
    fontSize: 14,
    fontWeight: "700",
  },
  rewardPointsActive: {
    color: "#0099FF",
  },
  rewardPointsDisabled: {
    color: "rgba(255,255,255,0.4)",
  },

  // Tiers List
  tiersList: {
    gap: 16,
  },
  tierCard: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    padding: 16,
  },
  tierCardCurrent: {
    backgroundColor: "rgba(255,215,0,0.2)",
    borderWidth: 2,
    borderColor: "rgba(255,215,0,0.5)",
  },
  tierHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  tierName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
  },
  currentBadge: {
    backgroundColor: "#FFD700",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  currentBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#000000",
  },
  tierMinPoints: {
    fontSize: 12,
    color: "rgba(255,255,255,0.6)",
    marginBottom: 8,
  },
  tierBenefits: {
    gap: 4,
  },
  tierBenefitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  tierBenefitDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.4)",
  },
  tierBenefitText: {
    fontSize: 12,
    color: "rgba(255,255,255,0.7)",
  },
});
