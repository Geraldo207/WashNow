import { PhoneAuthProvider, signInWithCredential } from "firebase/auth";
import React, { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { auth } from "../config/firebase";

export default function TestAuthScreen() {
  const [phone, setPhone] = useState("+233555555555");
  const [code, setCode] = useState("");
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"phone" | "code">("phone");

  const sendOTP = async () => {
    if (!phone) {
      Alert.alert("Error", "Enter phone number");
      return;
    }

    setLoading(true);
    try {
      console.log("📱 Sending OTP to:", phone);

      // Directly create verificationId for test numbers
      const provider = new PhoneAuthProvider(auth);
      const id = await provider.verifyPhoneNumber(phone);

      console.log("✅ Verification ID:", id);
      setVerificationId(id);
      setStep("code");
    } catch (error: any) {
      console.error("❌ Error:", error);
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  const verifyCode = async () => {
    if (!code || code.length !== 6) {
      Alert.alert("Error", "Enter 6-digit code");
      return;
    }

    setLoading(true);
    try {
      console.log("🔐 Verifying code:", code);
      console.log("🔐 Using verificationId:", verificationId);

      const credential = PhoneAuthProvider.credential(verificationId!, code);
      const userCredential = await signInWithCredential(auth, credential);

      console.log("✅ Success! User:", userCredential.user.uid);
      Alert.alert("Success", `Logged in as ${userCredential.user.phoneNumber}`);
    } catch (error: any) {
      console.error("❌ Verification error:", error);
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Test Phone Auth</Text>

      {step === "phone" ? (
        <>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            placeholder="+233555555555"
            placeholderTextColor="#999"
          />
          <TouchableOpacity
            style={styles.button}
            onPress={sendOTP}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Send OTP</Text>
            )}
          </TouchableOpacity>
        </>
      ) : (
        <>
          <Text style={styles.phoneText}>Code sent to: {phone}</Text>
          <TextInput
            style={styles.input}
            value={code}
            onChangeText={setCode}
            placeholder="123456"
            placeholderTextColor="#999"
            keyboardType="number-pad"
            maxLength={6}
          />
          <TouchableOpacity
            style={styles.button}
            onPress={verifyCode}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Verify</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setStep("phone")}>
            <Text style={styles.backText}>Change number</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    backgroundColor: "#000",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
    marginBottom: 40,
  },
  input: {
    borderWidth: 1,
    borderColor: "#333",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: "#fff",
    backgroundColor: "#111",
    marginBottom: 20,
  },
  button: {
    backgroundColor: "#007AFF",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  phoneText: {
    color: "#fff",
    textAlign: "center",
    marginBottom: 20,
  },
  backText: {
    color: "#007AFF",
    textAlign: "center",
    marginTop: 20,
  },
});
