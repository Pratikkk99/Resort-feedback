import { ServiceCategory, FeedbackRecord, FeedbackStatus, GestureType, GuestQuery, QueryStatus, TimelineStage, Prize } from './types';
import { Key, Bed, Utensils, Waves, UserCircle, LogOut } from 'lucide-react';

export const APP_NAME = "Blue Beach Resort";
export const BRAND_COLOR = "#0B78D1";

// New Timeline Categories
export const TIMELINE_STAGES: TimelineStage[] = [
  { id: ServiceCategory.CHECK_IN, label: "Arrival", icon: Key },
  { id: ServiceCategory.ROOM, label: "Room", icon: Bed },
  { id: ServiceCategory.DINING, label: "Dining", icon: Utensils },
  { id: ServiceCategory.AMENITIES, label: "Fun", icon: Waves },
  { id: ServiceCategory.STAFF, label: "Staff", icon: UserCircle },
  { id: ServiceCategory.CHECK_OUT, label: "Departure", icon: LogOut },
];

export const EMOJI_RATINGS = [
  { emoji: "😤", score: 1, label: "Angry" },
  { emoji: "😕", score: 2, label: "Disappointed" },
  { emoji: "😐", score: 3, label: "Okay" },
  { emoji: "🙂", score: 4, label: "Good" },
  { emoji: "😍", score: 5, label: "Loved it!" },
];

export const WHEEL_PRIZES: Prize[] = [
  { id: 'drink', label: "Free Cocktail 🍹", color: "#f87171", probability: 0.3 },
  { id: 'spa', label: "20% Off Spa 💆‍♀️", color: "#60a5fa", probability: 0.1 },
  { id: 'snack', label: "Poolside Snack 🥨", color: "#fbbf24", probability: 0.3 },
  { id: 'checkout', label: "Late Checkout 🕒", color: "#34d399", probability: 0.2 },
  { id: 'discount', label: "10% Next Stay 🏷️", color: "#a78bfa", probability: 0.1 },
];

// Helper to generate random date within last N days
const randomDate = (daysBack: number) => {
  const date = new Date();
  date.setDate(date.getDate() - Math.floor(Math.random() * daysBack));
  return date.toISOString();
};

// Helper to generate realistic looking feedback
const generateMockData = (count: number): FeedbackRecord[] => {
  const sentiments = [
    { score: 0.9, text: "Absolutely loved it!", gesture: GestureType.THUMBS_UP, keywords: ['amazing', 'love'] },
    { score: 0.7, text: "Great experience overall.", gesture: GestureType.THUMBS_UP, keywords: ['good', 'nice'] },
    { score: 0.2, text: "It was okay, nothing special.", gesture: GestureType.WAVE, keywords: ['okay', 'average'] },
    { score: -0.3, text: "Wait times were too long.", gesture: GestureType.THUMBS_DOWN, keywords: ['slow', 'waiting'] },
    { score: -0.8, text: "Terrible service, very rude.", gesture: GestureType.THUMBS_DOWN, keywords: ['rude', 'dirty', 'bad'] },
  ];

  const records: FeedbackRecord[] = [];

  for (let i = 0; i < count; i++) {
    const stage = TIMELINE_STAGES[Math.floor(Math.random() * TIMELINE_STAGES.length)];
    const category = stage.id;
    const sentimentProfile = sentiments[Math.floor(Math.random() * sentiments.length)];
    
    const daysBack = Math.random() > 0.8 ? 365 : (Math.random() > 0.5 ? 30 : 7); 
    
    records.push({
      id: `mock-${i}`,
      guestName: `Guest ${Math.floor(Math.random() * 1000)}`,
      roomNumber: `${Math.floor(100 + Math.random() * 400)}`,
      createdAt: randomDate(daysBack),
      items: [
        { 
          category: category, 
          rating: Math.max(1, Math.min(5, Math.floor((sentimentProfile.score + 1) * 2.5))), 
          comment: sentimentProfile.text,
          emoji: sentimentProfile.score > 0.5 ? "😍" : (sentimentProfile.score < -0.5 ? "😤" : "😐")
        }
      ],
      gesture: sentimentProfile.gesture,
      overallSentiment: sentimentProfile.score + (Math.random() * 0.2 - 0.1), // Add noise
      status: sentimentProfile.score < 0 ? FeedbackStatus.NEW : FeedbackStatus.RESOLVED,
      keywords: sentimentProfile.keywords,
      isFlagged: sentimentProfile.score < -0.5
    });
  }
  
  return records.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
};

export const MOCK_FEEDBACK_DATA: FeedbackRecord[] = generateMockData(300);

export const CATEGORIES_LIST = TIMELINE_STAGES.map(s => s.id);

const MOCK_QUERY_TEXTS = [
  "What time does the pool close today?",
  "Can I get extra towels in room 204?",
  "Is there a vegetarian option for the buffet dinner?",
  "My key card isn't working for the gym.",
  "Can you book a taxi for me to the airport at 5 PM?",
  "Do you have chargers for iPhone available at reception?",
  "The AC in my room is making a weird noise.",
  "Is room service available 24/7?",
  "What is the wifi password?",
  "Can we have a late checkout tomorrow?",
  "Are kids allowed in the spa area?",
  "I lost my sunglasses at the beach bar, have they been turned in?",
  "How deep is the kids' pool?",
  "Is breakfast included in my booking?",
  "Can I upgrade to an ocean view room?",
  "The shower pressure is very low.",
  "Do you offer laundry service on Sundays?",
  "Where can I rent a jet ski?",
  "Is there a pharmacy nearby?",
  "I'd like to make a reservation for the Italian restaurant."
];

const generateMockQueries = (): GuestQuery[] => {
  return MOCK_QUERY_TEXTS.map((text, i) => {
     const isRecent = i < 5; 
     return {
       id: `query-${i}`,
       guestName: `Guest ${100 + i}`,
       roomNumber: `${200 + i}`,
       queryText: text,
       status: isRecent ? QueryStatus.PENDING : QueryStatus.REPLIED,
       replyText: isRecent ? undefined : "Thank you for reaching out. We have attended to your request.",
       createdAt: randomDate(isRecent ? 1 : 3),
       isAiGenerated: false
     };
  }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
};

export const MOCK_QUERIES: GuestQuery[] = generateMockQueries();