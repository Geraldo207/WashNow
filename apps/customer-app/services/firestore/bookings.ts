import firestore, {
  FirebaseFirestoreTypes,
} from "@react-native-firebase/firestore";
import { db } from "../../config/firebase";

export type Timestamp = FirebaseFirestoreTypes.Timestamp;

export interface Location {
  address: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  instructions?: string;
}

export type BookingStatus =
  | "pending"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled";

interface BaseBookingData {
  userId: string;
  vehicleId: string;
  vehicleName?: string;
  licensePlate?: string;
  packageId: string;
  packageName: string;
  packagePrice: number;
  tax: number;
  total: number;
  dateTime: Date | Timestamp;
  status: BookingStatus;
  bookingRef: string;
  rating?: number;
  review?: string;
  ratingTags?: string[];
  ratedAt?: FirebaseFirestoreTypes.FieldValue | Timestamp;
  ratingDismissedAt?: FirebaseFirestoreTypes.FieldValue | Timestamp;
  createdAt?: FirebaseFirestoreTypes.FieldValue | Timestamp;
  updatedAt?: FirebaseFirestoreTypes.FieldValue | Timestamp;
}

export interface MobileBookingData extends BaseBookingData {
  type: "mobile";
  serviceFee: number;
  location: Location;
  washerId?: string;
  paymentMethod?: "mobile-money" | "card" | "cash";
  paymentStatus?: "pending" | "paid" | "failed";
  promoCode?: string;
  discountAmount?: number;
}

export interface BayBookingData extends BaseBookingData {
  type: "bay";
  vehicleType: "sedan" | "suv" | "truck" | "motorcycle";
  bayFee: number;
  bayId: string;
  bayName: string;
  bayNumber?: string;
  paymentMethod: "card" | "cash";
  paymentStatus: "pending" | "paid" | "failed";
}

export type BookingData = MobileBookingData | BayBookingData;
export type Booking = BookingData & { id: string };

const serverTimestamp = firestore.FieldValue.serverTimestamp;

const generateBookingRef = (type: "mobile" | "bay"): string => {
  const prefix = type === "mobile" ? "MOB" : "BAY";
  const random = Math.floor(10000 + Math.random() * 90000);
  return `WN-${prefix}-${random}`;
};

export const calculateTax = (subtotal: number): number => {
  return parseFloat((subtotal * 0.125).toFixed(2));
};

export const calculateTotal = (
  basePrice: number,
  additionalFees: number = 0,
): number => {
  const subtotal = basePrice + additionalFees;
  const tax = calculateTax(subtotal);
  return parseFloat((subtotal + tax).toFixed(2));
};

const convertToTimestamp = (
  dateTime: Date | string | Timestamp,
): Timestamp => {
  if (
    dateTime &&
    typeof (dateTime as Timestamp).toDate === "function" &&
    typeof (dateTime as Timestamp).seconds === "number"
  ) {
    return dateTime as Timestamp;
  }
  if (dateTime instanceof Date) {
    return firestore.Timestamp.fromDate(dateTime);
  }
  if (typeof dateTime === "string") {
    return firestore.Timestamp.fromDate(new Date(dateTime));
  }
  return firestore.Timestamp.now();
};

const cleanForFirestore = (value: unknown): unknown => {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (value instanceof Date) return firestore.Timestamp.fromDate(value);
  if (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Timestamp).toDate === "function" &&
    typeof (value as Timestamp).seconds === "number"
  ) {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => cleanForFirestore(item))
      .filter((item) => item !== undefined);
  }
  if (typeof value === "object" && value !== null) {
    const out: Record<string, unknown> = {};
    Object.entries(value as Record<string, unknown>).forEach(([key, item]) => {
      const cleaned = cleanForFirestore(item);
      if (cleaned !== undefined) out[key] = cleaned;
    });
    return out;
  }
  return value;
};

export const createMobileBooking = async (
  bookingData: Omit<
    MobileBookingData,
    "bookingRef" | "createdAt" | "updatedAt" | "status"
  >,
): Promise<string> => {
  const newBooking: Omit<MobileBookingData, "id"> = {
    ...bookingData,
    type: "mobile",
    status: "pending",
    bookingRef: generateBookingRef("mobile"),
    dateTime: convertToTimestamp(bookingData.dateTime),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await db
    .collection("bookings")
    .add(cleanForFirestore(newBooking) as FirebaseFirestoreTypes.DocumentData);
  return docRef.id;
};

export const createBayBooking = async (
  bookingData: Omit<
    BayBookingData,
    "bookingRef" | "createdAt" | "updatedAt" | "status"
  >,
): Promise<string> => {
  const newBooking: Omit<BayBookingData, "id"> = {
    ...bookingData,
    type: "bay",
    status: "pending",
    bookingRef: generateBookingRef("bay"),
    dateTime: convertToTimestamp(bookingData.dateTime),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await db
    .collection("bookings")
    .add(cleanForFirestore(newBooking) as FirebaseFirestoreTypes.DocumentData);
  return docRef.id;
};

const mapBooking = (
  doc: FirebaseFirestoreTypes.QueryDocumentSnapshot,
): Booking => ({ id: doc.id, ...doc.data() }) as Booking;

export const getUserBookings = async (userId: string): Promise<Booking[]> => {
  try {
    const snapshot = await db
      .collection("bookings")
      .where("userId", "==", userId)
      .orderBy("createdAt", "desc")
      .get();
    return snapshot.docs.map(mapBooking);
  } catch (error) {
    console.error("Error getting user bookings:", error);
    return [];
  }
};

export const getActiveBookings = async (userId: string): Promise<Booking[]> => {
  try {
    const snapshot = await db
      .collection("bookings")
      .where("userId", "==", userId)
      .where("status", "in", ["pending", "confirmed", "in_progress"])
      .orderBy("dateTime", "asc")
      .get();
    return snapshot.docs.map(mapBooking);
  } catch (error) {
    console.error("Error getting active bookings:", error);
    return [];
  }
};

export const getBookingById = async (
  bookingId: string,
): Promise<Booking | null> => {
  try {
    const doc = await db.collection("bookings").doc(bookingId).get();
    return doc.exists() ? ({ id: doc.id, ...doc.data() } as Booking) : null;
  } catch (error) {
    console.error("Error getting booking:", error);
    return null;
  }
};

export const getUpcomingBookings = async (
  userId: string,
): Promise<Booking[]> => {
  try {
    const snapshot = await db
      .collection("bookings")
      .where("userId", "==", userId)
      .where("dateTime", ">=", firestore.Timestamp.now())
      .where("status", "in", ["pending", "confirmed"])
      .orderBy("dateTime", "asc")
      .limit(10)
      .get();
    return snapshot.docs.map(mapBooking);
  } catch (error) {
    console.error("Error getting upcoming bookings:", error);
    return [];
  }
};

export const getBookingHistory = async (
  userId: string,
  limitCount: number = 20,
): Promise<Booking[]> => {
  try {
    const snapshot = await db
      .collection("bookings")
      .where("userId", "==", userId)
      .where("status", "in", ["completed", "cancelled"])
      .orderBy("createdAt", "desc")
      .limit(limitCount)
      .get();
    return snapshot.docs.map(mapBooking);
  } catch (error) {
    console.error("Error getting booking history:", error);
    return [];
  }
};

export const updateBookingStatus = async (
  bookingId: string,
  status: BookingStatus,
): Promise<void> => {
  await db.collection("bookings").doc(bookingId).update({
    status,
    updatedAt: serverTimestamp(),
  });
};

export const assignWasherToBooking = async (
  bookingId: string,
  washerId: string,
): Promise<void> => {
  await db.collection("bookings").doc(bookingId).update({
    washerId,
    status: "confirmed",
    updatedAt: serverTimestamp(),
  });
};

export const updateBayPaymentStatus = async (
  bookingId: string,
  paymentStatus: "pending" | "paid" | "failed",
): Promise<void> => {
  await db.collection("bookings").doc(bookingId).update({
    paymentStatus,
    updatedAt: serverTimestamp(),
  });
};

export const cancelBooking = async (
  bookingId: string,
  reason?: string,
): Promise<void> => {
  await db.collection("bookings").doc(bookingId).update({
    status: "cancelled",
    cancellationReason: reason || null,
    cancelledAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

export const completeBooking = async (
  bookingId: string,
  afterPhotos?: string[],
): Promise<void> => {
  await db.collection("bookings").doc(bookingId).update({
    status: "completed",
    completedAt: serverTimestamp(),
    afterPhotos: afterPhotos || [],
    updatedAt: serverTimestamp(),
  });
};

export const submitBookingRating = async (
  bookingId: string,
  rating: number,
  review: string = "",
  ratingTags: string[] = [],
): Promise<void> => {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error("Booking rating must be an integer from 1 to 5.");
  }

  await db.collection("bookings").doc(bookingId).update({
    rating,
    review: review.trim(),
    ratingTags,
    ratedAt: serverTimestamp(),
    ratingDismissedAt: null,
    updatedAt: serverTimestamp(),
  });
};

export const dismissBookingRating = async (bookingId: string): Promise<void> => {
  await db.collection("bookings").doc(bookingId).update({
    ratingDismissedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

export const hasBookingConflict = async (
  userId: string,
  dateTime: Date,
  duration: number = 45,
): Promise<boolean> => {
  try {
    const startTime = new Date(dateTime);
    const endTime = new Date(startTime.getTime() + duration * 60000);
    const activeBookings = await getActiveBookings(userId);

    return activeBookings.some((booking) => {
      const bookingStartDate =
        typeof (booking.dateTime as Timestamp).toDate === "function"
          ? (booking.dateTime as Timestamp).toDate()
          : new Date(booking.dateTime as Date);
      const bookingDuration = booking.type === "mobile" ? 45 : 30;
      const bookingEnd = new Date(
        bookingStartDate.getTime() + bookingDuration * 60000,
      );
      return startTime < bookingEnd && endTime > bookingStartDate;
    });
  } catch (error) {
    console.error("Error checking booking conflict:", error);
    return false;
  }
};

export const getBookingStats = async (
  userId: string,
): Promise<{
  total: number;
  completed: number;
  cancelled: number;
  upcoming: number;
  totalSpent: number;
}> => {
  try {
    const allBookings = await getUserBookings(userId);
    const completed = allBookings.filter((b) => b.status === "completed");
    const cancelled = allBookings.filter((b) => b.status === "cancelled");
    const now = new Date();
    const upcoming = allBookings.filter((booking) => {
      const bookingDate =
        typeof (booking.dateTime as Timestamp).toDate === "function"
          ? (booking.dateTime as Timestamp).toDate()
          : new Date(booking.dateTime as Date);
      return (
        (booking.status === "pending" || booking.status === "confirmed") &&
        bookingDate > now
      );
    });

    return {
      total: allBookings.length,
      completed: completed.length,
      cancelled: cancelled.length,
      upcoming: upcoming.length,
      totalSpent: completed.reduce((sum, booking) => sum + booking.total, 0),
    };
  } catch (error) {
    console.error("Error getting booking stats:", error);
    return {
      total: 0,
      completed: 0,
      cancelled: 0,
      upcoming: 0,
      totalSpent: 0,
    };
  }
};
