import firestore, {
  FirebaseFirestoreTypes,
} from "@react-native-firebase/firestore";
import { db } from "../../config/firebase";

export interface Payment {
  id: string;
  bookingId: string;
  userId: string;
  amount: number;
  paymentMethod: "mobile-money" | "card";
  status: "pending" | "processing" | "success" | "failed";
  transactionId?: string;
  createdAt?: FirebaseFirestoreTypes.FieldValue | FirebaseFirestoreTypes.Timestamp;
  updatedAt?: FirebaseFirestoreTypes.FieldValue | FirebaseFirestoreTypes.Timestamp;
}

const serverTimestamp = firestore.FieldValue.serverTimestamp;

export const createPayment = async (
  paymentData: Omit<Payment, "id" | "createdAt" | "updatedAt" | "status">,
): Promise<string> => {
  const docRef = await db.collection("payments").add({
    ...paymentData,
    status: "pending",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
};

export const updatePaymentStatus = async (
  paymentId: string,
  status: Payment["status"],
  transactionId?: string,
): Promise<void> => {
  await db
    .collection("payments")
    .doc(paymentId)
    .update({
      status,
      updatedAt: serverTimestamp(),
      ...(transactionId ? { transactionId } : {}),
    });
};

export const getPaymentById = async (
  paymentId: string,
): Promise<Payment | null> => {
  try {
    const paymentSnap = await db.collection("payments").doc(paymentId).get();
    return paymentSnap.exists()
      ? ({ id: paymentSnap.id, ...paymentSnap.data() } as Payment)
      : null;
  } catch (error) {
    console.error("Error getting payment:", error);
    return null;
  }
};
