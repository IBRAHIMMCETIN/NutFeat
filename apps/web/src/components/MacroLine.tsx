import { formatMacroLine } from "@nutfeat/shared";

/**
 * "472 kcal · Protein 25,0 g · Karbonhidrat 59,5 g · Yağ 15,5 g" satırı; her öğe kendi içinde
 * kırılmaz (sayı ile birim ayrılmaz), satır gerekirse yalnızca öğeler arasında alta geçer.
 */
export function MacroLine({
  macros,
  withKcal = true,
  className = "",
}: {
  macros: { kcal: number; protein: number; carbs: number; fat: number };
  withKcal?: boolean;
  className?: string;
}) {
  const parts = formatMacroLine(macros).split(" · ");
  const shown = withKcal ? parts : parts.slice(1);
  return (
    <p className={`num flex flex-wrap gap-x-1.5 ${className}`}>
      {shown.map((part, i) => (
        <span key={part} className="whitespace-nowrap">
          {part}
          {i < shown.length - 1 ? " ·" : ""}
        </span>
      ))}
    </p>
  );
}
