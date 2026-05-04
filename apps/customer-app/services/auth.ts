import type { FirebaseAuthTypes } from "@react-native-firebase/auth";
import firestore, {
  FirebaseFirestoreTypes,
} from "@react-native-firebase/firestore";
import { auth, db } from "../config/firebase";
import { hashPin, verifyPin } from "./firestore/users";

export interface WashNowUser {
  uid: string;
  phone: string;
  name: string;
  email?: string;
  pinHash: string;
  userType: "customer" | "washer" | "admin";
  loyaltyPoints: number;
  profilePhotoUrl?: string;
  createdAt: FirebaseFirestoreTypes.FieldValue;
}

export const registerUser = async (
  phone: string,
  pin: string,
  name: string,
  email?: string,
): Promise<{ success: boolean; user?: FirebaseAuthTypes.User; error?: string }> => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      return {
        success: false,
        error: "Please verify your phone number before creating a PIN.",
      };
    }

    const pinHash = await hashPin(pin);
    const userData: WashNowUser = {
      uid: currentUser.uid,
      phone,
      name,
      email,
      pinHash,
      userType: "customer",
      loyaltyPoints: 0,
      createdAt: firestore.FieldValue.serverTimestamp(),
    };

    await db.collection("users").doc(currentUser.uid).set(userData, {
      merge: true,
    });

    return { success: true, user: currentUser };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Registration failed";
    return { success: false, error: message };
  }
};

export const signInUser = async (
  phone: string,
  pin: string,
): Promise<{ success: boolean; user?: FirebaseAuthTypes.User; error?: string }> => {
  try {
    const snapshot = await db
      .collection("users")
      .where("phone", "==", phone)
      .limit(1)
      .get();

    const userDoc = snapshot.docs[0];
    const pinHash = userDoc?.data()?.pinHash;

    if (!userDoc || !pinHash || !(await verifyPin(pin, pinHash))) {
      return { success: false, error: "Invalid phone number or PIN" };
    }

    const currentUser = auth.currentUser;
    if (!currentUser || currentUser.uid !== userDoc.id) {
      return {
        success: false,
        error: "Please verify your phone number before signing in with PIN.",
      };
    }

    return { success: true, user: currentUser };
  } catch {
    return { success: false, error: "Invalid phone number or PIN" };
  }
};

export const signOutUser = async (): Promise<{ success: boolean }> => {
  try {
    await auth.signOut();
    return { success: true };
  } catch {
    return { success: false };
  }
};

export const getUserData = async (uid: string): Promise<WashNowUser | null> => {
  try {
    const userDoc = await db.collection("users").doc(uid).get();
    return userDoc.exists() ? (userDoc.data() as WashNowUser) : null;
  } catch {
    return null;
  }
};

export const getCurrentUser = (): FirebaseAuthTypes.User | null => {
  return auth.currentUser;
};
