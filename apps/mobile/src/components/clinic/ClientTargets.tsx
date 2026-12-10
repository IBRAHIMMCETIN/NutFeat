import type { DailyTargets } from "@nutfeat/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { useAuth } from "../../lib/auth";
import { TARGET_FIELDS, targetsFormToInput, targetsToForm, type TargetsForm } from "../../lib/clinic-review";
import { successHaptic } from "../../lib/haptics";
import { ClinicButton, ClinicCard, ClinicField, ErrorNote, Muted, SectionTitle } from "./ClinicUI";

/** Günlük hedefler (kalori, P/K/Y, su, adım): mobilden güncellenir, danışan ekranına anında yansır. */
export function ClientTargets({ clientId, targets }: { clientId: string; targets: DailyTargets }) {
  const { api } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState<TargetsForm>(() => targetsToForm(targets));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => setForm(targetsToForm(targets)), [targets]);

  const save = useMutation({
    mutationFn: (input: Parameters<typeof api.updateTargets>[1]) => api.updateTargets(clientId, input),
    onSuccess: () => {
      successHaptic();
      setSaved(true);
      void qc.invalidateQueries({ queryKey: ["clinic-client", clientId] });
      void qc.invalidateQueries({ queryKey: ["clinic-clients"] });
      void qc.invalidateQueries({ queryKey: ["clinic-summaries", clientId] });
    },
  });
  const submit = () => {
    setSaved(false);
    const r = targetsFormToInput(form, targets);
    if ("error" in r) return setError(r.error);
    setError(null);
    save.mutate(r.input);
  };

  const rows = [TARGET_FIELDS.slice(0, 2), TARGET_FIELDS.slice(2, 4), TARGET_FIELDS.slice(4, 6)];
  return (
    <ClinicCard>
      <SectionTitle>Günlük Hedefler</SectionTitle>
      {rows.map((row, i) => (
        <View key={i} style={{ flexDirection: "row", gap: 10 }}>
          {row.map((f) => (
            <ClinicField
              key={f.key}
              label={`${f.label} (${f.unit})`}
              value={form[f.key]}
              onChangeText={(v) => {
                setSaved(false);
                setForm((s) => ({ ...s, [f.key]: v }));
              }}
              keyboardType="decimal-pad"
              inputMode="decimal"
            />
          ))}
        </View>
      ))}
      <ErrorNote error={error ? new Error(error) : save.error} />
      {saved && <Muted>Hedefler güncellendi; danışanın günlük ekranına yansıdı.</Muted>}
      <ClinicButton title="Hedefleri Kaydet" icon="target" loading={save.isPending} onPress={submit} />
    </ClinicCard>
  );
}
