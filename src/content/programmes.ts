import type { Programme } from "@/types/content";
export const programmes: Programme[] = [
  ["summer", "Summer camps", "Outdoor activities, new friends and new skills during the school holidays."],
  ["adventure", "Adventure camps", "Trekking and outdoor challenges that build confidence and teamwork."],
  ["wildlife", "Wildlife and nature camps", "Time in natural surroundings, learning to observe and respect them."],
  ["school", "School educational trips", "Group journeys that take classroom learning outdoors."],
  ["leadership", "Leadership and personality development camps", "Activities that practise communication, responsibility and leadership."]
].map(([slug, name, description], order) => ({ id: slug, slug, name, description, order, published: true, draft: true }));
