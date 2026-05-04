import { Ionicons } from "@expo/vector-icons";
import Mapbox, { Camera, MapView, MarkerView } from "@rnmapbox/maps";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Alert,
  Animated,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

Mapbox.setAccessToken(process.env.EXPO_PUBLIC_MAPBOX_API_KEY || "");

export default function BaySuccessScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    bookingId?: string;
    bookingRef: string;
    date: string;
    time: string;
    bayName: string;
    washPackage: string;
    vehicleType?: string;
    paymentMethod: string;
    price: string;
  }>();

  const date = params.date || "Date not set";
  const time = params.time || "Time not set";
  const bayName = params.bayName || "WashCom House";
  const packageName = params.washPackage || "Bay wash";
  const vehicleType = params.vehicleType || "vehicle";
  const paymentMethod = params.paymentMethod || "";
  const total = parseInt(params.price || "0", 10);
  const isPaid = paymentMethod !== "cash" && paymentMethod !== "pay-later";

  const bayCoordinate: [number, number] = [-0.1691, 5.6366];
  const checkmarkScale = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(checkmarkScale, {
      toValue: 1,
      tension: 50,
      friction: 7,
      delay: 150,
      useNativeDriver: true,
    }).start();

    Animated.timing(contentOpacity, {
      toValue: 1,
      duration: 650,
      delay: 450,
      useNativeDriver: true,
    }).start();
  }, [checkmarkScale, contentOpacity]);

  const handleDirections = () => {
    const url = `https://www.google.com/maps/search/?api=1&query=${bayCoordinate[1]},${bayCoordinate[0]}`;
    Linking.openURL(url).catch(() => {
      Alert.alert("Directions unavailable", "Please try again in a moment.");
    });
  };

  const handleCallBay = () => {
    Alert.alert("Call the bay", "Bay calling will be available soon.");
  };

  const handleMessageBay = () => {
    Alert.alert("Message the bay", "Bay messaging will be available soon.");
  };

  const handleViewDetails = () => {
    router.push("/bookings");
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={styles.confettiLayer}>
            <View style={[styles.confetti, styles.confettiOne]} />
            <View style={[styles.confetti, styles.confettiTwo]} />
            <View style={[styles.confetti, styles.confettiThree]} />
            <View style={[styles.confetti, styles.confettiFour]} />
            <View style={[styles.confetti, styles.confettiFive]} />
            <View style={[styles.confetti, styles.confettiSix]} />
          </View>

          <Animated.View
            style={[
              styles.checkmarkCircle,
              { transform: [{ scale: checkmarkScale }] },
            ]}
          >
            <Ionicons name="checkmark" size={58} color="#FFFFFF" />
          </Animated.View>

          <Animated.View style={{ opacity: contentOpacity }}>
            <Text style={styles.successTitle}>Slot Reserved!</Text>
            <Text style={styles.successSubtitle}>
              Your bay is reserved. See you soon!
            </Text>
          </Animated.View>
        </View>

        <Animated.View style={[styles.contentStack, { opacity: contentOpacity }]}>
          <View style={styles.reservationCard}>
            <View style={styles.bayTopRow}>
              <View style={styles.bayIcon}>
                <Ionicons name="business-outline" size={46} color="#FFFFFF" />
              </View>
              <View style={styles.bayCopy}>
                <Text style={styles.cardLabel}>Bay</Text>
                <Text style={styles.bayTitle}>{bayName}</Text>
                <Text style={styles.baySubtitle}>East Legon</Text>
              </View>
              <View style={styles.reservedPill}>
                <Text style={styles.reservedText}>RESERVED</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.slotGrid}>
              <View style={styles.slotItem}>
                <Ionicons name="calendar-outline" size={32} color="#000000" />
                <View>
                  <Text style={styles.slotLabel}>Date</Text>
                  <Text style={styles.slotValue}>{date}</Text>
                </View>
              </View>
              <View style={styles.verticalDivider} />
              <View style={styles.slotItem}>
                <Ionicons name="time-outline" size={34} color="#000000" />
                <View>
                  <Text style={styles.slotLabel}>Time</Text>
                  <Text style={styles.slotValue}>{time}</Text>
                </View>
              </View>
              <View style={styles.verticalDivider} />
              <View style={styles.slotItem}>
                <Ionicons name="timer-outline" size={34} color="#000000" />
                <View>
                  <Text style={styles.slotLabel}>Duration</Text>
                  <Text style={styles.slotValue}>45 mins</Text>
                </View>
              </View>
            </View>
          </View>

          {!isPaid && (
            <View style={styles.paymentNotice}>
              <Ionicons name="wallet-outline" size={30} color="#000000" />
              <Text style={styles.noticeText}>
                {paymentMethod === "cash"
                  ? `Pay GHS ${total} when you arrive.`
                  : `Complete payment of GHS ${total} before your appointment.`}
              </Text>
            </View>
          )}

          <View style={styles.infoNotice}>
            <Ionicons name="information-circle-outline" size={36} color="#000000" />
            <Text style={styles.noticeText}>
              Please arrive on time. Your slot will be held for{" "}
              <Text style={styles.noticeStrong}>15 minutes</Text> after your
              start time.
            </Text>
          </View>

          <View style={styles.mapCard}>
            <Text style={styles.sectionTitle}>How to get there</Text>
            <View style={styles.mapPreview}>
              <MapView
                style={styles.miniMap}
                styleURL="mapbox://styles/mapbox/light-v11"
                logoEnabled={false}
                attributionEnabled={false}
                compassEnabled={false}
                scrollEnabled={false}
                pitchEnabled={false}
                rotateEnabled={false}
                zoomEnabled={false}
              >
                <Camera centerCoordinate={bayCoordinate} zoomLevel={14} />
                <MarkerView coordinate={bayCoordinate}>
                  <View style={styles.mapPin}>
                    <Ionicons name="location" size={34} color="#000000" />
                  </View>
                </MarkerView>
              </MapView>
            </View>

            <TouchableOpacity
              style={styles.directionsButton}
              onPress={handleDirections}
              activeOpacity={0.86}
            >
              <Ionicons name="navigate-outline" size={34} color="#FFFFFF" />
              <Text style={styles.directionsText}>Get Directions</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.assistanceCard}>
            <View style={styles.assistanceCopy}>
              <Text style={styles.sectionTitle}>Need assistance?</Text>
              <Text style={styles.assistanceText}>
                Our team is here to help before you arrive.
              </Text>
            </View>
            <View style={styles.assistanceActions}>
              <Text style={styles.callBayText}>Call the bay</Text>
              <View style={styles.assistanceButtons}>
                <TouchableOpacity
                  style={styles.circleButton}
                  onPress={handleCallBay}
                  activeOpacity={0.75}
                >
                  <Ionicons name="call-outline" size={30} color="#000000" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.circleButton}
                  onPress={handleMessageBay}
                  activeOpacity={0.75}
                >
                  <Ionicons name="chatbox-outline" size={30} color="#000000" />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={styles.homeButton}
            onPress={() => router.push("/homescreen")}
            activeOpacity={0.82}
          >
            <Ionicons name="home-outline" size={34} color="#000000" />
            <Text style={styles.homeButtonText}>Back to Home</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.detailsButton}
            onPress={handleViewDetails}
            activeOpacity={0.86}
          >
            <Ionicons name="document-text-outline" size={30} color="#FFFFFF" />
            <Text style={styles.detailsButtonText}>View Booking Details</Text>
          </TouchableOpacity>

          <Text style={styles.receiptNote}>
            {packageName} reserved for your {vehicleType}
          </Text>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 74,
    paddingBottom: 44,
  },
  hero: {
    alignItems: "center",
    marginBottom: 30,
  },
  confettiLayer: {
    position: "absolute",
    top: 6,
    alignSelf: "center",
    width: 270,
    height: 128,
  },
  confetti: {
    position: "absolute",
    width: 5,
    height: 18,
    borderRadius: 2,
    backgroundColor: "#000000",
  },
  confettiOne: {
    left: 38,
    top: 76,
    opacity: 0.35,
    transform: [{ rotate: "46deg" }],
  },
  confettiTwo: {
    left: 86,
    top: 36,
    height: 9,
    transform: [{ rotate: "42deg" }],
  },
  confettiThree: {
    left: 128,
    top: 12,
    transform: [{ rotate: "-38deg" }],
  },
  confettiFour: {
    right: 80,
    top: 14,
    opacity: 0.14,
    transform: [{ rotate: "38deg" }],
  },
  confettiFive: {
    right: 42,
    top: 62,
    height: 10,
    transform: [{ rotate: "-44deg" }],
  },
  confettiSix: {
    right: 14,
    top: 78,
    opacity: 0.28,
    transform: [{ rotate: "44deg" }],
  },
  checkmarkCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 30,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 8,
  },
  successTitle: {
    color: "#000000",
    fontSize: 36,
    lineHeight: 44,
    fontWeight: "800",
    marginBottom: 12,
    textAlign: "center",
  },
  successSubtitle: {
    color: "#4B5563",
    fontSize: 21,
    lineHeight: 29,
    textAlign: "center",
  },
  contentStack: {
    gap: 18,
  },
  reservationCard: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 18,
    padding: 24,
    backgroundColor: "#FFFFFF",
  },
  bayTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 22,
  },
  bayIcon: {
    width: 88,
    height: 88,
    borderRadius: 14,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  bayCopy: {
    flex: 1,
    minWidth: 0,
  },
  cardLabel: {
    color: "#4B5563",
    fontSize: 17,
    marginBottom: 5,
  },
  bayTitle: {
    color: "#000000",
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "800",
  },
  baySubtitle: {
    color: "#4B5563",
    fontSize: 19,
    lineHeight: 27,
  },
  reservedPill: {
    backgroundColor: "#000000",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  reservedText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
  divider: {
    height: 1,
    backgroundColor: "#E5E7EB",
    marginVertical: 24,
  },
  slotGrid: {
    flexDirection: "row",
    alignItems: "center",
  },
  slotItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
  },
  slotLabel: {
    color: "#000000",
    fontSize: 18,
    fontWeight: "700",
  },
  slotValue: {
    color: "#4B5563",
    fontSize: 17,
    lineHeight: 23,
  },
  verticalDivider: {
    width: 1,
    height: 58,
    backgroundColor: "#E5E7EB",
    marginHorizontal: 16,
  },
  paymentNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    padding: 24,
    borderRadius: 16,
    backgroundColor: "#F6F6F6",
  },
  infoNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    padding: 24,
    borderRadius: 16,
    backgroundColor: "#F6F6F6",
  },
  noticeText: {
    flex: 1,
    color: "#000000",
    fontSize: 20,
    lineHeight: 28,
  },
  noticeStrong: {
    fontWeight: "800",
  },
  mapCard: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 18,
    padding: 24,
    backgroundColor: "#FFFFFF",
  },
  sectionTitle: {
    color: "#000000",
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "800",
  },
  mapPreview: {
    height: 182,
    borderRadius: 14,
    overflow: "hidden",
    marginTop: 18,
    marginBottom: 22,
    backgroundColor: "#F3F4F6",
  },
  miniMap: {
    flex: 1,
  },
  mapPin: {
    alignItems: "center",
    justifyContent: "center",
  },
  directionsButton: {
    backgroundColor: "#000000",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
    paddingVertical: 22,
    borderRadius: 12,
  },
  directionsText: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "800",
  },
  assistanceCard: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 18,
    padding: 24,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 20,
  },
  assistanceCopy: {
    flex: 1,
  },
  assistanceText: {
    color: "#4B5563",
    fontSize: 17,
    lineHeight: 24,
    marginTop: 18,
  },
  assistanceActions: {
    alignItems: "flex-end",
    gap: 18,
  },
  callBayText: {
    color: "#000000",
    fontSize: 18,
    fontWeight: "800",
  },
  assistanceButtons: {
    flexDirection: "row",
    gap: 16,
  },
  circleButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  homeButton: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    paddingVertical: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
  },
  homeButtonText: {
    color: "#000000",
    fontSize: 22,
    fontWeight: "800",
  },
  detailsButton: {
    backgroundColor: "#000000",
    borderRadius: 14,
    paddingVertical: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 5,
  },
  detailsButtonText: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
  },
  receiptNote: {
    color: "#6B7280",
    fontSize: 13,
    textAlign: "center",
  },
});
