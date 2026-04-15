import {
    addDoc,
    collection,
    doc,
    getDoc,
    serverTimestamp,
    updateDoc
} from "firebase/firestore";
import { db } from "../../config/firebase";

// ============================================================================
// TYPES
// ============================================================================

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
  createdAt?: any;
  updatedAt?: any;
}

/**
 * Create a new job (before payment)
 */
export const createJob = async (
  jobData: Omit<Job, "id" | "createdAt" | "updatedAt" | "status">,
): Promise<string> => {
  try {
    const jobsRef = collection(db, "jobs");

    const newJob: Omit<Job, "id"> = {
      ...jobData,
      status: "pending",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(jobsRef, newJob);
    console.log("✅ Job created:", docRef.id);
    return docRef.id;
  } catch (error) {
    console.error("Error creating job:", error);
    throw error;
  }
};

/**
 * Get job by ID
 */
export const getJobById = async (jobId: string): Promise<Job | null> => {
  try {
    const jobRef = doc(db, "jobs", jobId);
    const jobSnap = await getDoc(jobRef);

    if (jobSnap.exists()) {
      return { id: jobSnap.id, ...jobSnap.data() } as Job;
    }
    return null;
  } catch (error) {
    console.error("Error getting job:", error);
    return null;
  }
};

/**
 * Accept a job (washer accepts)
 */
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
  try {
    const jobRef = doc(db, "jobs", jobId);
    await updateDoc(jobRef, {
      status: "accepted",
      washerId: washerData.washerId,
      washerName: washerData.washerName,
      washerRating: washerData.washerRating,
      washerPhone: washerData.washerPhone,
      washerVehicle: washerData.washerVehicle,
      eta: washerData.eta,
      distance: washerData.distance,
      updatedAt: serverTimestamp(),
    });
    console.log(`✅ Job ${jobId} accepted by washer ${washerData.washerId}`);
  } catch (error) {
    console.error("Error accepting job:", error);
    throw error;
  }
};

/**
 * Update job status
 */
export const updateJobStatus = async (
  jobId: string,
  status: Job["status"],
): Promise<void> => {
  try {
    const jobRef = doc(db, "jobs", jobId);
    await updateDoc(jobRef, {
      status: status,
      updatedAt: serverTimestamp(),
    });
    console.log(`✅ Job ${jobId} status updated to: ${status}`);
  } catch (error) {
    console.error("Error updating job status:", error);
    throw error;
  }
};
