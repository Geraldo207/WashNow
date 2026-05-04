import type { FirebaseAuthTypes } from "@react-native-firebase/auth";
import { auth } from "../config/firebase";

export let currentConfirmation: FirebaseAuthTypes.ConfirmationResult | null =
  null;

const formatPhoneNumber = (phone: string): string => {
  let cleaned = phone.replace(/[\s\-()]/g, "");

  if (cleaned.startsWith("+2330")) {
    cleaned = `+233${cleaned.substring(5)}`;
  }
  if (cleaned.startsWith("+2340")) {
    cleaned = `+234${cleaned.substring(5)}`;
  }
  if (!cleaned.startsWith("+")) {
    cleaned = `+${cleaned}`;
  }

  return cleaned;
};

const friendlyPhoneAuthError = (error: unknown): string => {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";
  const message =
    error instanceof Error ? error.message : "Failed to send verification code";

  if (code === "auth/invalid-phone-number") {
    return "Invalid phone number. Use format: +233XXXXXXXXX.";
  }
  if (code === "auth/too-many-requests") {
    return "Too many attempts. Please wait a few minutes.";
  }
  if (code === "auth/quota-exceeded") {
    return "SMS quota exceeded. Please try again later.";
  }
  if (code === "auth/invalid-verification-code") {
    return "Invalid code. Please try again.";
  }
  if (code === "auth/code-expired") {
    return "Code expired. Please request a new one.";
  }

  return message;
};

export const sendOTP = async (
  phoneNumber: string,
): Promise<{
  success: boolean;
  confirmation?: FirebaseAuthTypes.ConfirmationResult;
  phone?: string;
  error?: string;
}> => {
  try {
    const formattedPhone = formatPhoneNumber(phoneNumber);

    if (formattedPhone.length < 10) {
      return {
        success: false,
        error: "Phone number is too short. Please enter a valid number.",
      };
    }

    const confirmation = await auth.signInWithPhoneNumber(formattedPhone);
    currentConfirmation = confirmation;
    return { success: true, confirmation, phone: formattedPhone };
  } catch (error) {
    return {
      success: false,
      error: friendlyPhoneAuthError(error),
    };
  }
};

export const verifyOTP = async (
  confirmation: FirebaseAuthTypes.ConfirmationResult | null,
  code: string,
): Promise<{ success: boolean; userId?: string; error?: string }> => {
  try {
    if (!confirmation) {
      return {
        success: false,
        error: "No OTP request found. Please request a new code.",
      };
    }

    const userCredential = await confirmation.confirm(code);
    if (!userCredential) {
      return {
        success: false,
        error: "Invalid code. Please try again.",
      };
    }
    return {
      success: true,
      userId: userCredential.user.uid,
    };
  } catch (error) {
    return {
      success: false,
      error: friendlyPhoneAuthError(error),
    };
  }
};

export const resendOTP = async (
  phoneNumber: string,
): Promise<{
  success: boolean;
  confirmation?: FirebaseAuthTypes.ConfirmationResult;
  phone?: string;
  error?: string;
}> => {
  currentConfirmation = null;
  return sendOTP(phoneNumber);
};
