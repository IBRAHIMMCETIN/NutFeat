import type { ClientProfile } from "@nutfeat/shared";
import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useAuth } from "../lib/auth";
import { tapHaptic } from "../lib/haptics";
import { useMe } from "../lib/queries";
import { Avatar } from "./Avatar";
import { BrandBar } from "./Brand";

/**
 * Sağ üst profil avatarı: fotoğraf varsa görsel, yoksa ad-soyad baş harfli krem/altın rozet.
 * Dokununca tam kapsamlı Danışan Profili sayfası açılır.
 */
export function ProfileAvatarButton({ size = "sm" }: { size?: "sm" | "md" }) {
  const router = useRouter();
  const { state } = useAuth();
  const me = useMe();
  const profile = me.data?.profile as Pick<ClientProfile, "fullName"> | null | undefined;
  const name = profile?.fullName ?? (state.status === "signedIn" ? state.user.name : "") ?? "";
  return (
    <Pressable
      onPress={() => {
        tapHaptic();
        router.push("/profile");
      }}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Profilim"
      className="rounded-full border border-accent-gold/60 p-0.5"
    >
      <Avatar name={name || "N"} uri={me.data?.avatarUrl} size={size} />
    </Pressable>
  );
}

/** Danışan sekmelerinin üst çubuğu: solda marka, sağda (isteğe bağlı aksiyonlar +) profil avatarı. */
export function ClientTopBar({ children }: { children?: ReactNode }) {
  return (
    <View className="flex-row items-center justify-between">
      <BrandBar />
      <View className="flex-row items-center gap-3">
        {children}
        <ProfileAvatarButton />
      </View>
    </View>
  );
}
