import bcrypt from "bcryptjs";
import {
    doc,
    getDoc,
    serverTimestamp,
    setDoc,
    updateDoc,
} from "firebase/firestore";
import { auth, db } from "../../config/firebase";

export interface PaymentMethod {
  id: string;
  type: "card" | "momo";
  isDefault: boolean;
  // For card
  cardNumber?: string;
  cardHolder?: string;
  expiryDate?: string;
  // For mobile money
  provider?: "mtn" | "vodafone" | "airteltigo";
  providerName?: string;
  phoneNumber?: string;
}

export interface UserData {
  id?: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string | null;
  pinHash?: string;
  createdAt?: any;
  updatedAt?: any;
  rewardsPoints: number;
  rewardsTier: "Silver" | "Gold" | "Platinum";
  isPinSetup: boolean;
  termsAccepted: boolean;
  termsAcceptedAt?: any;
  paymentMethods?: PaymentMethod[];
}

/**
 * Hash PIN using bcrypt
 */
export const hashPin = async (pin: string): Promise<string> => {
  const saltRounds = 10;
  return await bcrypt.hash(pin, saltRounds);
};

/**
 * Verify PIN against stored hash
 */
export const verifyPin = async (
  pin: string,
  hash: string,
): Promise<boolean> => {
  return await bcrypt.compare(pin, hash);
};

/**
 * Save user data to Firestore after successful sign up
 */
export const saveUserToFirestore = async (userData: {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string | null;
}): Promise<string> => {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      throw new Error("No authenticated user found");
    }

    const userId = currentUser.uid;
    const userRef = doc(db, "users", userId);

    const userPayload = {
      ...userData,
      phone: currentUser.phoneNumber || userData.phone,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      rewardsPoints: 0,
      rewardsTier: "Silver" as const,
      isPinSetup: false,
      termsAccepted: false,
      paymentMethods: [],
    };

    await setDoc(userRef, userPayload);

    console.log("✅ User saved to Firestore:", userId);
    return userId;
  } catch (error) {
    console.error("Error saving user to Firestore:", error);
    throw error;
  }
};

/**
 * Update user email
 */
export const updateUserEmail = async (
  userId: string,
  email: string,
): Promise<void> => {
  try {
    const userRef = doc(db, "users", userId);
    await updateDoc(userRef, {
      email: email,
      updatedAt: serverTimestamp(),
    });
    console.log("✅ Email updated for user:", userId);
  } catch (error) {
    console.error("Error updating email:", error);
    throw error;
  }
};

/**
 * Save user's PIN to Firestore
 */
export const saveUserPin = async (
  userId: string,
  pin: string,
): Promise<void> => {
  try {
    const hashedPin = await hashPin(pin);
    const userRef = doc(db, "users", userId);

    await updateDoc(userRef, {
      pinHash: hashedPin,
      isPinSetup: true,
      updatedAt: serverTimestamp(),
    });

    console.log("✅ PIN saved for user:", userId);
  } catch (error) {
    console.error("Error saving PIN:", error);
    throw error;
  }
};

/**
 * Accept terms and conditions
 */
export const acceptTerms = async (userId: string): Promise<void> => {
  try {
    const userRef = doc(db, "users", userId);
    await updateDoc(userRef, {
      termsAccepted: true,
      termsAcceptedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    console.log("✅ Terms accepted for user:", userId);
  } catch (error) {
    console.error("Error accepting terms:", error);
    throw error;
  }
};

/**
 * Add payment method to user
 */
export const addPaymentMethod = async (
  userId: string,
  paymentMethod: Omit<PaymentMethod, "id">,
): Promise<void> => {
  try {
    const userRef = doc(db, "users", userId);
    const userDoc = await getDoc(userRef);

    if (userDoc.exists()) {
      const currentMethods = userDoc.data().paymentMethods || [];
      const newMethod = {
        ...paymentMethod,
        id: Date.now().toString(),
      };

      // If this is the first method, set as default
      if (currentMethods.length === 0) {
        newMethod.isDefault = true;
      }

      await updateDoc(userRef, {
        paymentMethods: [...currentMethods, newMethod],
        updatedAt: serverTimestamp(),
      });

      console.log("✅ Payment method added for user:", userId);
    }
  } catch (error) {
    console.error("Error adding payment method:", error);
    throw error;
  }
};

/**
 * Get user data from Firestore
 */
export const getUserFromFirestore = async (
  userId: string,
): Promise<UserData | null> => {
  try {
    const userRef = doc(db, "users", userId);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      return { id: userSnap.id, ...userSnap.data() } as UserData;
    }
    return null;
  } catch (error) {
    console.error("Error getting user from Firestore:", error);
    return null;
  }
};

/**
 * Get current user data (using currently logged in user)
 */
export const getCurrentUserData = async (): Promise<UserData | null> => {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) return null;
    return await getUserFromFirestore(currentUser.uid);
  } catch (error) {
    console.error("Error getting current user data:", error);
    return null;
  }
};

/**
 * Update user data
 */
export const updateUserInFirestore = async (
  userId: string,
  updates: Partial<UserData>,
): Promise<void> => {
  try {
    const userRef = doc(db, "users", userId);
    await updateDoc(userRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    });
    console.log("✅ User updated in Firestore");
  } catch (error) {
    console.error("Error updating user in Firestore:", error);
    throw error;
  }
};

/**
 * Check if user exists in Firestore
 */
export const userExistsInFirestore = async (
  userId: string,
): Promise<boolean> => {
  try {
    const userRef = doc(db, "users", userId);
    const userSnap = await getDoc(userRef);
    return userSnap.exists();
  } catch (error) {
    console.error("Error checking user existence:", error);
    return false;
  }
};

/**
 * Check if user has PIN set up
 */
export const hasUserPinSetup = async (userId: string): Promise<boolean> => {
  try {
    const userRef = doc(db, "users", userId);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      const data = userSnap.data();
      return data.isPinSetup === true;
    }
    return false;
  } catch (error) {
    console.error("Error checking PIN setup:", error);
    return false;
  }
};

/**
 * Update rewards points
 */
export const updateRewardsPoints = async (
  userId: string,
  points: number,
): Promise<void> => {
  try {
    const userRef = doc(db, "users", userId);
    const userDoc = await getDoc(userRef);

    if (userDoc.exists()) {
      const currentPoints = userDoc.data().rewardsPoints || 0;
      const newPoints = currentPoints + points;

      // Determine tier based on points
      let tier: "Silver" | "Gold" | "Platinum" = "Silver";
      if (newPoints >= 5000) tier = "Platinum";
      else if (newPoints >= 1000) tier = "Gold";

      await updateDoc(userRef, {
        rewardsPoints: newPoints,
        rewardsTier: tier,
        updatedAt: serverTimestamp(),
      });

      console.log(
        `✅ Rewards updated: +${points} points, now ${newPoints} (${tier})`,
      );
    }
  } catch (error) {
    console.error("Error updating rewards:", error);
    throw error;
  }
};
