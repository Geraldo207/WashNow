import {
    addDoc,
    collection,
    doc,
    getDocs,
    query,
    serverTimestamp,
    updateDoc,
    where,
} from "firebase/firestore";
import { db } from "../../config/firebase";

export interface Vehicle {
  id: string;
  userId: string;
  make: string;
  model: string;
  year: number;
  color: string;
  licensePlate: string;
  type: "sedan" | "suv" | "truck" | "motorcycle";
  isPrimary: boolean;
  photoUrl?: string;
  createdAt: any;
  updatedAt: any;
}

/**
 * Add a vehicle to user's garage
 */
export const addVehicleToGarage = async (
  vehicleData: Omit<Vehicle, "id" | "createdAt" | "updatedAt">,
): Promise<string> => {
  try {
    const vehiclesRef = collection(db, "vehicles");

    // If this vehicle is set as primary, update other vehicles to not be primary
    if (vehicleData.isPrimary) {
      const q = query(vehiclesRef, where("userId", "==", vehicleData.userId));
      const querySnapshot = await getDocs(q);

      const updatePromises = querySnapshot.docs.map(async (docSnapshot) => {
        if (docSnapshot.data().isPrimary) {
          await updateDoc(doc(db, "vehicles", docSnapshot.id), {
            isPrimary: false,
            updatedAt: serverTimestamp(),
          });
        }
      });

      await Promise.all(updatePromises);
    }

    const docRef = await addDoc(vehiclesRef, {
      ...vehicleData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    console.log("✅ Vehicle added with ID:", docRef.id);
    return docRef.id;
  } catch (error) {
    console.error("Error adding vehicle:", error);
    throw error;
  }
};

/**
 * Get all vehicles for a user
 */
export const getUserVehicles = async (userId: string): Promise<Vehicle[]> => {
  try {
    const vehiclesRef = collection(db, "vehicles");
    const q = query(vehiclesRef, where("userId", "==", userId));
    const querySnapshot = await getDocs(q);

    const vehicles: Vehicle[] = [];
    querySnapshot.forEach((doc) => {
      vehicles.push({ id: doc.id, ...doc.data() } as Vehicle);
    });

    // Sort: primary first, then by make
    return vehicles.sort((a, b) => {
      if (a.isPrimary) return -1;
      if (b.isPrimary) return 1;
      return a.make.localeCompare(b.make);
    });
  } catch (error) {
    console.error("Error getting user vehicles:", error);
    return [];
  }
};
