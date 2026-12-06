"use client";

import dynamic from "next/dynamic";
import { SkeletonBlock } from "@/components/ui/Primitives";

const DynamicPassportPreview = dynamic(() => import("./AnimatedPassportPreview"), {
  ssr: false,
  loading: () => <SkeletonBlock className="h-[220px] w-full rounded-2xl" />,
});

export function HeroPassportLoader() {
  return <DynamicPassportPreview />;
}
