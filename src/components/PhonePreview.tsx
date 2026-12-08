import { Bell, BookOpen, Calendar, Clock, MapPin, Search, Sparkles, Users, Utensils } from "lucide-react";
import { featureByCode } from "@/lib/content";
import type { CustomFeature } from "@/lib/rounds";

const ICONS = { F01: MapPin, F02: BookOpen, F03: Calendar, F04: Utensils, F05: Search, F06: Clock, F07: Users, F08: Bell } as const;

export function PhonePreview({
  name,
  features,
  topThree,
  customFeatures = [],
}: {
  name: string;
  features: string[];
  topThree: string[];
  customFeatures?: CustomFeature[];
}) {
  const customMap = new Map(customFeatures.map((cf) => [cf.code, cf]));
  const ordered = [...topThree.filter((c) => features.includes(c)), ...features.filter((c) => !topThree.includes(c))];
  return (
    <figure className="mx-auto w-[270px] max-w-full" aria-label="Preview of your product">
      <div className="rounded-[2.2rem] border-[6px] border-slate-700 bg-slate-950 p-2">
        <div className="overflow-hidden rounded-[1.5rem] bg-[#101a32]">
          <div className="bg-gradient-to-r from-orange-500 to-blue-600 px-4 py-4">
            <p className="break-words text-base font-bold">{name.trim() || "Your product"}</p>
            <p className="text-[11px] text-white/85">Campus companion</p>
          </div>
          <div className="max-h-[360px] space-y-2 overflow-y-auto p-3">
            {ordered.length === 0 && <p className="py-8 text-center text-xs text-slate-400">Select features to see your app.</p>}
            {ordered.map((code) => {
              const builtIn = featureByCode.get(code);
              const custom = customMap.get(code);
              if (!builtIn && !custom) return null;
              const Icon = builtIn ? ICONS[code as keyof typeof ICONS] : Sparkles;
              const rank = topThree.indexOf(code);
              return (
                <div key={code} className="rounded-xl border border-slate-700 bg-slate-900/80 p-2.5">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0 text-sky-300" />
                    <span className="flex-1 text-xs font-bold">{builtIn ? builtIn.name : custom!.name}</span>
                    {rank >= 0 && <span className="text-[10px] font-bold text-orange-300">#{rank + 1}</span>}
                  </div>
                  <p className="mt-1 text-[10px] text-slate-400">
                    {builtIn ? builtIn.sample : custom!.detail || "Custom student solution"}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </figure>
  );
}
