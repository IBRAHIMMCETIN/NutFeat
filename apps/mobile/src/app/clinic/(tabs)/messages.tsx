import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ClientPicker } from "../../../components/clinic/ClientPicker";
import {
  ClinicHeader,
  EmptyBlock,
  ErrorNote,
  Loading,
  clinic,
  cs,
} from "../../../components/clinic/ClinicUI";
import { Avatar } from "../../../components/Avatar";
import { relativeTimeTr } from "../../../lib/clinic";
import { useMessageThreads } from "../../../lib/clinic-queries";
import { tapHaptic } from "../../../lib/haptics";

/** Mesajlar: danışan konuşmaları (en yeni üstte), okunmamış rozetleri ve yeni mesaj başlatma. */
export default function ClinicMessagesScreen() {
  const router = useRouter();
  const threads = useMessageThreads();
  const [picking, setPicking] = useState(false);
  const items = [...(threads.data?.items ?? [])].sort((a, b) =>
    b.lastMessageAt.localeCompare(a.lastMessageAt),
  );
  const now = new Date();
  const open = (clientId: string) => router.push(`/clinic/chat/${clientId}` as never);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: clinic.bg }} edges={["top"]}>
      <ClinicHeader
        eyebrow={threads.data?.totalUnread ? `${threads.data.totalUnread} okunmamış` : "Gelen kutusu"}
        title="Mesajlar"
        right={
          <Pressable
            onPress={() => setPicking(true)}
            accessibilityRole="button"
            accessibilityLabel="Yeni mesaj"
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: clinic.goldDark,
            }}
          >
            <Feather name="edit" size={18} color="#FFF" />
          </Pressable>
        }
      />
      <ClientPicker
        visible={picking}
        title="Yeni Mesaj"
        onClose={() => setPicking(false)}
        onSelect={(c) => {
          setPicking(false);
          open(c.clientId);
        }}
      />
      <FlatList
        data={items}
        keyExtractor={(t) => t.clientId}
        contentContainerStyle={{ gap: 10, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40 }}
        refreshing={threads.isRefetching}
        onRefresh={() => void threads.refetch()}
        ListHeaderComponent={<ErrorNote error={threads.error} />}
        ListEmptyComponent={
          threads.isLoading ? (
            <Loading />
          ) : (
            <EmptyBlock icon="message-circle" title="Henüz konuşma yok">
              Sağ üstteki kalemle bir danışana ilk mesajınızı yazabilirsiniz.
            </EmptyBlock>
          )
        }
        renderItem={({ item: t }) => {
          const unread = t.unreadByDietitian;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t.clientName}${unread ? `, ${unread} okunmamış mesaj` : ""}`}
              onPress={() => {
                tapHaptic();
                open(t.clientId);
              }}
              style={({ pressed }) => [cs.card, cs.row, { opacity: pressed ? 0.85 : 1 }]}
            >
              <Avatar name={t.clientName} size="md" />
              <View style={{ flex: 1, gap: 3 }}>
                <View style={[cs.row, { justifyContent: "space-between", gap: 8 }]}>
                  <Text
                    className={
                      unread ? "font-sans-semibold text-text-primary" : "font-sans-medium text-text-primary"
                    }
                    style={{ fontSize: 15, flex: 1 }}
                    numberOfLines={1}
                  >
                    {t.clientName}
                  </Text>
                  <Text className="font-sans text-text-secondary" style={{ fontSize: 11 }}>
                    {relativeTimeTr(t.lastMessageAt, now)}
                  </Text>
                </View>
                <View style={[cs.row, { gap: 8 }]}>
                  <Text
                    className="font-sans"
                    style={{ flex: 1, fontSize: 13, color: unread ? clinic.text : clinic.muted }}
                    numberOfLines={1}
                  >
                    {t.lastSenderRole === "DIETITIAN" ? "Siz: " : ""}
                    {t.lastMessageText}
                  </Text>
                  {unread > 0 && (
                    <View
                      style={{
                        minWidth: 22,
                        height: 22,
                        borderRadius: 11,
                        paddingHorizontal: 6,
                        backgroundColor: clinic.danger,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text className="font-sans-semibold" style={{ fontSize: 11, color: "#FFF" }}>
                        {unread > 99 ? "99+" : unread}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}
