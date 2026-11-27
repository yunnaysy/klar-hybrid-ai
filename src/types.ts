export type Category =
  | "design"
  | "software"
  | "travel"
  | "meals"
  | "contractors"
  | "supplies"
  | "rent"
  | "utilities"
  | "marketing"
  | "other";

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: "design", label: "Design & studio" },
  { id: "software", label: "Software" },
  { id: "travel", label: "Travel" },
  { id: "meals", label: "Meals" },
  { id: "contractors", label: "Contractors" },
  { id: "supplies", label: "Supplies" },
  { id: "rent", label: "Rent" },
  { id: "utilities", label: "Utilities" },
  { id: "marketing", label: "Marketing" },
  { id: "other", label: "Other" },
];

export type InferenceSource = "ON_DEVICE" | "IN_CLOUD" | "UNKNOWN";

export interface Entry {
  id: string;
  vendor: string;
  amount: number;
  currency: string;
  date: string;
  category: Category;
  notes: string;
  confidence: number;
  source: InferenceSource;
  createdAt: string;
  rawInput: string;
  hasImage: boolean;
}

export interface Draft {
  vendor: string;
  amount: number;
  currency: string;
  date: string;
  category: Category;
  notes: string;
  confidence: number;
}

export function isCategory(value: string): value is Category {
  return CATEGORIES.some((item) => item.id === value);
}

export function categoryLabel(id: Category): string {
  return CATEGORIES.find((item) => item.id === id)?.label ?? id;
}
