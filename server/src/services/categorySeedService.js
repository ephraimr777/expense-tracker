import { Category } from "../models/Category.js";

export const DEFAULT_CATEGORIES = [
  // Expense categories
  { name: "Food", type: "expense", color: "#F59E0B", icon: "Utensils", isDefault: true },
  { name: "Shopping", type: "expense", color: "#EC4899", icon: "ShoppingBag", isDefault: true },
  { name: "Transportation", type: "expense", color: "#3B82F6", icon: "Car", isDefault: true },
  { name: "Education", type: "expense", color: "#8B5CF6", icon: "GraduationCap", isDefault: true },
  { name: "Entertainment", type: "expense", color: "#06B6D4", icon: "Film", isDefault: true },
  { name: "Healthcare", type: "expense", color: "#EF4444", icon: "HeartPulse", isDefault: true },
  { name: "Bills", type: "expense", color: "#F97316", icon: "Receipt", isDefault: true },
  { name: "Rent", type: "expense", color: "#6366F1", icon: "Home", isDefault: true },
  { name: "Travel", type: "expense", color: "#14B8A6", icon: "Plane", isDefault: true },
  { name: "Other", type: "expense", color: "#64748B", icon: "Tag", isDefault: true },

  // Income categories
  { name: "Salary", type: "income", color: "#10B981", icon: "Briefcase", isDefault: true },
  { name: "Freelancing", type: "income", color: "#059669", icon: "Laptop", isDefault: true },
  { name: "Business", type: "income", color: "#0D9488", icon: "Building2", isDefault: true },
  { name: "Investments", type: "income", color: "#0284C7", icon: "TrendingUp", isDefault: true },
  { name: "Gifts", type: "income", color: "#8B5CF6", icon: "Gift", isDefault: true },
  { name: "Other", type: "income", color: "#64748B", icon: "Wallet", isDefault: true },
];

export async function seedDefaultCategoriesForUser(userId) {
  const existingCount = await Category.countDocuments({ user: userId });
  if (existingCount > 0) {
    return Category.find({ user: userId }).sort({ type: 1, name: 1 });
  }

  const docs = DEFAULT_CATEGORIES.map((cat) => ({
    ...cat,
    user: userId,
  }));

  return Category.insertMany(docs);
}
