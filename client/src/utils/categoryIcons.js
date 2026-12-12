import {
  Briefcase,
  Building2,
  Car,
  Coffee,
  CreditCard,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  PiggyBank,
  Plane,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
} from "lucide-react";

export const ICON_MAP = {
  Utensils,
  ShoppingBag,
  Car,
  GraduationCap,
  Film,
  HeartPulse,
  Receipt,
  Home,
  Plane,
  Tag,
  Briefcase,
  Laptop,
  Building2,
  TrendingUp,
  Gift,
  Wallet,
  PiggyBank,
  ShieldCheck,
  Coffee,
  CreditCard,
  Smartphone,
};

export const ICON_NAMES = Object.keys(ICON_MAP);

export function getCategoryIcon(name) {
  return ICON_MAP[name] || Tag;
}

export const COLOR_SWATCHES = [
  "#4F46E5",
  "#3B82F6",
  "#06B6D4",
  "#10B981",
  "#14B8A6",
  "#F59E0B",
  "#F97316",
  "#EF4444",
  "#EC4899",
  "#8B5CF6",
  "#64748B",
];
