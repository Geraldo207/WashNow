import auth from "@react-native-firebase/auth";

export let currentConfirmation: any = null;

/**
 * Format phone number to E.164 standard
 */
const formatPhoneNumber = (phone: string): string => {
  // Remove all spaces, dashes, parentheses
  let cleaned = phone.replace(/[\s\-\(\)]/g, "");

  // Remove any leading zeros after the country code
  if (cleaned.startsWith("+2330")) {
    cleaned = `+233${cleaned.substring(5)}`;
  }
  if (cleaned.startsWith("+2340")) {
    cleaned = `+234${cleaned.substring(5)}`;
  }

  // Ensure it starts with +
  if (!cleaned.startsWith("+")) {
    cleaned = `+${cleaned}`;
  }

  return cleaned;
};

/**
 * Send OTP using native Firebase SDK
 * @param phoneNumber - The phone number to send OTP to
 */
export const sendOTP = async (
  phoneNumber: string,
): Promise<{
  success: boolean;
  confirmation?: any;
  phone?: string;
  error?: string;
}> => {
  try {
    const formattedPhone = formatPhoneNumber(phoneNumber);
    console.log("📱 Sending OTP to:", formattedPhone);

    // Validate phone number length
    if (formattedPhone.length < 10) {
      return {
        success: false,
        error: "Phone number is too short. Please enter a valid number.",
      };
    }

    console.log("📱 Sending OTP with native Firebase SDK");
    const confirmation = await auth().signInWithPhoneNumber(formattedPhone);
    console.log("✅ OTP sent, confirmation received");
    currentConfirmation = confirmation;
    return { success: true, confirmation, phone: formattedPhone };
  } catch (error: any) {
    console.error("❌ Error sending OTP:", error);
    console.error("❌ Error code:", error.code);
    console.error("❌ Error message:", error.message);

    // Handle specific error codes
    if (error.code === "auth/invalid-phone-number") {
      return {
        success: false,
        error:
          "Invalid phone number. Use format: +233XXXXXXXXX (no leading zero after +233)",
      };
    }
    if (error.code === "auth/too-many-requests") {
      return {
        success: false,
        error: "Too many attempts. Please wait a few minutes.",
      };
    }
    if (error.code === "auth/quota-exceeded") {
      return {
        success: false,
        error: "SMS quota exceeded. Please use test numbers.",
      };
    }

    return {
      success: false,
      error: error.message || "Failed to send OTP",
    };
  }
};

/**
 * Verify OTP
 * @param confirmation - The confirmation object from sendOTP
 * @param code - The 6-digit code entered by the user
 */
export const verifyOTP = async (
  confirmation: any,
  code: string,
): Promise<{ success: boolean; userId?: string; error?: string }> => {
  try {
    console.log("🔐 Verifying OTP code:", code);

    if (!confirmation) {
      return {
        success: false,
        error: "No OTP request found. Please request a new code.",
      };
    }

    const userCredential = await confirmation.confirm(code);

    console.log("✅ OTP verified successfully");
    console.log("👤 User ID:", userCredential.user.uid);

    return {
      success: true,
      userId: userCredential.user.uid,
    };
  } catch (error: any) {
    console.error("❌ Error verifying OTP:", error);

    if (error.code === "auth/invalid-verification-code") {
      return {
        success: false,
        error: "Invalid code. Please try again.",
      };
    }
    if (error.code === "auth/code-expired") {
      return {
        success: false,
        error: "Code expired. Please request a new one.",
      };
    }

    return {
      success: false,
      error: error.message || "Invalid verification code",
    };
  }
};

/**
 * Resend OTP
 */
export const resendOTP = async (
  phoneNumber: string,
): Promise<{
  success: boolean;
  confirmation?: any;
  phone?: string;
  error?: string;
}> => {
  console.log("🔄 Resending OTP...");
  currentConfirmation = null;
  return await sendOTP(phoneNumber);
};
