import firestore, {
  FirebaseFirestoreTypes,
} from "@react-native-firebase/firestore";
import { db } from "../../config/firebase";

export interface Job {
  id: string;
  userId: string;
  vehicleId: string;
  vehicleName: string;
  vehicleType: string;
  packageId: string;
  packageName: string;
  packagePrice: number;
  serviceFee: number;
  tax: number;
  total: number;
  dateTime: string;
  location: {
    address: string;
    coordinates: { lat: number; lng: number };
    instructions: string;
  };
  paymentMethod: "mobile-money" | "card" | "cash";
  promoCode?: string;
  discountAmount?: number;
  status: "pending" | "accepted" | "rejected" | "expired";
  washerId?: string;
  washerName?: string;
  washerRating?: number;
  washerPhone?: string;
  washerVehicle?: string;
  eta?: number;
  distance?: number;
  createdAt?: FirebaseFirestoreTypes.FieldValue | FirebaseFirestoreTypes.Timestamp;
  updatedAt?: FirebaseFirestoreTypes.FieldValue | FirebaseFirestoreTypes.Timestamp;
}

const serverTimestamp = firestore.FieldValue.serverTimestamp;

export const createJob = async (
  jobData: Omit<Job, "id" | "createdAt" | "updatedAt" | "status">,
): Promise<string> => {
  const docRef = await db.collection("jobs").add({
    ...jobData,
    status: "pending",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
};

export const getJobById = async (jobId: string): Promise<Job | null> => {
  try {
    const jobSnap = await db.collection("jobs").doc(jobId).get();
    return jobSnap.exists()
      ? ({ id: jobSnap.id, ...jobSnap.data() } as Job)
      : null;
  } catch (error) {
    console.error("Error getting job:", error);
    return null;
  }
};

export const acceptJob = async (
  jobId: string,
  washerData: {
    washerId: string;
    washerName: string;
    washerRating: number;
    washerPhone: string;
    washerVehicle: string;
    eta: number;
    distance: number;
  },
): Promise<void> => {
  await db.collection("jobs").doc(jobId).update({
    status: "accepted",
    ...washerData,
    updatedAt: serverTimestamp(),
  });
};

export const updateJobStatus = async (
  jobId: string,
  status: Job["status"],
): Promise<void> => {
  await db.collection("jobs").doc(jobId).update({
    status,
    updatedAt: serverTimestamp(),
  });
};
