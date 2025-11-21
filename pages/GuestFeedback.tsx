import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Sparkles, ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { GestureCapture } from '../components/GestureCapture';
import { TIMELINE_STAGES, EMOJI_RATINGS } from '../constants';
import { ServiceCategory, GestureType, FeedbackItem, Prize } from '../types';
import { submitFeedback } from '../services/db';
import { getRealTimeSuggestion } from '../services/geminiService';
import { RewardWheel } from '../components/RewardWheel';
import { MemoryCard } from '../components/MemoryCard';

export const GuestFeedback: React.FC = () => {
  const navigate = useNavigate();
  const [stageIndex, setStageIndex] = useState(-1); // -1 = Welcome
  const [loading, setLoading] = useState(false);
  const [prize, setPrize] = useState<Prize | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<any>(null);
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    room: '',
    feedbackItems: {} as Record<string, FeedbackItem>,
    gesture: GestureType.NONE,
  });

  const currentStage = stageIndex >= 0 && stageIndex < TIMELINE_STAGES.length ? TIMELINE_STAGES[stageIndex] : null;

  const updateFeedbackItem = (cat: ServiceCategory, field: keyof FeedbackItem, value: any) => {
    setFormData(prev => ({
      ...prev,
      feedbackItems: {
        ...prev.feedbackItems,
        [cat]: {
          category: cat,
          rating: prev.feedbackItems[cat]?.rating || 0,
          comment: prev.feedbackItems[cat]?.comment || '',
          emoji: prev.feedbackItems[cat]?.emoji,
          ...prev.feedbackItems[cat],
          [field]: value
        }
      }
    }));

    // AI Suggestion Trigger on text change
    if (field === 'comment') {
      setAiSuggestion(null);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(async () => {
        const suggestion = await getRealTimeSuggestion(value, cat);
        if (suggestion) setAiSuggestion(suggestion);
      }, 2000);
    }
  };

  const handleEmojiSelect = (emojiData: typeof EMOJI_RATINGS[0]) => {
    if (!currentStage) return;
    updateFeedbackItem(currentStage.id, 'rating', emojiData.score);
    updateFeedbackItem(currentStage.id, 'emoji', emojiData.emoji);
  };

  const handleNext = () => {
    if (stageIndex < TIMELINE_STAGES.length - 1) {
      setStageIndex(prev => prev + 1);
    } else {
      // Move to Gesture/Submit Stage
      setStageIndex(TIMELINE_STAGES.length);
    }
  };

  const handleBack = () => {
    setStageIndex(prev => prev - 1);
  };

  const handleSubmit = async (gestureOverride?: GestureType) => {
    setLoading(true);
    const finalGesture = gestureOverride || formData.gesture;
    const items = Object.values(formData.feedbackItems);

    try {
      const result = await submitFeedback({
        guestName: formData.name,
        roomNumber: formData.room,
        items,
        gesture: finalGesture
      });
      setSubmittedRecord(result.feedback);
      setStageIndex(TIMELINE_STAGES.length + 1); // Move to Wheel
    } catch (e) {
      console.error("Submission Error", e);
    } finally {
      setLoading(false);
    }
  };

  // --- Sub-Components for Stages ---

  const WelcomeStage = () => (
    <div className="text-center space-y-8 px-4">
      <h1 className="text-4xl font-serif font-bold text-blue-900 mb-2">Your Story Matters</h1>
      <p className="text-slate-600 text-lg max-w-md mx-auto">Create a memory of your stay and unlock exclusive rewards.</p>
      
      <div className="max-w-sm mx-auto space-y-4 bg-white p-6 rounded-2xl shadow-lg border border-slate-100">
        <input 
          type="text" 
          placeholder="Your Name (Optional)" 
          className="w-full p-3 bg-slate-50 rounded-lg border-b-2 border-slate-200 focus:border-blue-500 outline-none transition-colors"
          value={formData.name}
          onChange={e => setFormData({...formData, name: e.target.value})}
        />
        <input 
          type="text" 
          placeholder="Room Number" 
          className="w-full p-3 bg-slate-50 rounded-lg border-b-2 border-slate-200 focus:border-blue-500 outline-none transition-colors"
          value={formData.room}
          onChange={e => setFormData({...formData, room: e.target.value})}
        />
        <Button className="w-full h-12 text-lg" onClick={() => setStageIndex(0)}>Start Journey</Button>
      </div>
    </div>
  );

  const TimelineStageView = () => {
    if (!currentStage) return null;
    const currentData: Partial<FeedbackItem> = formData.feedbackItems[currentStage.id] || {};

    return (
      <div className="max-w-lg mx-auto w-full">
        {/* Timeline Header */}
        <div className="flex justify-between items-center mb-8 px-4">
          {TIMELINE_STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const isActive = idx === stageIndex;
            const isPast = idx < stageIndex;
            return (
              <div key={stage.id} className="flex flex-col items-center relative">
                {idx < TIMELINE_STAGES.length - 1 && (
                  <div className={`absolute left-1/2 top-4 w-full h-0.5 ${isPast ? 'bg-blue-500' : 'bg-slate-200'} -z-10`} style={{ width: 'calc(100% + 2rem)' }}></div>
                )}
                <div 
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${isActive ? 'bg-blue-600 text-white scale-110 shadow-md' : (isPast ? 'bg-blue-200 text-blue-700' : 'bg-slate-200 text-slate-400')}`}
                >
                  <Icon size={14} />
                </div>
                <span className={`text-[10px] mt-1 font-medium ${isActive ? 'text-blue-600' : 'text-slate-400'}`}>{stage.label}</span>
              </div>
            );
          })}
        </div>

        {/* Main Interaction Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          key={currentStage.id}
          className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden relative"
        >
           <div className="p-6 text-center border-b border-slate-50 bg-slate-50/50">
             <h2 className="text-2xl font-bold text-slate-800">{currentStage.label}</h2>
             <p className="text-slate-500 text-sm">How was this part of your stay?</p>
           </div>

           {/* Drag & Drop Area (Simulated with Dock) */}
           <div className="p-8 flex flex-col items-center justify-center min-h-[200px] bg-slate-50/30 relative">
             {/* Drop Target */}
             <div className={`w-24 h-24 rounded-full border-4 border-dashed flex items-center justify-center mb-8 transition-all duration-300 ${currentData.rating ? 'border-blue-500 bg-blue-50' : 'border-slate-300'}`}>
                {currentData.emoji ? (
                  <motion.div 
                    initial={{ scale: 0 }} 
                    animate={{ scale: 1.5 }} 
                    className="text-4xl"
                  >
                    {currentData.emoji}
                  </motion.div>
                ) : (
                  <currentStage.icon className="text-slate-300" size={32} />
                )}
             </div>

             {/* Draggable Emojis */}
             <div className="flex gap-4">
               {EMOJI_RATINGS.map(item => (
                 <motion.button
                   key={item.score}
                   whileHover={{ scale: 1.2, y: -5 }}
                   whileTap={{ scale: 0.9 }}
                   onClick={() => handleEmojiSelect(item)}
                   className="text-3xl cursor-pointer p-2 hover:bg-white rounded-full transition-colors"
                   title={item.label}
                 >
                   {item.emoji}
                 </motion.button>
               ))}
             </div>
             <p className="text-xs text-slate-400 mt-4">Tap or drag an emoji to rate</p>
           </div>

           {/* Comment Section with AI */}
           <div className="p-6 pt-0 relative">
             <div className="relative">
               <textarea 
                 placeholder="Any specific details?" 
                 className="w-full p-4 rounded-xl bg-slate-50 border-none focus:ring-2 focus:ring-blue-500 outline-none text-sm resize-none"
                 rows={3}
                 value={currentData.comment || ''}
                 onChange={(e) => updateFeedbackItem(currentStage.id, 'comment', e.target.value)}
               />
               <AnimatePresence>
                 {aiSuggestion && (
                   <motion.div 
                     initial={{ opacity: 0, y: 10 }}
                     animate={{ opacity: 1, y: 0 }}
                     exit={{ opacity: 0, y: 10 }}
                     className="absolute -top-10 right-0 bg-purple-600 text-white text-xs px-3 py-2 rounded-lg rounded-br-none shadow-lg flex items-center gap-2 max-w-[200px]"
                   >
                     <Sparkles size={10} className="text-yellow-300" />
                     {aiSuggestion}
                   </motion.div>
                 )}
               </AnimatePresence>
             </div>
           </div>

           {/* Footer Nav */}
           <div className="p-4 border-t border-slate-100 flex justify-between bg-white">
             <Button variant="ghost" onClick={handleBack} disabled={stageIndex === 0}><ArrowLeft size={18} /></Button>
             <Button onClick={handleNext} disabled={!currentData.rating}>
               Next Step <ArrowRight size={18} className="ml-2" />
             </Button>
           </div>
        </motion.div>
      </div>
    );
  };

  const GestureStage = () => (
    <div className="max-w-md mx-auto w-full text-center">
      <h2 className="text-2xl font-bold text-blue-900 mb-2">Final Vibe Check</h2>
      <p className="text-slate-600 mb-8">Show us a gesture to wrap up your story.</p>
      
      <GestureCapture onCapture={(g) => {
        setFormData(prev => ({ ...prev, gesture: g }));
        setTimeout(() => handleSubmit(g), 600);
      }} />
      
      {loading && (
         <div className="fixed inset-0 bg-white/90 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
            <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
            <p className="text-blue-900 font-medium animate-pulse">Creating your Memory Card...</p>
         </div>
       )}
    </div>
  );

  const RewardStage = () => (
    <div className="max-w-md mx-auto w-full text-center">
      {!prize ? (
        <>
          <h2 className="text-3xl font-serif font-bold text-blue-900 mb-2">Spin & Win!</h2>
          <p className="text-slate-600 mb-8">Thank you for your feedback. Spin for a treat.</p>
          <RewardWheel onSpinComplete={(p) => setPrize(p)} />
        </>
      ) : (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-8"
        >
          <h2 className="text-2xl font-bold text-blue-900">Here is your Memory</h2>
          <MemoryCard feedback={submittedRecord} prizeLabel={prize.label} />
          
          <div className="flex gap-4 justify-center mt-8">
            <Button onClick={() => navigate('/')} variant="outline">Return Home</Button>
          </div>
        </motion.div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 relative overflow-hidden">
       {/* Background Elements */}
       <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
       <div className="absolute bottom-[-10%] left-[-10%] w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>

       <div className="relative z-10 w-full max-w-3xl">
         <AnimatePresence mode="wait">
           {stageIndex === -1 && (
             <motion.div key="welcome" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0, x:-50}}>
                <WelcomeStage />
             </motion.div>
           )}
           
           {stageIndex >= 0 && stageIndex < TIMELINE_STAGES.length && (
             <motion.div key="timeline" initial={{opacity:0, x:50}} animate={{opacity:1, x:0}} exit={{opacity:0, x:-50}}>
                <TimelineStageView />
             </motion.div>
           )}

           {stageIndex === TIMELINE_STAGES.length && (
             <motion.div key="gesture" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
               <GestureStage />
             </motion.div>
           )}

           {stageIndex > TIMELINE_STAGES.length && (
             <motion.div key="reward" initial={{opacity:0, scale: 0.8}} animate={{opacity:1, scale: 1}}>
               <RewardStage />
             </motion.div>
           )}
         </AnimatePresence>
       </div>
    </div>
  );
};