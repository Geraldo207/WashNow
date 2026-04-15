import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    updateProfile,
    User,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "../config/firebase";

// User type
export interface WashNowUser {
  uid: string;
  phone: string;
  name: string;
  email?: string;
  pin: string; // Will be hashed in production
  userType: "customer" | "washer" | "admin";
  loyaltyPoints: number;
  profilePhotoUrl?: string;
  createdAt: Date;
}

/**
 * Register new user
 */
export const registerUser = async (
  phone: string,
  pin: string,
  name: string,
  email?: string,
): Promise<{ success: boolean; user?: User; error?: string }> => {
  try {
    // Create temporary email from phone for Firebase Auth
    const tempEmail = `${phone}@washnow.temp`;
    const tempPassword = pin + phone; // Combine PIN and phone for password

    // Create Firebase Auth user
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      tempEmail,
      tempPassword,
    );

    // Update profile with name
    await updateProfile(userCredential.user, {
      displayName: name,
    });

    // Create user document in Firestore
    const userData: WashNowUser = {
      uid: userCredential.user.uid,
      phone,
      name,
      email,
      pin, // In production, hash this with bcrypt
      userType: "customer",
      loyaltyPoints: 0,
      createdAt: new Date(),
    };

    await setDoc(doc(db, "users", userCredential.user.uid), userData);

    return { success: true, user: userCredential.user };
  } catch (error: any) {
    console.error("Registration error:", error);
    return { success: false, error: error.message };
  }
};

/**
 * Sign in user
 */
export const signInUser = async (
  phone: string,
  pin: string,
): Promise<{ success: boolean; user?: User; error?: string }> => {
  try {
    const tempEmail = `${phone}@washnow.temp`;
    const tempPassword = pin + phone;

    const userCredential = await signInWithEmailAndPassword(
      auth,
      tempEmail,
      tempPassword,
    );

    return { success: true, user: userCredential.user };
  } catch (error: any) {
    console.error("Sign in error:", error);
    return { success: false, error: "Invalid phone number or PIN" };
  }
};

/**
 * Sign out user
 */
export const signOutUser = async (): Promise<{ success: boolean }> => {
  try {
    await signOut(auth);
    return { success: true };
  } catch (error) {
    console.error("Sign out error:", error);
    return { success: false };
  }
};

/**
 * Get user data from Firestore
 */
export const getUserData = async (uid: string): Promise<WashNowUser | null> => {
  try {
    const userDoc = await getDoc(doc(db, "users", uid));
    if (userDoc.exists()) {
      return userDoc.data() as WashNowUser;
    }
    return null;
  } catch (error) {
    console.error("Error fetching user data:", error);
    return null;
  }
};

/**
 * Get current user
 */
export const getCurrentUser = (): User | null => {
  return auth.currentUser;
};
