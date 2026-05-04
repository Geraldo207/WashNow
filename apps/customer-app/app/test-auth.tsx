import type { FirebaseAuthTypes } from "@react-native-firebase/auth";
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
  const [confirmation, setConfirmation] =
    useState<FirebaseAuthTypes.ConfirmationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"phone" | "code">("phone");

  const sendOTP = async () => {
    if (!phone) {
      Alert.alert("Error", "Enter phone number");
      return;
    }

    setLoading(true);
    try {
      const result = await auth.signInWithPhoneNumber(phone);
      setConfirmation(result);
      setStep("code");
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "Could not send code",
      );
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
      if (!confirmation) throw new Error("Request a new code first.");
      const userCredential = await confirmation.confirm(code);
      if (!userCredential) throw new Error("Could not verify code.");
      Alert.alert("Success", `Logged in as ${userCredential.user.phoneNumber}`);
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "Could not verify code",
      );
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
            placeholderTextColor="#6B7280"
          />
          <TouchableOpacity
            style={styles.button}
            onPress={sendOTP}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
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
            placeholderTextColor="#6B7280"
            keyboardType="number-pad"
            maxLength={6}
          />
          <TouchableOpacity
            style={styles.button}
            onPress={verifyCode}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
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
    backgroundColor: "#FFFFFF",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#000000",
    textAlign: "center",
    marginBottom: 40,
  },
  input: {
    borderWidth: 1,
    borderColor: "#000000",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: "#000000",
    backgroundColor: "#000000",
    marginBottom: 20,
  },
  button: {
    backgroundColor: "#000000",
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  phoneText: {
    color: "#000000",
    textAlign: "center",
    marginBottom: 20,
  },
  backText: {
    color: "#276EF1",
    textAlign: "center",
    marginTop: 20,
  },
});
