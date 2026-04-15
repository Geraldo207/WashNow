import {
    addDoc,
    collection,
    doc,
    getDoc,
    serverTimestamp,
    updateDoc,
} from "firebase/firestore";
import { db } from "../../config/firebase";

// ============================================================================
// TYPES
// ============================================================================

export interface Payment {
  id: string;
  bookingId: string;
  userId: string;
  amount: number;
  paymentMethod: "mobile-money" | "card";
  status: "pending" | "processing" | "success" | "failed";
  transactionId?: string;
  createdAt?: any;
  updatedAt?: any;
}

/**
 * Create a payment record (before processing)
 */
export const createPayment = async (
  paymentData: Omit<Payment, "id" | "createdAt" | "updatedAt" | "status">,
): Promise<string> => {
  try {
    const paymentsRef = collection(db, "payments");

    const newPayment: Omit<Payment, "id"> = {
      ...paymentData,
      status: "pending",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(paymentsRef, newPayment);
    console.log("✅ Payment record created:", docRef.id);
    return docRef.id;
  } catch (error) {
    console.error("Error creating payment:", error);
    throw error;
  }
};

/**
 * Update payment status
 */
export const updatePaymentStatus = async (
  paymentId: string,
  status: Payment["status"],
  transactionId?: string,
): Promise<void> => {
  try {
    const paymentRef = doc(db, "payments", paymentId);
    const updateData: any = {
      status: status,
      updatedAt: serverTimestamp(),
    };
    if (transactionId) {
      updateData.transactionId = transactionId;
    }
    await updateDoc(paymentRef, updateData);
    console.log(`✅ Payment ${paymentId} status: ${status}`);
  } catch (error) {
    console.error("Error updating payment:", error);
    throw error;
  }
};

/**
 * Get payment by ID
 */
export const getPaymentById = async (
  paymentId: string,
): Promise<Payment | null> => {
  try {
    const paymentRef = doc(db, "payments", paymentId);
    const paymentSnap = await getDoc(paymentRef);

    if (paymentSnap.exists()) {
      return { id: paymentSnap.id, ...paymentSnap.data() } as Payment;
    }
    return null;
  } catch (error) {
    console.error("Error getting payment:", error);
    return null;
  }
};
