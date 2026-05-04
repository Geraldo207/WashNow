import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Modal,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  Easing,
  FadeInUp,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { Booking, getActiveBookings } from "../services/firestore/bookings";
import { getCurrentUserData } from "../services/firestore/users";

type ActiveTab = "home" | "bookings" | "messages" | "profile" | "offers";

function isBayBooking(booking: Booking) {
  return booking.type === "bay";
}

function BookBottomSheet({
  visible,
  onClose,
  bayDisabled,
}: {
  visible: boolean;
  onClose: () => void;
  bayDisabled: boolean;
}) {
  const [mounted, setMounted] = useState(visible);
  const translateY = useSharedValue(520);
  const overlayOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      translateY.value = 520;
      overlayOpacity.value = withTiming(1, { duration: 180 });
      translateY.value = withTiming(0, {
        duration: 260,
        easing: Easing.out(Easing.cubic),
      });
      return;
    }

    overlayOpacity.value = withTiming(0, { duration: 160 });
    translateY.value = withTiming(
      520,
      { duration: 220, easing: Easing.in(Easing.cubic) },
      (finished) => {
        if (finished) {
          runOnJS(setMounted)(false);
        }
      },
    );
  }, [overlayOpacity, translateY, visible]);

  const closeSheet = () => {
    overlayOpacity.value = withTiming(0, { duration: 160 });
    translateY.value = withTiming(
      520,
      { duration: 220, easing: Easing.in(Easing.cubic) },
      (finished) => {
        if (finished) {
          runOnJS(onClose)();
          runOnJS(setMounted)(false);
        }
      },
    );
  };

  const panResponder = PanResponder.create({
    onMoveShouldSetPanResponder: (_, gestureState) =>
      gestureState.dy > 6 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx),
    onPanResponderMove: (_, gestureState) => {
      translateY.value = Math.max(0, gestureState.dy);
    },
    onPanResponderRelease: (_, gestureState) => {
      if (gestureState.dy > 72 || gestureState.vy > 0.76) {
        closeSheet();
        return;
      }

      translateY.value = withTiming(0, {
        duration: 180,
        easing: Easing.out(Easing.cubic),
      });
    },
    onPanResponderTerminate: () => {
      translateY.value = withTiming(0, {
        duration: 180,
        easing: Easing.out(Easing.cubic),
      });
    },
  });

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!mounted) return null;

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="fade"
      onRequestClose={closeSheet}
    >
      <Animated.View style={[styles.modalOverlay, overlayStyle]}>
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={closeSheet}
        />
        <Animated.View
          style={[styles.bottomSheet, animatedStyle]}
          {...panResponder.panHandlers}
        >
          <TouchableOpacity activeOpacity={1}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Choose wash type</Text>

            <TouchableOpacity
              style={styles.sheetOption}
              onPress={() => {
                closeSheet();
                router.push("/mobilebookings");
              }}
              activeOpacity={0.86}
            >
              <View style={styles.sheetIconGold}>
                <Ionicons name="sparkles" size={24} color="#B48A00" />
              </View>
              <View style={styles.sheetOptionText}>
                <Text style={styles.sheetOptionTitle}>Mobile wash</Text>
                <Text style={styles.sheetOptionSubtitle}>
                  We come to you - 30 to 45 mins
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#111827" />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.sheetOption, bayDisabled && styles.sheetDisabled]}
              onPress={() => {
                if (bayDisabled) return;
                closeSheet();
                router.push("/baybookings");
              }}
              disabled={bayDisabled}
              activeOpacity={bayDisabled ? 1 : 0.86}
            >
              <View style={styles.sheetIconBlue}>
                <Ionicons
                  name="car-sport"
                  size={24}
                  color={bayDisabled ? "#6B7280" : "#276EF1"}
                />
              </View>
              <View style={styles.sheetOptionText}>
                <Text
                  style={[
                    styles.sheetOptionTitle,
                    bayDisabled && styles.sheetDisabledText,
                  ]}
                >
                  Bay wash
                </Text>
                <Text style={styles.sheetOptionSubtitle}>
                  {bayDisabled
                    ? "Finish current bay wash first"
                    : "Visit our bay - 20 to 30 mins"}
                </Text>
              </View>
              {!bayDisabled && (
                <Ionicons name="chevron-forward" size={18} color="#111827" />
              )}
            </TouchableOpacity>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

export default function CustomerBottomNav({
  activeTab,
  unreadMessages = 0,
}: {
  activeTab: ActiveTab;
  unreadMessages?: number;
}) {
  const [showBookSheet, setShowBookSheet] = useState(false);
  const [hasActiveBay, setHasActiveBay] = useState(false);

  useEffect(() => {
    if (!showBookSheet) return;

    const loadBayState = async () => {
      const user = await getCurrentUserData();
      if (!user?.id) return;

      const activeBookings = await getActiveBookings(user.id);
      setHasActiveBay(activeBookings.some(isBayBooking));
    };

    loadBayState();
  }, [showBookSheet]);

  const items: Array<{
    id: Exclude<ActiveTab, "offers">;
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    onPress: () => void;
  }> = [
    {
      id: "home",
      icon: "home",
      label: "Home",
      onPress: () => router.push("/homescreen"),
    },
    {
      id: "bookings",
      icon: "calendar-outline",
      label: "Bookings",
      onPress: () => router.push("/bookings"),
    },
    {
      id: "messages",
      icon: "chatbubble",
      label: "Messages",
      onPress: () => router.push("/messageinbox"),
    },
    {
      id: "profile",
      icon: "person-outline",
      label: "Profile",
      onPress: () => router.push("/profile"),
    },
  ];

  return (
    <>
      <Animated.View
        entering={FadeInUp.duration(420).delay(120)}
        style={styles.navShell}
      >
        <View style={styles.navBar}>
          <View style={styles.navSide}>
            {items.slice(0, 2).map((item) => {
              const active = activeTab === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={styles.navItem}
                  onPress={item.onPress}
                  activeOpacity={0.72}
                >
                  <Ionicons
                    name={item.icon}
                    size={22}
                    color={active ? "#050505" : "#6B7280"}
                  />
                  <Text style={[styles.navLabel, active && styles.navLabelActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.navGap} />

          <View style={styles.navSide}>
            {items.slice(2).map((item) => {
              const active = activeTab === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={styles.navItem}
                  onPress={item.onPress}
                  activeOpacity={0.72}
                >
                  <View>
                    <Ionicons
                      name={item.icon}
                      size={22}
                      color={active ? "#050505" : "#6B7280"}
                    />
                    {item.id === "messages" && unreadMessages > 0 && (
                      <View style={styles.navBadge}>
                        <Text style={styles.navBadgeText}>{unreadMessages}</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.navLabel, active && styles.navLabelActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View pointerEvents="box-none" style={styles.floatingBookButtonWrap}>
            <TouchableOpacity
              style={styles.floatingBookButton}
              onPress={() => setShowBookSheet(true)}
              activeOpacity={0.82}
            >
              <Ionicons name="car-sport" size={29} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>

      <BookBottomSheet
        visible={showBookSheet}
        onClose={() => setShowBookSheet(false)}
        bayDisabled={hasActiveBay}
      />
    </>
  );
}

const styles = StyleSheet.create({
  navShell: {
    position: "absolute",
    left: 18,
    right: 18,
    bottom: 18,
  },
  navBar: {
    minHeight: 84,
    borderRadius: 28,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 12,
  },
  navSide: {
    width: "38%",
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  navGap: {
    width: "24%",
  },
  navItem: {
    width: 64,
    height: 62,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  navLabel: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "600",
  },
  navLabelActive: {
    color: "#050505",
    fontWeight: "800",
  },
  navBadge: {
    position: "absolute",
    top: -10,
    right: -13,
    minWidth: 23,
    height: 23,
    borderRadius: 12,
    backgroundColor: "#050505",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  navBadgeText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  floatingBookButtonWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    top: -20,
    alignItems: "center",
    zIndex: 20,
  },
  floatingBookButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 6,
    borderColor: "#FFFFFF",
    backgroundColor: "#050505",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 14,
    elevation: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.28)",
    justifyContent: "flex-end",
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  bottomSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 34,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#D1D5DB",
    alignSelf: "center",
    marginBottom: 18,
  },
  sheetTitle: {
    color: "#050505",
    fontSize: 18,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 16,
  },
  sheetOption: {
    minHeight: 76,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    marginBottom: 10,
  },
  sheetDisabled: {
    opacity: 0.52,
  },
  sheetIconGold: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255, 215, 0, 0.16)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },
  sheetIconBlue: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(39, 110, 241, 0.08)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },
  sheetOptionText: {
    flex: 1,
  },
  sheetOptionTitle: {
    color: "#050505",
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 4,
  },
  sheetDisabledText: {
    color: "#6B7280",
  },
  sheetOptionSubtitle: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "500",
  },
});
