export type WardrobeItem = {
  id: string;
  userProfileId: string;
  category: string;
  imageUrl: string;
  imageHint: string;
  brand?: string;
  color?: string;
  pattern?: string;
};

export type UserProfile = {
  id: string;
  email: string;
  stylePreferences?: string;
  sizes?: string;
  contactInformation?: string;
};

export type StyleFeedback = {
  id: string;
  userProfileId: string;
  feedbackText: string;
  rating: number;
  date: Date;
};
