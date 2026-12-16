import {
  Baby,
  Briefcase,
  Car,
  CircleEllipsis,
  Clapperboard,
  Coffee,
  Dumbbell,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  PawPrint,
  PiggyBank,
  Plane,
  PlusCircle,
  Repeat,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  TrendingUp,
  Utensils,
  Wifi,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";

import type { CategoryIcon as CategoryIconName } from "@/lib/constants";

export const ICONS: Record<CategoryIconName, LucideIcon> = {
  home: Home,
  "shopping-cart": ShoppingCart,
  utensils: Utensils,
  car: Car,
  zap: Zap,
  clapperboard: Clapperboard,
  "shopping-bag": ShoppingBag,
  "heart-pulse": HeartPulse,
  repeat: Repeat,
  plane: Plane,
  "graduation-cap": GraduationCap,
  "circle-ellipsis": CircleEllipsis,
  briefcase: Briefcase,
  laptop: Laptop,
  "trending-up": TrendingUp,
  gift: Gift,
  "plus-circle": PlusCircle,
  "piggy-bank": PiggyBank,
  baby: Baby,
  "paw-print": PawPrint,
  dumbbell: Dumbbell,
  shirt: Shirt,
  smartphone: Smartphone,
  wifi: Wifi,
  landmark: Landmark,
  coffee: Coffee,
};

export function CategoryIcon({
  icon,
  color,
  size = "md",
  className,
}: {
  icon?: string | null;
  color?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const Icon = ICONS[(icon ?? "circle-ellipsis") as CategoryIconName] ?? CircleEllipsis;
  const tint = color ?? "#8a8a8a";
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg",
        size === "sm" && "size-6 [&_svg]:size-3.5",
        size === "md" && "size-8 [&_svg]:size-4",
        size === "lg" && "size-10 rounded-xl [&_svg]:size-5",
        className,
      )}
      style={{ backgroundColor: `${tint}1f`, color: tint }}
    >
      <Icon />
    </span>
  );
}
