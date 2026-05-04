import nativeAuth from "@react-native-firebase/auth";
import firestore from "@react-native-firebase/firestore";

export const firebaseConfig = {
  projectId: "washnow-4fd47",
  storageBucket: "washnow-4fd47.firebasestorage.app",
};

export const authInstance = nativeAuth();
export const authClient = authInstance;
export const auth = authInstance;
export const db = firestore();

export default { auth, db, firebaseConfig };
