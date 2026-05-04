import firestore, {
  FirebaseFirestoreTypes,
} from "@react-native-firebase/firestore";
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
  createdAt: FirebaseFirestoreTypes.FieldValue | FirebaseFirestoreTypes.Timestamp;
  updatedAt: FirebaseFirestoreTypes.FieldValue | FirebaseFirestoreTypes.Timestamp;
}

const serverTimestamp = firestore.FieldValue.serverTimestamp;

export const addVehicleToGarage = async (
  vehicleData: Omit<Vehicle, "id" | "createdAt" | "updatedAt">,
): Promise<string> => {
  const vehiclesRef = db.collection("vehicles");

  if (vehicleData.isPrimary) {
    const querySnapshot = await vehiclesRef
      .where("userId", "==", vehicleData.userId)
      .get();

    await Promise.all(
      querySnapshot.docs
        .filter((docSnapshot) => docSnapshot.data().isPrimary)
        .map((docSnapshot) =>
          vehiclesRef.doc(docSnapshot.id).update({
            isPrimary: false,
            updatedAt: serverTimestamp(),
          }),
        ),
    );
  }

  const docRef = await vehiclesRef.add({
    ...vehicleData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
};

export const getUserVehicles = async (userId: string): Promise<Vehicle[]> => {
  try {
    const querySnapshot = await db
      .collection("vehicles")
      .where("userId", "==", userId)
      .get();

    const vehicles = querySnapshot.docs.map(
      (docSnapshot) =>
        ({ id: docSnapshot.id, ...docSnapshot.data() }) as Vehicle,
    );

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

export const getVehicleById = async (
  vehicleId: string,
): Promise<Vehicle | null> => {
  try {
    const doc = await db.collection("vehicles").doc(vehicleId).get();
    return doc.exists() ? ({ id: doc.id, ...doc.data() } as Vehicle) : null;
  } catch (error) {
    console.error("Error getting vehicle:", error);
    return null;
  }
};

export const updateVehicleInGarage = async (
  vehicleId: string,
  vehicleData: Partial<Omit<Vehicle, "id" | "createdAt" | "updatedAt">>,
): Promise<void> => {
  const vehiclesRef = db.collection("vehicles");

  if (vehicleData.isPrimary && vehicleData.userId) {
    const querySnapshot = await vehiclesRef
      .where("userId", "==", vehicleData.userId)
      .get();

    await Promise.all(
      querySnapshot.docs
        .filter((docSnapshot) => docSnapshot.id !== vehicleId)
        .filter((docSnapshot) => docSnapshot.data().isPrimary)
        .map((docSnapshot) =>
          vehiclesRef.doc(docSnapshot.id).update({
            isPrimary: false,
            updatedAt: serverTimestamp(),
          }),
        ),
    );
  }

  await vehiclesRef.doc(vehicleId).update({
    ...vehicleData,
    updatedAt: serverTimestamp(),
  });
};

export const deleteVehicleFromGarage = async (
  vehicleId: string,
): Promise<void> => {
  await db.collection("vehicles").doc(vehicleId).delete();
};
