import type { SafetyItem } from "@/types/content";
export const safety: SafetyItem[] = [
  ["leaders", "Trained camp leaders and activity instructors", "safety"],
  ["first-aid", "First-aid facilities during camps", "safety"],
  ["supervision", "Dedicated supervision of children", "safety"],
  ["arrangements", "Verified accommodation and transport arrangements", "safety"],
  ["emergency", "Emergency contact support for parents", "parent"],
  ["updates", "Daily activity reports through WhatsApp updates and photographs", "parent"],
  ["female-staff", "Female staff members for girls' groups", "safety"]
].map(([slug, text, placement], order) => ({ id: slug, slug, text, placement: placement as SafetyItem["placement"], order, published: true }));
