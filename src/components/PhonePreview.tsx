import {
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Heart,
  MapPin,
  Search,
  Shield,
  Sparkles,
  Tag,
  Ticket,
  Users,
  Utensils,
  Wallet,
} from "lucide-react";
import { featureByCode, getTopic, type FeatureIconKey, type TopicId } from "@/lib/content";
import type { CustomFeature } from "@/lib/rounds";

const ICONS: Record<FeatureIconKey, typeof Sparkles> = {
  "map-pin": MapPin,
  clock: Clock,
  search: Search,
  bell: Bell,
  users: Users,
  shield: Shield,
  wallet: Wallet,
  sparkles: Sparkles,
  calendar: Calendar,
  book: BookOpen,
  heart: Heart,
  ticket: Ticket,
  tag: Tag,
  utensils: Utensils,
  compass: Compass,
  check: CheckCircle2,
};

export function PhonePreview({
  topic,
  name,
  features,
  topThree,
  customFeatures = [],
}: {
  topic?: TopicId;
  name: string;
  features: string[];
  topThree: string[];
  customFeatures?: CustomFeature[];
}) {
  const scenario = getTopic(topic);
  const customMap = new Map(customFeatures.map((cf) => [cf.code, cf]));
  const ordered = [...topThree.filter((c) => features.includes(c)), ...features.filter((c) => !topThree.includes(c))];
  return (
    <figure className="mx-auto w-[270px] max-w-full" aria-label="Preview of your product">
      <div className="rounded-[2.2rem] border-[6px] border-slate-700 bg-slate-950 p-2">
        <div className="overflow-hidden rounded-[1.5rem] bg-[#101a32]">
          <div className={`bg-gradient-to-r px-4 py-4 ${scenario.gradient}`}>
            <p className="text-[10px] font-bold uppercase tracking-wider text-white/80">
              {scenario.emoji} {scenario.shortName}
            </p>
            <p className="mt-0.5 break-words text-base font-bold text-white">{name.trim() || scenario.companyName}</p>
            <p className="text-[11px] text-white/85">{scenario.companyTagline}</p>
          </div>
          <div className="max-h-[360px] space-y-2 overflow-y-auto p-3">
            {ordered.length === 0 && <p className="py-8 text-center text-xs text-slate-400">Select features to preview your app.</p>}
            {ordered.map((code) => {
              const builtIn = featureByCode.get(code);
              const custom = customMap.get(code);
              if (!builtIn && !custom) return null;
              const Icon = builtIn ? ICONS[builtIn.icon] ?? Sparkles : Sparkles;
              const rank = topThree.indexOf(code);
              return (
                <div key={code} className="rounded-xl border border-slate-700 bg-slate-900/80 p-2.5">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0 text-sky-300" />
                    <span className="flex-1 text-xs font-bold">{builtIn ? builtIn.name : custom!.name}</span>
                    {rank >= 0 && <span className="text-[10px] font-bold text-orange-300">#{rank + 1}</span>}
                  </div>
                  <p className="mt-1 text-[10px] text-slate-400">
                    {builtIn ? builtIn.sample : custom!.detail || "Custom team feature"}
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
