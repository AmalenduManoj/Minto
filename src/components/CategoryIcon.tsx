import {
  BookOpen,
  Car,
  Coffee,
  Dumbbell,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Music,
  PawPrint,
  Plane,
  Receipt,
  Shapes,
  ShoppingBag,
  Tag,
  Utensils,
  Wifi,
  type LucideProps,
} from "lucide-react";

export const CATEGORY_ICON_OPTIONS = [
  { key: "utensils", label: "Food" },
  { key: "car", label: "Transport" },
  { key: "shopping-bag", label: "Shopping" },
  { key: "film", label: "Entertainment" },
  { key: "receipt", label: "Bills" },
  { key: "heart-pulse", label: "Health" },
  { key: "graduation-cap", label: "Education" },
  { key: "coffee", label: "Coffee" },
  { key: "home", label: "Home" },
  { key: "plane", label: "Travel" },
  { key: "gift", label: "Gift" },
  { key: "dumbbell", label: "Fitness" },
  { key: "book-open", label: "Books" },
  { key: "wifi", label: "Internet" },
  { key: "paw-print", label: "Pets" },
  { key: "music", label: "Music" },
  { key: "shapes", label: "Other" },
] as const;

const ICON_MAP: Record<string, React.ComponentType<LucideProps>> = {
  utensils: Utensils,
  car: Car,
  "shopping-bag": ShoppingBag,
  film: Film,
  receipt: Receipt,
  "heart-pulse": HeartPulse,
  "graduation-cap": GraduationCap,
  shapes: Shapes,
  coffee: Coffee,
  home: Home,
  plane: Plane,
  gift: Gift,
  dumbbell: Dumbbell,
  "book-open": BookOpen,
  wifi: Wifi,
  "paw-print": PawPrint,
  music: Music,
  tag: Tag,
};

interface CategoryIconProps extends LucideProps {
  name: string;
}

export function CategoryIcon({ name, ...props }: CategoryIconProps) {
  const IconComponent = ICON_MAP[name] ?? Tag;
  return <IconComponent {...props} />;
}
