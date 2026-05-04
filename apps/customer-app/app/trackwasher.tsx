// app/track-washer.tsx

import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  PanResponder,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Svg, { Path } from "react-native-svg";

const { width, height } = Dimensions.get("window");

interface LiveTrackingScreenProps {
  washerName: string;
  washerRating: number;
  washerPhoto?: string;
  washerVehicle: string;
  washerPlate: string;
  customerCar: string;
  customerPlate: string;
  washPackage: string;
  bookingRef: string;
  currentStatus:
    | "accepted"
    | "paid"
    | "enroute"
    | "arrived"
    | "started"
    | "completed";
  eta?: string;
  mode?: "customer" | "washer";
}

export default function LiveTrackingScreen() {
  const params = useLocalSearchParams<{ bookingId?: string }>();

  // Demo data - replace with actual props
  const props: LiveTrackingScreenProps = {
    washerName: "Kwame Asante",
    washerRating: 4.8,
    washerVehicle: "Honda CG125",
    washerPlate: "GG 1234-22",
    customerCar: "BMW X5 - Silver",
    customerPlate: "GS 123-22",
    washPackage: "Premium Wash",
    bookingRef: "WN-MOB-48291",
    currentStatus: "enroute",
    eta: "7 mins",
    mode: "customer",
  };

  const [sheetHeight] = useState(new Animated.Value(height * 0.6));
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [washerPosition, setWasherPosition] = useState({ x: 20, y: 70 });

  // Simulate washer movement
  useEffect(() => {
    const interval = setInterval(() => {
      setWasherPosition((prev) => ({
        x: Math.min(prev.x + 2, 80),
        y: Math.max(prev.y - 2, 30),
      }));
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  // Pan responder for draggable sheet
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gestureState) => {
        const newHeight = height * 0.6 - gestureState.dy;
        if (newHeight >= height * 0.4 && newHeight <= height * 0.75) {
          sheetHeight.setValue(newHeight);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 100) {
          Animated.spring(sheetHeight, {
            toValue: height * 0.4,
            useNativeDriver: false,
          }).start();
        } else if (gestureState.dy < -100) {
          Animated.spring(sheetHeight, {
            toValue: height * 0.75,
            useNativeDriver: false,
          }).start();
        } else {
          Animated.spring(sheetHeight, {
            toValue: height * 0.6,
            useNativeDriver: false,
          }).start();
        }
      },
    }),
  ).current;

  const statusSteps = [
    { id: "accepted", label: "Accepted" },
    { id: "paid", label: "Paid" },
    { id: "enroute", label: "En Route" },
    { id: "arrived", label: "Arrived" },
    { id: "started", label: "Started" },
    { id: "completed", label: "Completed" },
  ];

  const getCurrentStepIndex = () => {
    return statusSteps.findIndex((step) => step.id === props.currentStatus);
  };

  const getStatusLabel = () => {
    switch (props.currentStatus) {
      case "accepted":
        return "Booking Confirmed";
      case "paid":
        return "Payment Received";
      case "enroute":
        return "Washer En Route";
      case "arrived":
        return "Washer Has Arrived";
      case "started":
        return "Wash In Progress";
      case "completed":
        return "Wash Completed";
      default:
        return "Processing...";
    }
  };

  const handleMessageWasher = () => {
    const bookingId = params.bookingId || props.bookingRef;

    router.push({
      pathname: "/chat",
      params: {
        chatId: `booking_${bookingId}`,
        bookingId,
        type: "washer",
        title: `Your Washer - ${props.washerName.split(" ")[0]}`,
        bookingRef: props.bookingRef,
      },
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* MAP AREA */}
      <View style={styles.mapContainer}>
        {/* Grid Background */}
        <View style={styles.mapGrid} />

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {props.mode === "customer" ? "Track Your Washer" : "Your Route"}
          </Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Your Location Marker */}
        <View style={[styles.marker, { left: "80%", top: "30%" }]}>
          <View style={styles.yourLocationPin}>
            <View style={styles.yourLocationDot} />
          </View>
          <View style={styles.etaBadge}>
            <Text style={styles.etaText}>ETA: {props.eta}</Text>
          </View>
          <View style={styles.markerLabel}>
            <Text style={styles.markerLabelText}>Your Location</Text>
          </View>
        </View>

        {/* Route Line (SVG) */}
        <Svg
          height={height * 0.4}
          width={width}
          style={StyleSheet.absoluteFill}
        >
          <Path
            d={`M ${width * 0.2} ${height * 0.28} Q ${width * 0.4} ${
              height * 0.16
            }, ${width * 0.8} ${height * 0.12}`}
            stroke="#276EF1"
            strokeWidth="4"
            fill="none"
            strokeDasharray="10,5"
          />
        </Svg>

        {/* Washer Location Marker */}
        <View
          style={[
            styles.marker,
            {
              left: `${washerPosition.x}%`,
              top: `${washerPosition.y}%`,
            },
          ]}
        >
          <View style={styles.washerPin}>
            {props.washerPhoto ? (
              <Text style={styles.washerEmoji}>📷</Text>
            ) : (
              <Text style={styles.washerEmoji}>🏍️</Text>
            )}
            <View style={styles.pulse} />
          </View>
          <View style={styles.markerLabel}>
            <Text style={styles.markerLabelText}>
              Washer {props.washerName.split(" ")[0]}
            </Text>
          </View>
        </View>
      </View>

      {/* BOTTOM SHEET */}
      <Animated.View style={[styles.sheet, { height: sheetHeight }]}>
        {/* Drag Handle */}
        <View style={styles.handleContainer} {...panResponder.panHandlers}>
          <View style={styles.handle} />
        </View>

        <ScrollView
          style={styles.sheetScroll}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetSubtitle}>Active Wash Session</Text>
            <Text style={styles.sheetTitle}>{getStatusLabel()}</Text>
          </View>

          {/* Washer Profile */}
          <View style={styles.washerProfile}>
            <View style={styles.washerAvatar}>
              <Text style={styles.washerAvatarText}>
                {props.washerName.charAt(0)}
              </Text>
            </View>
            <View style={styles.washerInfo}>
              <View style={styles.washerNameRow}>
                <Text style={styles.washerName}>{props.washerName}</Text>
                <View style={styles.ratingBadge}>
                  <Text style={styles.ratingText}>⭐ {props.washerRating}</Text>
                </View>
              </View>
              <Text style={styles.washerVehicle}>
                {props.washerVehicle} -{" "}
                <Text style={styles.plateNumber}>{props.washerPlate}</Text>
              </Text>
            </View>
          </View>

          {/* Service Details */}
          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Car:</Text>
              <Text style={styles.detailValue}>
                {props.customerCar}{" "}
                <Text style={styles.plateNumber}>({props.customerPlate})</Text>
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Package:</Text>
              <Text style={styles.detailValue}>{props.washPackage}</Text>
            </View>
          </View>

          {/* Status Progress */}
          <View style={styles.progressCard}>
            <View style={styles.progressSteps}>
              {statusSteps.map((step, index) => {
                const isCompleted = index <= getCurrentStepIndex();
                const isCurrent = index === getCurrentStepIndex();

                return (
                  <View key={step.id} style={styles.stepContainer}>
                    <View
                      style={[
                        styles.stepCircle,
                        isCompleted && styles.stepCircleCompleted,
                        isCurrent && styles.stepCircleCurrent,
                      ]}
                    >
                      <Text
                        style={[
                          styles.stepIcon,
                          isCompleted && styles.stepIconCompleted,
                        ]}
                      >
                        ✓
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.stepLabel,
                        isCompleted && styles.stepLabelCompleted,
                      ]}
                    >
                      {step.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.callButton}
              activeOpacity={0.8}
              onPress={() => console.log("Call washer")}
            >
              <Text style={styles.callButtonText}>📞 Call Washer</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.messageButton}
              activeOpacity={0.8}
              onPress={handleMessageWasher}
            >
              <Text style={styles.messageButtonText}>💬 Message</Text>
            </TouchableOpacity>
          </View>

          {/* Cancel Button */}
          {props.currentStatus !== "completed" &&
            props.currentStatus !== "started" && (
              <TouchableOpacity
                onPress={() => setShowCancelModal(true)}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelText}>Cancel Request</Text>
              </TouchableOpacity>
            )}

          {/* Booking Reference */}
          <View style={styles.bookingRef}>
            <Text style={styles.bookingRefText}>
              Booking Ref:{" "}
              <Text style={styles.bookingRefValue}>{props.bookingRef}</Text>
            </Text>
          </View>
        </ScrollView>
      </Animated.View>

      {/* Cancel Modal */}
      <Modal
        visible={showCancelModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCancelModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIcon}>
              <Text style={styles.modalIconText}>⚠️</Text>
            </View>

            <Text style={styles.modalTitle}>Cancel Request?</Text>
            <Text style={styles.modalMessage}>
              Cancelling now will incur a{" "}
              <Text style={styles.modalFee}>15 GHS fee</Text> for the washer's
              fuel and time.
              {props.currentStatus === "enroute" &&
                " The washer is already on their way."}
            </Text>

            <TouchableOpacity
              style={styles.modalCancelButton}
              onPress={() => {
                setShowCancelModal(false);
                console.log("Booking cancelled");
              }}
            >
              <Text style={styles.modalCancelButtonText}>
                Yes, Cancel (Pay 15 GHS)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalKeepButton}
              onPress={() => setShowCancelModal(false)}
            >
              <Text style={styles.modalKeepButtonText}>Keep Booking</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  mapContainer: {
    height: height * 0.4,
    backgroundColor: "#FFFFFF",
    position: "relative",
  },
  mapGrid: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "transparent",
    opacity: 0.2,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 16,
    backgroundColor: "#FFFFFF",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  backIcon: {
    fontSize: 20,
    color: "#000000",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000000",
  },
  marker: {
    position: "absolute",
    alignItems: "center",
  },
  yourLocationPin: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#000000",
    borderWidth: 4,
    borderColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  yourLocationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#FFFFFF",
  },
  etaBadge: {
    position: "absolute",
    top: -32,
    backgroundColor: "#000000",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  etaText: {
    color: "#000000",
    fontSize: 12,
    fontWeight: "700",
  },
  markerLabel: {
    position: "absolute",
    top: 48,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  markerLabelText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#000000",
  },
  washerPin: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#FFFFFF",
    borderWidth: 4,
    borderColor: "#000000",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  washerEmoji: {
    fontSize: 32,
  },
  pulse: {
    position: "absolute",
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#000000",
    opacity: 0.3,
  },
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 12,
  },
  handleContainer: {
    paddingTop: 12,
    paddingBottom: 8,
    alignItems: "center",
  },
  handle: {
    width: 48,
    height: 6,
    backgroundColor: "#D1D5DB",
    borderRadius: 3,
  },
  sheetScroll: {
    flex: 1,
    paddingHorizontal: 24,
  },
  sheetHeader: {
    marginBottom: 16,
  },
  sheetSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 4,
  },
  sheetTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#000000",
  },
  washerProfile: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
    gap: 16,
  },
  washerAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#000000",
    justifyContent: "center",
    alignItems: "center",
  },
  washerAvatarText: {
    fontSize: 28,
    fontWeight: "700",
    color: "#000000",
  },
  washerInfo: {
    flex: 1,
  },
  washerNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  washerName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000000",
  },
  ratingBadge: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#4B5563",
  },
  washerVehicle: {
    fontSize: 14,
    color: "#6B7280",
  },
  plateNumber: {
    fontFamily: "monospace",
    fontWeight: "600",
  },
  detailsCard: {
    borderWidth: 2,
    borderColor: "#000000",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    gap: 8,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  detailLabel: {
    fontSize: 14,
    color: "#6B7280",
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000000",
  },
  progressCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  progressSteps: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  stepContainer: {
    alignItems: "center",
    flex: 1,
    gap: 4,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  stepCircleCompleted: {
    backgroundColor: "#FFFFFF",
  },
  stepCircleCurrent: {
    borderWidth: 4,
    borderColor: "#FFFFFF",
  },
  stepIcon: {
    fontSize: 16,
    color: "#000000",
  },
  stepIconCompleted: {
    color: "#276EF1",
  },
  stepLabel: {
    fontSize: 10,
    color: "#6B7280",
    fontWeight: "500",
  },
  stepLabelCompleted: {
    color: "#000000",
  },
  actionButtons: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  callButton: {
    flex: 1,
    backgroundColor: "#000000",
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  callButtonText: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "600",
  },
  messageButton: {
    flex: 1,
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: "#000000",
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  messageButtonText: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "600",
  },
  cancelText: {
    textAlign: "center",
    color: "#EF4444",
    fontSize: 14,
    fontWeight: "600",
    paddingVertical: 12,
  },
  bookingRef: {
    alignItems: "center",
    marginTop: 16,
    marginBottom: 24,
  },
  bookingRefText: {
    fontSize: 12,
    color: "#6B7280",
  },
  bookingRefValue: {
    fontFamily: "monospace",
    fontWeight: "600",
    color: "#6B7280",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.08)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    width: "100%",
    maxWidth: 400,
  },
  modalIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#FEE2E2",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginBottom: 16,
  },
  modalIconText: {
    fontSize: 32,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000000",
    textAlign: "center",
    marginBottom: 8,
  },
  modalMessage: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 20,
  },
  modalFee: {
    fontWeight: "700",
    color: "#EF4444",
  },
  modalCancelButton: {
    backgroundColor: "#EF4444",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 12,
  },
  modalCancelButtonText: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "600",
  },
  modalKeepButton: {
    borderWidth: 2,
    borderColor: "#000000",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  modalKeepButtonText: {
    color: "#000000",
    fontSize: 16,
    fontWeight: "600",
  },
});
