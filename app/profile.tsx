import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

// ---------------------------------------------------------------------------
// Mock Data
// ---------------------------------------------------------------------------

const MOCK_USER = {
  name: "Kofi Mensah",
  phone: "+233 24 412 3456",
  email: "kofi.mensah@gmail.com",
  rewardsPoints: 1250,
  rewardsTier: "Gold",
  vehicleCount: 3,
  paymentMethodsCount: 2,
  savedAddressesCount: 4,
};

const REWARDS_CATALOG = [
  {
    id: "1",
    title: "₵10 Off Any Wash",
    points: 500,
    description: "Valid for 30 days",
    icon: "💵",
  },
  {
    id: "2",
    title: "Free Basic Wash",
    points: 800,
    description: "Mobile or Bay",
    icon: "🚗",
  },
  {
    id: "3",
    title: "Premium Upgrade",
    points: 1000,
    description: "Upgrade to Premium for free",
    icon: "⭐",
  },
  {
    id: "4",
    title: "Month of Free Washes",
    points: 5000,
    description: "4 washes per month",
    icon: "🎉",
  },
];

// ---------------------------------------------------------------------------
// Rewards Modal Component
// ---------------------------------------------------------------------------

function RewardsModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const pointsToNextReward = 250;
  const progress = (MOCK_USER.rewardsPoints % 500) / 500;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          style={styles.modalContent}
          activeOpacity={1}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Close Button */}
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Ionicons name="close" size={24} color="#6b7280" />
          </TouchableOpacity>

          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={styles.modalHeaderContent}>
              <View style={styles.modalAward}>
                <Ionicons name="trophy" size={32} color="#ffffff" />
              </View>
              <View>
                <Text style={styles.modalTitle}>Rewards</Text>
                <Text style={styles.modalTier}>
                  {MOCK_USER.rewardsTier} Tier
                </Text>
              </View>
            </View>

            {/* Points Balance */}
            <View style={styles.modalPointsCard}>
              <View style={styles.modalPointsRow}>
                <Text style={styles.modalPointsValue}>
                  {MOCK_USER.rewardsPoints}
                </Text>
                <Text style={styles.modalPointsLabel}>Points</Text>
              </View>
              <View style={styles.modalProgressBar}>
                <View
                  style={[
                    styles.modalProgressFill,
                    { width: `${progress * 100}%` },
                  ]}
                />
              </View>
              <Text style={styles.modalProgressText}>
                {pointsToNextReward} points to next reward
              </Text>
            </View>
          </View>

          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* How to Earn */}
            <View style={styles.modalSection}>
              <View style={styles.modalSectionHeader}>
                <Ionicons name="trending-up" size={20} color="#0099FF" />
                <Text style={styles.modalSectionTitle}>How to Earn Points</Text>
              </View>
              <View style={styles.earnList}>
                {[
                  { action: "Complete a wash", points: "+50 pts" },
                  { action: "Refer a friend", points: "+200 pts" },
                  { action: "Leave a review", points: "+25 pts" },
                  { action: "Monthly bonus", points: "+100 pts" },
                ].map((item, i) => (
                  <View key={i} style={styles.earnItem}>
                    <Text style={styles.earnAction}>{item.action}</Text>
                    <Text style={styles.earnPoints}>{item.points}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Rewards Catalog */}
            <View style={styles.modalSection}>
              <View style={styles.modalSectionHeader}>
                <Ionicons name="gift" size={20} color="#0099FF" />
                <Text style={styles.modalSectionTitle}>Available Rewards</Text>
              </View>
              <View style={styles.catalogList}>
                {REWARDS_CATALOG.map((reward) => {
                  const canRedeem = MOCK_USER.rewardsPoints >= reward.points;
                  return (
                    <TouchableOpacity
                      key={reward.id}
                      style={[
                        styles.catalogItem,
                        canRedeem
                          ? styles.catalogItemActive
                          : styles.catalogItemDisabled,
                      ]}
                      disabled={!canRedeem}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.catalogIcon}>{reward.icon}</Text>
                      <View style={styles.catalogDetails}>
                        <Text style={styles.catalogTitle}>{reward.title}</Text>
                        <Text style={styles.catalogDescription}>
                          {reward.description}
                        </Text>
                        <View style={styles.catalogFooter}>
                          <Ionicons name="star" size={16} color="#FFD700" />
                          <Text
                            style={[
                              styles.catalogPoints,
                              canRedeem && styles.catalogPointsActive,
                            ]}
                          >
                            {reward.points} points
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Referral */}
            <View style={styles.referralCard}>
              <Ionicons name="people" size={24} color="#0099FF" />
              <View style={styles.referralText}>
                <Text style={styles.referralTitle}>Refer & Earn</Text>
                <Text style={styles.referralDescription}>
                  Invite friends and get 200 points for each referral!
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
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function ProfileScreen() {
  const [showRewardsModal, setShowRewardsModal] = useState(false);

  const menuSections = [
    {
      title: "Account",
      items: [
        {
          icon: "car",
          label: "My Garage",
          value: `${MOCK_USER.vehicleCount} Vehicles`,
          route: "/garage",
        },
        {
          icon: "card",
          label: "Payment Methods",
          value: `${MOCK_USER.paymentMethodsCount} Cards`,
          route: "/payments",
        },
        {
          icon: "location",
          label: "Saved Addresses",
          value: `${MOCK_USER.savedAddressesCount} Addresses`,
          route: "/addresses",
        },
      ],
    },
    {
      title: "Settings",
      items: [
        {
          icon: "notifications",
          label: "Notifications",
          route: "/settings/notifications",
        },
        {
          icon: "globe",
          label: "Language & Region",
          route: "/settings/language",
        },
        {
          icon: "shield",
          label: "Privacy & Security",
          route: "/settings/privacy",
        },
        { icon: "document-text", label: "Terms & Conditions", route: "/terms" },
      ],
    },
    {
      title: "Support",
      items: [
        { icon: "help-circle", label: "Help Center", route: "/help" },
        { icon: "call", label: "Contact Us", route: "/contact" },
        { icon: "alert-circle", label: "Report an Issue", route: "/report" },
      ],
    },
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>

        {/* User Info Card */}
        <Animated.View
          entering={FadeInDown.duration(400).delay(100)}
          style={styles.userCard}
        >
          <View style={styles.userCardBg} />
          <View style={styles.userCardBorder} />

          <View style={styles.userCardContent}>
            <View style={styles.userRow}>
              {/* Avatar */}
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {MOCK_USER.name.charAt(0)}
                </Text>
              </View>

              {/* Info */}
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{MOCK_USER.name}</Text>
                <Text style={styles.userPhone}>{MOCK_USER.phone}</Text>
                <Text style={styles.userEmail}>{MOCK_USER.email}</Text>
              </View>

              {/* Edit Button */}
              <TouchableOpacity style={styles.editButton} activeOpacity={0.7}>
                <Ionicons name="create" size={20} color="#0099FF" />
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>

        {/* Rewards Card */}
        <Animated.View entering={FadeInDown.duration(400).delay(200)}>
          <TouchableOpacity
            style={styles.rewardsCard}
            onPress={() => setShowRewardsModal(true)}
            activeOpacity={0.9}
          >
            <View style={styles.rewardsContent}>
              <View style={styles.rewardsLeft}>
                <View style={styles.rewardsIcon}>
                  <Ionicons name="trophy" size={24} color="#ffffff" />
                </View>
                <View>
                  <Text style={styles.rewardsPoints}>
                    {MOCK_USER.rewardsPoints} Points
                  </Text>
                  <Text style={styles.rewardsTier}>
                    {MOCK_USER.rewardsTier} Tier • 250 pts to next reward
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={24} color="#ffffff" />
            </View>
          </TouchableOpacity>
        </Animated.View>
      </View>

      {/* Menu Sections */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {menuSections.map((section, sectionIndex) => (
          <Animated.View
            key={section.title}
            entering={FadeInDown.duration(400).delay(300 + sectionIndex * 100)}
            style={styles.section}
          >
            <Text style={styles.sectionTitle}>{section.title}</Text>

            <View style={styles.menuCard}>
              {section.items.map((item, itemIndex) => (
                <TouchableOpacity
                  key={item.label}
                  style={[
                    styles.menuItem,
                    itemIndex !== section.items.length - 1 &&
                      styles.menuItemBorder,
                  ]}
                  activeOpacity={0.7}
                  onPress={() => item.route && router.push(item.route as any)}
                >
                  <View style={styles.menuItemLeft}>
                    <View style={styles.menuIcon}>
                      <Ionicons
                        name={item.icon as any}
                        size={20}
                        color="#0099FF"
                      />
                    </View>
                    <View>
                      <Text style={styles.menuLabel}>{item.label}</Text>
                      {"value" in item && (
                        <Text style={styles.menuValue}>{item.value}</Text>
                      )}
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
                </TouchableOpacity>
              ))}
            </View>
          </Animated.View>
        ))}

        {/* Logout Button */}
        <Animated.View entering={FadeInDown.duration(400).delay(600)}>
          <TouchableOpacity style={styles.logoutButton} activeOpacity={0.8}>
            <Ionicons name="log-out" size={20} color="#ef4444" />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>

      {/* Rewards Modal */}
      <RewardsModal
        visible={showRewardsModal}
        onClose={() => setShowRewardsModal(false)}
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },

  // Header
  header: {
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 24,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: "#000000",
    marginBottom: 24,
  },

  // User Card
  userCard: {
    position: "relative",
    borderRadius: 24,
    marginBottom: 24,
    overflow: "hidden",
  },
  userCardBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.8)",
  },
  userCardBorder: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: "#e5e7eb",
  },
  userCardContent: {
    padding: 24,
  },
  userRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 16,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#0099FF",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 28,
    fontWeight: "700",
    color: "#ffffff",
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000000",
    marginBottom: 4,
  },
  userPhone: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 2,
  },
  userEmail: {
    fontSize: 14,
    color: "#6b7280",
  },
  editButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,153,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },

  // Rewards Card
  rewardsCard: {
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "#FFD700",
  },
  rewardsContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 24,
  },
  rewardsLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  rewardsIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  rewardsPoints: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
  },
  rewardsTier: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
  },

  // Scroll
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },

  // Section
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6b7280",
    textTransform: "uppercase",
    marginBottom: 12,
  },

  // Menu Card
  menuCard: {
    backgroundColor: "rgba(255,255,255,0.8)",
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#e5e7eb",
    overflow: "hidden",
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  menuItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(0,153,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  menuLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000000",
  },
  menuValue: {
    fontSize: 14,
    color: "#6b7280",
    marginTop: 2,
  },

  // Logout
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "rgba(239,68,68,0.1)",
    borderWidth: 2,
    borderColor: "#ef4444",
    borderRadius: 16,
    padding: 16,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ef4444",
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  modalContent: {
    width: "100%",
    maxHeight: "90%",
    backgroundColor: "#ffffff",
    borderRadius: 24,
    overflow: "hidden",
  },
  closeButton: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },

  // Modal Header
  modalHeader: {
    backgroundColor: "#FFD700",
    padding: 24,
    paddingTop: 32,
  },
  modalHeaderContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  modalAward: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#ffffff",
  },
  modalTier: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
  },

  // Modal Points Card
  modalPointsCard: {
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 16,
    padding: 16,
  },
  modalPointsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  modalPointsValue: {
    fontSize: 32,
    fontWeight: "700",
    color: "#ffffff",
  },
  modalPointsLabel: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
  },
  modalProgressBar: {
    height: 8,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 8,
  },
  modalProgressFill: {
    height: "100%",
    backgroundColor: "#ffffff",
    borderRadius: 4,
  },
  modalProgressText: {
    fontSize: 12,
    color: "rgba(255,255,255,0.8)",
  },

  // Modal Scroll
  modalScroll: {
    flex: 1,
  },
  modalScrollContent: {
    padding: 24,
  },

  // Modal Section
  modalSection: {
    marginBottom: 24,
  },
  modalSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000000",
  },

  // Earn List
  earnList: {
    gap: 8,
  },
  earnItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#f9fafb",
    borderRadius: 12,
    padding: 12,
  },
  earnAction: {
    fontSize: 14,
    color: "#374151",
  },
  earnPoints: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0099FF",
  },

  // Catalog List
  catalogList: {
    gap: 12,
  },
  catalogItem: {
    flexDirection: "row",
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
  },
  catalogItemActive: {
    borderColor: "#0099FF",
    backgroundColor: "rgba(0,153,255,0.05)",
  },
  catalogItemDisabled: {
    borderColor: "#e5e7eb",
    backgroundColor: "#f9fafb",
    opacity: 0.5,
  },
  catalogIcon: {
    fontSize: 32,
    marginRight: 12,
  },
  catalogDetails: {
    flex: 1,
  },
  catalogTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000000",
    marginBottom: 4,
  },
  catalogDescription: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 8,
  },
  catalogFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  catalogPoints: {
    fontSize: 14,
    fontWeight: "700",
    color: "#6b7280",
  },
  catalogPointsActive: {
    color: "#0099FF",
  },

  // Referral
  referralCard: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: "rgba(0,153,255,0.1)",
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "rgba(0,153,255,0.3)",
    padding: 16,
  },
  referralText: {
    flex: 1,
  },
  referralTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000000",
    marginBottom: 4,
  },
  referralDescription: {
    fontSize: 14,
    color: "#374151",
    marginBottom: 12,
  },
  referralButton: {
    backgroundColor: "#0099FF",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  referralButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#ffffff",
  },
});
