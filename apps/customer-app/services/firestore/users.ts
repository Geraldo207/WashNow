import bcrypt from "bcryptjs";
import firestore, {
  FirebaseFirestoreTypes,
} from "@react-native-firebase/firestore";
import { auth, db } from "../../config/firebase";

export interface PaymentMethod {
  id: string;
  type: "card" | "momo";
  isDefault: boolean;
  cardNumber?: string;
  cardHolder?: string;
  expiryDate?: string;
  provider?: "mtn" | "vodafone" | "airteltigo";
  providerName?: string;
  phoneNumber?: string;
}

export interface UserData {
  id?: string;
  userId?: string;
  uid?: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string | null;
  pinHash?: string;
  createdAt?: FirebaseFirestoreTypes.FieldValue | FirebaseFirestoreTypes.Timestamp;
  updatedAt?: FirebaseFirestoreTypes.FieldValue | FirebaseFirestoreTypes.Timestamp;
  rewardsPoints: number;
  rewardsTier: "Silver" | "Gold" | "Platinum";
  isPinSetup: boolean;
  termsAccepted: boolean;
  termsAcceptedAt?: FirebaseFirestoreTypes.FieldValue | FirebaseFirestoreTypes.Timestamp;
  paymentMethods?: PaymentMethod[];
}

const serverTimestamp = firestore.FieldValue.serverTimestamp;

export const hashPin = async (pin: string): Promise<string> => {
  const pinString = String(pin ?? "");
  if (!/^\d{4}$/.test(pinString)) {
    throw new Error("PIN must be a 4-digit code.");
  }

  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(pinString, salt);
};

export const verifyPin = async (
  pin: string,
  hash: string,
): Promise<boolean> => {
  const pinString = String(pin ?? "");
  const hashString = String(hash ?? "");
  if (!pinString || !hashString) return false;

  return bcrypt.compare(pinString, hashString);
};

export const saveUserToFirestore = async (userData: {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string | null;
}): Promise<string> => {
  const currentUser = auth.currentUser;

  if (!currentUser) {
    throw new Error("No authenticated user found");
  }

  const userId = currentUser.uid;
  const userPayload: Omit<UserData, "id"> = {
    userId,
    uid: userId,
    ...userData,
    phone: currentUser.phoneNumber || userData.phone,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    rewardsPoints: 0,
    rewardsTier: "Silver",
    isPinSetup: false,
    termsAccepted: false,
    paymentMethods: [],
  };

  await db.collection("users").doc(userId).set(userPayload, { merge: true });
  return userId;
};

export const updateUserEmail = async (
  userId: string,
  email: string,
): Promise<void> => {
  await db.collection("users").doc(userId).update({
    email,
    updatedAt: serverTimestamp(),
  });
};

export const saveUserPin = async (
  userId: string,
  pin: string,
): Promise<void> => {
  const hashedPin = await hashPin(pin);
  await db.collection("users").doc(userId).update({
    pinHash: hashedPin,
    isPinSetup: true,
    updatedAt: serverTimestamp(),
  });
};

export const acceptTerms = async (userId: string): Promise<void> => {
  await db.collection("users").doc(userId).update({
    termsAccepted: true,
    termsAcceptedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

export const addPaymentMethod = async (
  userId: string,
  paymentMethod: Omit<PaymentMethod, "id">,
): Promise<void> => {
  const userRef = db.collection("users").doc(userId);
  const userDoc = await userRef.get();

  if (!userDoc.exists()) {
    throw new Error("User not found");
  }

  const currentMethods = (userDoc.data()?.paymentMethods || []) as PaymentMethod[];
  const newMethod: PaymentMethod = {
    ...paymentMethod,
    id: Date.now().toString(),
    isDefault: currentMethods.length === 0 ? true : paymentMethod.isDefault,
  };

  await userRef.update({
    paymentMethods: [...currentMethods, newMethod],
    updatedAt: serverTimestamp(),
  });
};

export const getUserFromFirestore = async (
  userId: string,
): Promise<UserData | null> => {
  try {
    const userSnap = await db.collection("users").doc(userId).get();
    return userSnap.exists()
      ? ({ id: userSnap.id, ...userSnap.data() } as UserData)
      : null;
  } catch (error) {
    console.error("Error getting user from Firestore:", error);
    return null;
  }
};

export const getCurrentUserData = async (): Promise<UserData | null> => {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;
  return getUserFromFirestore(currentUser.uid);
};

export const updateUserInFirestore = async (
  userId: string,
  updates: Partial<UserData>,
): Promise<void> => {
  await db.collection("users").doc(userId).update({
    ...updates,
    updatedAt: serverTimestamp(),
  });
};

export const userExistsInFirestore = async (
  userId: string,
): Promise<boolean> => {
  try {
    const userSnap = await db.collection("users").doc(userId).get();
    return userSnap.exists();
  } catch (error) {
    console.error("Error checking user existence:", error);
    return false;
  }
};

export const hasUserPinSetup = async (userId: string): Promise<boolean> => {
  try {
    const userSnap = await db.collection("users").doc(userId).get();
    return userSnap.exists() && userSnap.data()?.isPinSetup === true;
  } catch (error) {
    console.error("Error checking PIN setup:", error);
    return false;
  }
};

export const verifyCurrentUserPin = async (pin: string): Promise<boolean> => {
  const currentUser = auth.currentUser;
  if (!currentUser) return false;

  const user = await getUserFromFirestore(currentUser.uid);
  if (!user?.pinHash) return false;

  return verifyPin(pin, user.pinHash);
};

export const updateRewardsPoints = async (
  userId: string,
  points: number,
): Promise<void> => {
  const userRef = db.collection("users").doc(userId);
  const userDoc = await userRef.get();

  if (!userDoc.exists()) return;

  const currentPoints = userDoc.data()?.rewardsPoints || 0;
  const newPoints = currentPoints + points;
  let tier: UserData["rewardsTier"] = "Silver";
  if (newPoints >= 5000) tier = "Platinum";
  else if (newPoints >= 1000) tier = "Gold";

  await userRef.update({
    rewardsPoints: newPoints,
    rewardsTier: tier,
    updatedAt: serverTimestamp(),
  });
};
