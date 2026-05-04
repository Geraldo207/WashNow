import firestore, {
  FirebaseFirestoreTypes,
} from "@react-native-firebase/firestore";
import { db } from "../../config/firebase";

export type ThreadType = "washer" | "booking" | "offer" | "support" | "system";
export type MessageSenderType = "customer" | "washer" | "support" | "system";

export interface MessageThread {
  id: string;
  type: ThreadType;
  customerId?: string;
  bookingId?: string;
  washerId?: string;
  title: string;
  subject: string;
  preview: string;
  washerName?: string;
  washerPhone?: string;
  unreadByCustomer?: number;
  isActive?: boolean;
  lastMessageAt?: FirebaseFirestoreTypes.Timestamp;
  createdAt?: FirebaseFirestoreTypes.Timestamp;
  updatedAt?: FirebaseFirestoreTypes.Timestamp;
}

export interface ChatMessage {
  id: string;
  text: string;
  senderId: string;
  senderType: MessageSenderType;
  createdAt?: FirebaseFirestoreTypes.Timestamp;
  status?: "sending" | "sent" | "delivered" | "read";
}

export const getBookingChatId = (bookingId: string) => `booking_${bookingId}`;

const serverTimestamp = firestore.FieldValue.serverTimestamp;

const mapThread = (
  doc:
    | FirebaseFirestoreTypes.QueryDocumentSnapshot
    | FirebaseFirestoreTypes.DocumentSnapshot,
): MessageThread => ({ id: doc.id, ...doc.data() }) as MessageThread;

const mapMessage = (
  doc: FirebaseFirestoreTypes.QueryDocumentSnapshot,
): ChatMessage => ({ id: doc.id, ...doc.data() }) as ChatMessage;

export const getUserMessageThreads = async (
  customerId: string,
): Promise<MessageThread[]> => {
  try {
    const snapshot = await db
      .collection("messageThreads")
      .where("customerId", "==", customerId)
      .orderBy("lastMessageAt", "desc")
      .get();

    return snapshot.docs.map(mapThread);
  } catch (error) {
    console.error("Error getting message threads:", error);
    return [];
  }
};

export const getThreadById = async (
  chatId: string,
): Promise<MessageThread | null> => {
  try {
    const doc = await db.collection("messageThreads").doc(chatId).get();
    return doc.exists() ? mapThread(doc) : null;
  } catch (error) {
    console.error("Error getting message thread:", error);
    return null;
  }
};

export const getMessages = async (chatId: string): Promise<ChatMessage[]> => {
  try {
    const snapshot = await db
      .collection("messageThreads")
      .doc(chatId)
      .collection("messages")
      .orderBy("createdAt", "asc")
      .get();

    return snapshot.docs.map(mapMessage);
  } catch (error) {
    console.error("Error getting messages:", error);
    return [];
  }
};

export const ensureBookingMessageThread = async ({
  bookingId,
  customerId,
  washerId,
  washerName,
  washerPhone,
  bookingRef,
}: {
  bookingId: string;
  customerId: string;
  washerId?: string;
  washerName?: string;
  washerPhone?: string;
  bookingRef?: string;
}): Promise<string> => {
  const chatId = getBookingChatId(bookingId);
  const threadRef = db.collection("messageThreads").doc(chatId);
  const existing = await threadRef.get();

  const baseThread = {
    type: "washer" as ThreadType,
    bookingId,
    customerId,
    washerId: washerId || null,
    washerName: washerName || "Washer",
    washerPhone: washerPhone || "",
    title: `Your Washer - ${washerName || "Washer"}`,
    subject: bookingRef ? `Booking ${bookingRef}` : "Active wash",
    preview: "Message your washer about this booking.",
    unreadByCustomer: 0,
    isActive: true,
    updatedAt: serverTimestamp(),
  };

  if (existing.exists()) {
    await threadRef.set(baseThread, { merge: true });
    return chatId;
  }

  await threadRef.set({
    ...baseThread,
    createdAt: serverTimestamp(),
    lastMessageAt: serverTimestamp(),
  });

  return chatId;
};

export const sendMessage = async ({
  chatId,
  text,
  senderId,
  senderType,
}: {
  chatId: string;
  text: string;
  senderId: string;
  senderType: MessageSenderType;
}): Promise<void> => {
  const trimmed = text.trim();
  if (!trimmed) return;

  const threadRef = db.collection("messageThreads").doc(chatId);
  await threadRef.collection("messages").add({
    text: trimmed,
    senderId,
    senderType,
    status: "sent",
    createdAt: serverTimestamp(),
  });

  await threadRef.set(
    {
      preview: trimmed,
      lastMessageAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
};
