import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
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
import CustomerBottomNav from "../components/CustomerBottomNav";
import { signOutUser } from "../services/auth";
import { getCurrentUserData } from "../services/firestore/users";

const fallbackProfile = {
  firstName: "WashNow",
  lastName: "Customer",
  phone: "+233 -- --- ----",
  email: "Add email to your profile",
  rewardsPoints: 0,
  rewardsTier: "Silver" as "Silver" | "Gold" | "Platinum",
  paymentMethods: 0,
};

type MenuItem = {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value: string;
  onPress: () => void;
  accessory?: string;
};

function ProfileMenuItem({
  item,
  showDivider = false,
}: {
  item: MenuItem;
  showDivider?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[styles.menuItem, showDivider && styles.menuItemBorder]}
      onPress={item.onPress}
      activeOpacity={0.82}
    >
      <View style={styles.menuLeft}>
        <View style={styles.menuIconWrap}>
          <Feather name={item.icon} size={20} color="#111827" />
        </View>
        <View style={styles.menuTextWrap}>
          <Text style={styles.menuLabel}>{item.label}</Text>
          <Text style={styles.menuValue}>{item.value}</Text>
        </View>
      </View>
      <View style={styles.menuRight}>
        {item.accessory && (
          <View style={styles.accessoryPill}>
            <Text style={styles.accessoryText}>{item.accessory}</Text>
          </View>
        )}
        <Feather name="chevron-right" size={18} color="#111827" />
      </View>
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(fallbackProfile);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await getCurrentUserData();
        if (data) {
          setProfile({
            firstName: data.firstName,
            lastName: data.lastName,
            phone: data.phone,
            email: data.email || fallbackProfile.email,
            rewardsPoints: data.rewardsPoints,
            rewardsTier: data.rewardsTier,
            paymentMethods: data.paymentMethods?.length || 0,
          });
        }
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const fullName = useMemo(
    () => `${profile.firstName} ${profile.lastName}`.trim(),
    [profile.firstName, profile.lastName],
  );

  const initials = useMemo(
    () =>
      `${profile.firstName?.charAt(0) || ""}${profile.lastName?.charAt(0) || ""}` ||
      "WN",
    [profile.firstName, profile.lastName],
  );

  const pointsToGold = Math.max(0, 200 - profile.rewardsPoints);
  const loyaltyProgress = Math.max(
    0,
    Math.min(100, (profile.rewardsPoints / 200) * 100),
  );

  const accountPrimary: MenuItem[] = [
    {
      icon: "truck",
      label: "My garage",
      value: "Manage your vehicles",
      onPress: () => router.push("./garage"),
      accessory: "1 vehicle",
    },
  ];

  const accountFinance: MenuItem[] = [
    {
      icon: "credit-card",
      label: "Payment methods",
      value: "Secure and fast payments",
      onPress: () => router.push("/addpayment"),
      accessory:
        profile.paymentMethods > 0
          ? `${profile.paymentMethods} saved`
          : "Add card",
    },
    {
      icon: "gift",
      label: "Rewards",
      value: `${profile.rewardsPoints} pts • ${profile.rewardsTier} tier`,
      onPress: () => router.push("/rewards"),
      accessory: "Earn points",
    },
  ];

  const supportItems: MenuItem[] = [
    {
      icon: "file-text",
      label: "Terms and conditions",
      value: "Review current account terms",
      onPress: () => router.push("/termsandconditions"),
    },
    {
      icon: "message-circle",
      label: "Support chat",
      value: "Chat with our support team",
      onPress: () => router.push("/messageinbox"),
      accessory: "24/7",
    },
    {
      icon: "help-circle",
      label: "Help center",
      value: "Get help with booking issues and more",
      onPress: () =>
        Alert.alert(
          "Support",
          "Support tools can be connected next. For now, use the Messages screen.",
        ),
    },
  ];

  const handleLogout = async () => {
    Alert.alert("Log out", "Do you want to sign out of your account?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: async () => {
          await signOutUser();
          router.replace("/");
        },
      },
    ]);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <ActivityIndicator size="large" color="#FFD700" />
        <Text style={styles.loadingText}>Loading your profile...</Text>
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
        <LinearGradient
          colors={["#050505", "#111111", "#030303"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.meshGold} />
          <View style={styles.meshBlue} />
          <View style={styles.meshWhite} />

          <View style={styles.heroTopRow}>
            <Text style={styles.pageTitle}>Profile</Text>
            <TouchableOpacity style={styles.headerBell} activeOpacity={0.75}>
              <Ionicons
                name="notifications-outline"
                size={19}
                color="#FFFFFF"
              />
            </TouchableOpacity>
          </View>

          <View style={styles.identityRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={styles.identityText}>
              <Text style={styles.name}>{fullName}</Text>
              <Text style={styles.detailText}>{profile.phone}</Text>
              <Text style={styles.detailText}>{profile.email}</Text>
            </View>
            <TouchableOpacity style={styles.editButton} activeOpacity={0.8}>
              <Ionicons name="pencil-outline" size={14} color="#FFFFFF" />
              <Text style={styles.editButtonText}>Edit profile</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.loyaltyCard}>
            <View style={styles.loyaltyLeft}>
              <View style={styles.loyaltyIconWrap}>
                <Ionicons name="diamond-outline" size={19} color="#FFD700" />
              </View>
              <View style={styles.loyaltyContent}>
                <View style={styles.loyaltyTitleRow}>
                  <Text style={styles.loyaltyTitle}>
                    {profile.rewardsTier.toUpperCase()} MEMBER
                  </Text>
                  <View style={styles.tierPill}>
                    <Text style={styles.tierPillText}>
                      {profile.rewardsTier}
                    </Text>
                  </View>
                </View>
                <Text style={styles.loyaltyPoints}>
                  {profile.rewardsPoints} pts
                </Text>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${loyaltyProgress}%` },
                    ]}
                  />
                </View>
                <Text style={styles.progressCaption}>
                  {pointsToGold} pts to reach Gold
                </Text>
              </View>
            </View>

            <View style={styles.loyaltyDivider} />

            <TouchableOpacity
              style={styles.loyaltyReward}
              activeOpacity={0.8}
              onPress={() => router.push("/rewards")}
            >
              <View style={styles.rewardIconWrap}>
                <Ionicons name="gift-outline" size={18} color="#FFFFFF" />
              </View>
              <Text style={styles.rewardText}>View rewards</Text>
              <Ionicons name="chevron-forward" size={15} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.menuCard}>
            {accountPrimary.map((item) => (
              <ProfileMenuItem key={item.label} item={item} />
            ))}
          </View>
          <View style={styles.menuCard}>
            {accountFinance.map((item, index) => (
              <ProfileMenuItem
                key={item.label}
                item={item}
                showDivider={index !== accountFinance.length - 1}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Support</Text>
          <View style={styles.menuCard}>
            {supportItems.map((item, index) => (
              <ProfileMenuItem
                key={item.label}
                item={item}
                showDivider={index !== supportItems.length - 1}
              />
            ))}
          </View>
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <Ionicons name="log-out-outline" size={18} color="#EF4444" />
          <Text style={styles.logoutText}>Log out</Text>
        </TouchableOpacity>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      <CustomerBottomNav activeTab="profile" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F4F5F7",
  },
  loadingScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  loadingText: {
    color: "#4B5563",
    marginTop: 12,
    fontSize: 15,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 116,
  },
  heroCard: {
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    overflow: "hidden",
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 18,
  },
  meshGold: {
    position: "absolute",
    width: 190,
    height: 190,
    borderRadius: 95,
    right: -82,
    top: 28,
    backgroundColor: "rgba(255, 215, 0, 0.16)",
  },
  meshBlue: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    left: -72,
    bottom: -48,
    backgroundColor: "rgba(39, 110, 241, 0.18)",
  },
  meshWhite: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    right: 82,
    bottom: -72,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  pageTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "800",
  },
  headerBell: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  identityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 18,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 5,
  },
  avatarText: {
    color: "#111827",
    fontSize: 23,
    fontWeight: "800",
  },
  identityText: {
    flex: 1,
  },
  name: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 5,
  },
  detailText: {
    color: "rgba(255, 255, 255, 0.78)",
    fontSize: 11,
    lineHeight: 16,
  },
  editButton: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.64)",
    borderRadius: 8,
    paddingHorizontal: 11,
  },
  editButtonText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  loyaltyCard: {
    minHeight: 88,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.22)",
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    padding: 14,
  },
  loyaltyLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  loyaltyIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#050505",
    alignItems: "center",
    justifyContent: "center",
  },
  loyaltyContent: {
    flex: 1,
  },
  loyaltyTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 7,
  },
  loyaltyTitle: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
  tierPill: {
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.18)",
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  tierPillText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "700",
  },
  loyaltyPoints: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 7,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255, 255, 255, 0.22)",
    overflow: "hidden",
    marginBottom: 7,
  },
  progressFill: {
    height: "100%",
    borderRadius: 2,
    backgroundColor: "#FFD700",
  },
  progressCaption: {
    color: "rgba(255, 255, 255, 0.76)",
    fontSize: 10,
  },
  loyaltyDivider: {
    width: 1,
    height: 58,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    marginHorizontal: 14,
  },
  loyaltyReward: {
    width: 104,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  rewardIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  rewardText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
  section: {
    paddingHorizontal: 8,
    marginTop: 18,
  },
  sectionTitle: {
    color: "#111827",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
    textTransform: "uppercase",
    marginBottom: 8,
    marginLeft: 4,
  },
  menuCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    overflow: "hidden",
    marginBottom: 10,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 2,
  },
  menuItem: {
    minHeight: 64,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  menuLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    marginRight: 10,
  },
  menuIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  menuTextWrap: {
    flex: 1,
  },
  menuLabel: {
    color: "#111827",
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 3,
  },
  menuValue: {
    color: "#6B7280",
    fontSize: 11,
    lineHeight: 15,
  },
  menuRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  accessoryPill: {
    borderRadius: 999,
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  accessoryText: {
    color: "#111827",
    fontSize: 10,
    fontWeight: "700",
  },
  logoutButton: {
    minHeight: 40,
    marginHorizontal: 8,
    marginTop: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(17, 24, 39, 0.28)",
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  logoutText: {
    color: "#EF4444",
    fontSize: 13,
    fontWeight: "800",
  },
  bottomSpacer: {
    height: 20,
  },
  bottomNavWrapper: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 20,
  },
  bottomNav: {
    borderRadius: 24,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.72)",
    backgroundColor: "rgba(255, 255, 255, 0.58)",
  },
  bottomNavContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 8,
    paddingVertical: 12,
  },
  navItem: {
    minWidth: 54,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  activeTabBg: {
    position: "absolute",
    top: -8,
    left: 4,
    right: 4,
    bottom: -8,
    borderRadius: 16,
    backgroundColor: "rgba(0, 0, 0, 0.08)",
  },
  navLabel: {
    color: "#6B7280",
    fontSize: 10,
    fontWeight: "600",
  },
  navLabelActive: {
    color: "#000000",
    fontWeight: "800",
  },
});
