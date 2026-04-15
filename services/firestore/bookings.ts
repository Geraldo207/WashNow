import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../../config/firebase";

// ============================================================================
// TYPES
// ============================================================================

export interface Location {
  address: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  instructions?: string;
}

export interface MobileBookingData {
  type: "mobile";
  userId: string;
  vehicleId: string;
  packageId: string;
  packageName: string;
  packagePrice: number;
  serviceFee: number;
  tax: number;
  total: number;
  dateTime: Date | Timestamp;
  location: Location;
  washerId?: string;
  status: "pending" | "confirmed" | "in_progress" | "completed" | "cancelled";
  paymentMethod?: "mobile-money" | "card" | "cash";
  paymentStatus?: "pending" | "paid" | "failed";
  promoCode?: string;
  discountAmount?: number;
  bookingRef: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface BayBookingData {
  type: "bay";
  userId: string;
  vehicleId: string;
  vehicleType: "sedan" | "suv" | "truck" | "motorcycle";
  packageId: string;
  packageName: string;
  packagePrice: number;
  bayFee: number;
  tax: number;
  total: number;
  dateTime: Date | Timestamp;
  bayId: string;
  bayName: string;
  bayNumber?: string;
  paymentMethod: "card" | "cash";
  paymentStatus: "pending" | "paid" | "failed";
  status: "pending" | "confirmed" | "completed" | "cancelled";
  bookingRef: string;
  createdAt?: any;
  updatedAt?: any;
}

export type BookingData = MobileBookingData | BayBookingData;

export interface Booking extends BookingData {
  id: string;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Generate a unique booking reference
 * Format: WN-[TYPE]-[RANDOM]
 * Example: WN-MOB-48291 or WN-BAY-73915
 */
const generateBookingRef = (type: "mobile" | "bay"): string => {
  const prefix = type === "mobile" ? "MOB" : "BAY";
  const random = Math.floor(10000 + Math.random() * 90000);
  return `WN-${prefix}-${random}`;
};

/**
 * Calculate tax (12.5% in Ghana)
 */
export const calculateTax = (subtotal: number): number => {
  return parseFloat((subtotal * 0.125).toFixed(2));
};

/**
 * Calculate total price
 */
export const calculateTotal = (
  basePrice: number,
  additionalFees: number = 0,
): number => {
  const subtotal = basePrice + additionalFees;
  const tax = calculateTax(subtotal);
  return parseFloat((subtotal + tax).toFixed(2));
};

/**
 * Convert any date input to Firestore Timestamp
 */
const convertToTimestamp = (dateTime: Date | string | Timestamp): Timestamp => {
  if (dateTime instanceof Timestamp) {
    return dateTime;
  }
  if (dateTime instanceof Date) {
    return Timestamp.fromDate(dateTime);
  }
  if (typeof dateTime === "string") {
    return Timestamp.fromDate(new Date(dateTime));
  }
  // Fallback to current time
  return Timestamp.now();
};

// ============================================================================
// MOBILE BOOKING FUNCTIONS
// ============================================================================

/**
 * Create a new mobile booking
 */
export const createMobileBooking = async (
  bookingData: Omit<
    MobileBookingData,
    "bookingRef" | "createdAt" | "updatedAt" | "status"
  >,
): Promise<string> => {
  try {
    const bookingsRef = collection(db, "bookings");

    // 🔥 FIX: Convert dateTime to Firestore Timestamp
    const processedDateTime = convertToTimestamp(bookingData.dateTime);

    const newBooking: Omit<MobileBookingData, "id"> = {
      ...bookingData,
      type: "mobile",
      status: "pending",
      bookingRef: generateBookingRef("mobile"),
      dateTime: processedDateTime, // ✅ Now a proper Timestamp
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    // Recursively remove undefined values (Firestore rejects undefined fields)
    // but preserve Timestamp objects
    const cleanForFirestore = (value: any): any => {
      if (value === undefined) return undefined;
      if (value === null) return null;
      // 🔥 Preserve Timestamp objects
      if (value instanceof Timestamp) return value;
      if (value instanceof Date) return Timestamp.fromDate(value);
      if (Array.isArray(value)) return value.map((v) => cleanForFirestore(v));
      if (typeof value === "object") {
        const out: any = {};
        Object.keys(value).forEach((k) => {
          const v = cleanForFirestore(value[k]);
          if (v !== undefined) out[k] = v;
        });
        return out;
      }
      return value;
    };

    const cleanedBooking = cleanForFirestore(newBooking);

    console.log(
      "🔥 Booking data before Firestore save:",
      JSON.stringify(
        cleanedBooking,
        (key, value) => {
          if (value instanceof Timestamp) {
            return {
              _type: "timestamp",
              seconds: value.seconds,
              nanoseconds: value.nanoseconds,
            };
          }
          return value;
        },
        2,
      ),
    );
    console.log("🔥 dateTime field before save:", cleanedBooking.dateTime);
    console.log(
      "🔥 dateTime type before save:",
      cleanedBooking.dateTime instanceof Timestamp
        ? "Timestamp"
        : typeof cleanedBooking.dateTime,
    );

    const docRef = await addDoc(bookingsRef, cleanedBooking as any);
    console.log("✅ Mobile booking created:", docRef.id);
    return docRef.id;
  } catch (error) {
    console.error("Error creating mobile booking:", error);
    throw error;
  }
};

/**
 * Create a new bay booking
 */
export const createBayBooking = async (
  bookingData: Omit<
    BayBookingData,
    "bookingRef" | "createdAt" | "updatedAt" | "status"
  >,
): Promise<string> => {
  try {
    const bookingsRef = collection(db, "bookings");

    // 🔥 FIX: Convert dateTime to Firestore Timestamp
    const processedDateTime = convertToTimestamp(bookingData.dateTime);

    const newBooking: Omit<BayBookingData, "id"> = {
      ...bookingData,
      type: "bay",
      status: "pending",
      bookingRef: generateBookingRef("bay"),
      dateTime: processedDateTime,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const cleanForFirestore = (value: any): any => {
      if (value === undefined) return undefined;
      if (value === null) return null;
      if (value instanceof Timestamp) return value;
      if (value instanceof Date) return Timestamp.fromDate(value);
      if (Array.isArray(value)) return value.map((v) => cleanForFirestore(v));
      if (typeof value === "object") {
        const out: any = {};
        Object.keys(value).forEach((k) => {
          const v = cleanForFirestore(value[k]);
          if (v !== undefined) out[k] = v;
        });
        return out;
      }
      return value;
    };

    const cleanedBooking = cleanForFirestore(newBooking);
    const docRef = await addDoc(bookingsRef, cleanedBooking as any);
    console.log("✅ Bay booking created:", docRef.id);
    return docRef.id;
  } catch (error) {
    console.error("Error creating bay booking:", error);
    throw error;
  }
};

// ============================================================================
// GET BOOKINGS
// ============================================================================

/**
 * Get all bookings for a user
 */
export const getUserBookings = async (userId: string): Promise<Booking[]> => {
  try {
    const bookingsRef = collection(db, "bookings");
    const q = query(
      bookingsRef,
      where("userId", "==", userId),
      orderBy("createdAt", "desc"),
    );
    const querySnapshot = await getDocs(q);

    const bookings: Booking[] = [];
    querySnapshot.forEach((doc) => {
      bookings.push({ id: doc.id, ...doc.data() } as Booking);
    });

    return bookings;
  } catch (error) {
    console.error("Error getting user bookings:", error);
    return [];
  }
};

/**
 * Get active bookings for a user (pending, confirmed, in_progress)
 */
export const getActiveBookings = async (userId: string): Promise<Booking[]> => {
  try {
    const bookingsRef = collection(db, "bookings");
    const activeStatuses = ["pending", "confirmed", "in_progress"];
    const q = query(
      bookingsRef,
      where("userId", "==", userId),
      where("status", "in", activeStatuses),
      orderBy("dateTime", "asc"),
    );
    const querySnapshot = await getDocs(q);

    const bookings: Booking[] = [];
    querySnapshot.forEach((doc) => {
      bookings.push({ id: doc.id, ...doc.data() } as Booking);
    });

    return bookings;
  } catch (error) {
    console.error("Error getting active bookings:", error);
    return [];
  }
};

/**
 * Get booking by ID
 */
export const getBookingById = async (
  bookingId: string,
): Promise<Booking | null> => {
  try {
    const bookingRef = doc(db, "bookings", bookingId);
    const bookingSnap = await getDoc(bookingRef);

    if (bookingSnap.exists()) {
      return { id: bookingSnap.id, ...bookingSnap.data() } as Booking;
    }
    return null;
  } catch (error) {
    console.error("Error getting booking:", error);
    return null;
  }
};

/**
 * Get upcoming bookings (future date)
 */
export const getUpcomingBookings = async (
  userId: string,
): Promise<Booking[]> => {
  try {
    const now = Timestamp.now();
    const bookingsRef = collection(db, "bookings");
    const q = query(
      bookingsRef,
      where("userId", "==", userId),
      where("dateTime", ">=", now),
      where("status", "in", ["pending", "confirmed"]),
      orderBy("dateTime", "asc"),
      limit(10),
    );
    const querySnapshot = await getDocs(q);

    const bookings: Booking[] = [];
    querySnapshot.forEach((doc) => {
      bookings.push({ id: doc.id, ...doc.data() } as Booking);
    });

    return bookings;
  } catch (error) {
    console.error("Error getting upcoming bookings:", error);
    return [];
  }
};

/**
 * Get booking history (completed and cancelled)
 */
export const getBookingHistory = async (
  userId: string,
  limitCount: number = 20,
): Promise<Booking[]> => {
  try {
    const bookingsRef = collection(db, "bookings");
    const q = query(
      bookingsRef,
      where("userId", "==", userId),
      where("status", "in", ["completed", "cancelled"]),
      orderBy("createdAt", "desc"),
      limit(limitCount),
    );
    const querySnapshot = await getDocs(q);

    const bookings: Booking[] = [];
    querySnapshot.forEach((doc) => {
      bookings.push({ id: doc.id, ...doc.data() } as Booking);
    });

    return bookings;
  } catch (error) {
    console.error("Error getting booking history:", error);
    return [];
  }
};

// ============================================================================
// UPDATE BOOKINGS
// ============================================================================

/**
 * Update booking status
 */
export const updateBookingStatus = async (
  bookingId: string,
  status: Booking["status"],
): Promise<void> => {
  try {
    const bookingRef = doc(db, "bookings", bookingId);
    await updateDoc(bookingRef, {
      status: status,
      updatedAt: serverTimestamp(),
    });
    console.log(`✅ Booking ${bookingId} status updated to: ${status}`);
  } catch (error) {
    console.error("Error updating booking status:", error);
    throw error;
  }
};

/**
 * Assign washer to mobile booking
 */
export const assignWasherToBooking = async (
  bookingId: string,
  washerId: string,
): Promise<void> => {
  try {
    const bookingRef = doc(db, "bookings", bookingId);
    await updateDoc(bookingRef, {
      washerId: washerId,
      status: "confirmed",
      updatedAt: serverTimestamp(),
    });
    console.log(`✅ Washer ${washerId} assigned to booking ${bookingId}`);
  } catch (error) {
    console.error("Error assigning washer:", error);
    throw error;
  }
};

/**
 * Update payment status for bay booking
 */
export const updateBayPaymentStatus = async (
  bookingId: string,
  paymentStatus: "pending" | "paid" | "failed",
): Promise<void> => {
  try {
    const bookingRef = doc(db, "bookings", bookingId);
    await updateDoc(bookingRef, {
      paymentStatus: paymentStatus,
      updatedAt: serverTimestamp(),
    });
    console.log(`✅ Booking ${bookingId} payment status: ${paymentStatus}`);
  } catch (error) {
    console.error("Error updating payment status:", error);
    throw error;
  }
};

/**
 * Cancel booking
 */
export const cancelBooking = async (
  bookingId: string,
  reason?: string,
): Promise<void> => {
  try {
    const bookingRef = doc(db, "bookings", bookingId);
    await updateDoc(bookingRef, {
      status: "cancelled",
      cancellationReason: reason || null,
      cancelledAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    console.log(`✅ Booking ${bookingId} cancelled`);
  } catch (error) {
    console.error("Error cancelling booking:", error);
    throw error;
  }
};

/**
 * Complete booking (mark as completed)
 */
export const completeBooking = async (
  bookingId: string,
  afterPhotos?: string[],
): Promise<void> => {
  try {
    const bookingRef = doc(db, "bookings", bookingId);
    await updateDoc(bookingRef, {
      status: "completed",
      completedAt: serverTimestamp(),
      afterPhotos: afterPhotos || [],
      updatedAt: serverTimestamp(),
    });
    console.log(`✅ Booking ${bookingId} completed`);
  } catch (error) {
    console.error("Error completing booking:", error);
    throw error;
  }
};

// ============================================================================
// CHECK CONFLICTS
// ============================================================================

/**
 * Check if user has overlapping bookings (for mobile wash)
 * Returns true if there's a conflict
 */
export const hasBookingConflict = async (
  userId: string,
  dateTime: Date,
  duration: number = 45,
): Promise<boolean> => {
  try {
    const startTime = new Date(dateTime);
    const endTime = new Date(startTime.getTime() + duration * 60000);

    const activeBookings = await getActiveBookings(userId);

    for (const booking of activeBookings) {
      // 🔥 Handle Firestore Timestamp
      let bookingStartDate;
      if (booking.dateTime instanceof Timestamp) {
        bookingStartDate = booking.dateTime.toDate();
      } else {
        bookingStartDate = new Date(booking.dateTime);
      }

      const bookingDuration = booking.type === "mobile" ? 45 : 30;
      const bookingEnd = new Date(
        bookingStartDate.getTime() + bookingDuration * 60000,
      );

      // Check if time ranges overlap
      if (startTime < bookingEnd && endTime > bookingStartDate) {
        console.log(`⚠️ Booking conflict detected with: ${booking.bookingRef}`);
        return true;
      }
    }

    return false;
  } catch (error) {
    console.error("Error checking booking conflict:", error);
    return false;
  }
};

// ============================================================================
// STATISTICS
// ============================================================================

/**
 * Get booking statistics for user
 */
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
    const now = Timestamp.now();
    const upcoming = allBookings.filter(
      (b) =>
        (b.status === "pending" || b.status === "confirmed") &&
        (b.dateTime instanceof Timestamp
          ? b.dateTime > now
          : new Date(b.dateTime) > new Date()),
    );

    const totalSpent = completed.reduce(
      (sum, booking) => sum + booking.total,
      0,
    );

    return {
      total: allBookings.length,
      completed: completed.length,
      cancelled: cancelled.length,
      upcoming: upcoming.length,
      totalSpent: totalSpent,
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
