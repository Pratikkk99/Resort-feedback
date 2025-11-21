import { FeedbackRecord, Coupon, GuestFeedbackSubmission, FeedbackStatus, GuestQuery, QueryStatus } from "../types";
import { MOCK_FEEDBACK_DATA, MOCK_QUERIES } from "../constants";
import { analyzeFeedback, generateQueryResponse } from "./geminiService";

// Initialize with the large generated dataset
let localFeedbackStore = [...MOCK_FEEDBACK_DATA];
let localQueriesStore = [...MOCK_QUERIES];

// Helper for ID generation that works in all environments
const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    try {
      return crypto.randomUUID();
    } catch (e) {
      // Fallback
    }
  }
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

export const submitFeedback = async (submission: GuestFeedbackSubmission): Promise<{ feedback: FeedbackRecord; coupon?: Coupon }> => {
  const fullText = submission.items.map(i => `${i.category}: ${i.comment} (${i.rating}/5)`).join('\n');
  
  const analysis = await analyzeFeedback(fullText, submission.gesture);

  const newRecord: FeedbackRecord = {
    id: generateId(),
    createdAt: new Date().toISOString(),
    guestName: submission.guestName || 'Anonymous',
    roomNumber: submission.roomNumber,
    items: submission.items,
    gesture: submission.gesture,
    photoUrl: submission.photoUrl,
    overallSentiment: analysis.sentimentScore,
    status: FeedbackStatus.NEW,
    keywords: analysis.keywords,
    isFlagged: analysis.flagPriority
  };

  localFeedbackStore.unshift(newRecord);

  const coupon: Coupon = {
      id: generateId(),
      code: `BLUE-${Math.floor(1000 + Math.random() * 9000)}`,
      description: "Free Sunset Cocktail at The Sand Bar",
      expiryDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString(),
      isRedeemed: false
  };

  return { feedback: newRecord, coupon };
};

export const getFeedbackStats = async () => {
  // Minimal delay for UI feel
  await new Promise(resolve => setTimeout(resolve, 300));
  
  return {
    total: localFeedbackStore.length,
    avgSentiment: localFeedbackStore.length > 0 
      ? localFeedbackStore.reduce((acc, curr) => acc + curr.overallSentiment, 0) / localFeedbackStore.length 
      : 0,
    records: [...localFeedbackStore]
  };
};

/* --- Query Service Methods --- */

export const getQueries = async () => {
  await new Promise(resolve => setTimeout(resolve, 200));
  return [...localQueriesStore];
};

export const updateQueryReply = async (id: string, reply: string, isAi: boolean) => {
  const index = localQueriesStore.findIndex(q => q.id === id);
  if (index !== -1) {
    localQueriesStore[index] = {
      ...localQueriesStore[index],
      status: isAi ? QueryStatus.AUTO_REPLIED : QueryStatus.REPLIED,
      replyText: reply,
      isAiGenerated: isAi
    };
  }
  return localQueriesStore[index];
};

export const autoReplyPendingQueries = async () => {
  const pending = localQueriesStore.filter(q => q.status === QueryStatus.PENDING);
  
  for (const query of pending) {
    // Simulate processing delay
    await new Promise(r => setTimeout(r, 800));
    const aiResponse = await generateQueryResponse(query.queryText);
    await updateQueryReply(query.id, aiResponse, true);
  }
  
  return [...localQueriesStore];
};