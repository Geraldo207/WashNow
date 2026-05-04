import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

export default function MessageThreadRedirect() {
  const params = useLocalSearchParams<{
    chatId?: string;
    type?: string;
    washerName?: string;
    bookingRef?: string;
  }>();

  useEffect(() => {
    router.replace({
      pathname: "/chat",
      params: {
        chatId: params.chatId || "support_active",
        type: params.type || "washer",
        title: params.washerName || undefined,
        bookingRef: params.bookingRef || undefined,
      },
    });
  }, [params.bookingRef, params.chatId, params.type, params.washerName]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#050505" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
});
