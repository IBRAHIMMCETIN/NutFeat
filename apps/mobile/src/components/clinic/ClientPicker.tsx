import { Feather } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { FlatList, Modal, Pressable, Text, TextInput, View } from "react-native";
import { searchKey } from "../../lib/clinic";
import { useClinicClients } from "../../lib/clinic-queries";
import { tapHaptic } from "../../lib/haptics";
import { Avatar } from "../Avatar";
import { Loading, clinic, cs } from "./ClinicUI";

/** Aranabilir danışan seçici (yeni mesaj / yeni randevu). */
export function ClientPicker({
  visible,
  title,
  onClose,
  onSelect,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  onSelect: (client: { clientId: string; fullName: string }) => void;
}) {
  const clients = useClinicClients();
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const k = searchKey(q);
    return clients.items
      .filter((c) => !k || searchKey(c.fullName).includes(k))
      .sort((a, b) => a.fullName.localeCompare(b.fullName, "tr-TR"));
  }, [clients.items, q]);
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: clinic.bg, padding: 20, gap: 14 }}>
        <View style={[cs.row, { justifyContent: "space-between" }]}>
          <Text className="font-serif text-text-primary" style={{ fontSize: 22 }}>
            {title}
          </Text>
          <Pressable
            onPress={onClose}
            accessibilityLabel="Kapat"
            hitSlop={10}
            style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
          >
            <Feather name="x" size={22} color={clinic.text} />
          </Pressable>
        </View>
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Danışan ara"
          placeholderTextColor="#6B605680"
          accessibilityLabel="Danışan ara"
          style={cs.input}
          autoFocus
        />
        {clients.isLoading && <Loading />}
        <FlatList
          data={list}
          keyExtractor={(c) => c.clientId}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: 8, paddingBottom: 40 }}
          onEndReached={() =>
            clients.hasNextPage && !clients.isFetchingNextPage && void clients.fetchNextPage()
          }
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                tapHaptic();
                onSelect({ clientId: item.clientId, fullName: item.fullName });
              }}
              style={[cs.card, cs.row, { paddingVertical: 12 }]}
            >
              <Avatar name={item.fullName} uri={item.avatarUrl} size="sm" />
              <Text className="font-sans-medium text-text-primary" style={{ flex: 1, fontSize: 15 }}>
                {item.fullName}
              </Text>
              <Feather name="chevron-right" size={18} color={clinic.muted} />
            </Pressable>
          )}
        />
      </View>
    </Modal>
  );
}
