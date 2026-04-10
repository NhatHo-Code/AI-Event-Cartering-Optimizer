// Local storage utilities for MVP (will be replaced with Supabase)

export interface Event {
  id: string;
  name: string;
  date: string;
  headcountLimit: number;
  maxBudget: number;
  basePricePerMeal: number;
  category:
    | 'Corporate_Internal'
    | 'VIP_Exclusive'
    | 'Academic_Conference'
    | 'Networking_Social'
    | 'Public_Community';
  ticketType:
    | 'Premium_Paid'
    | 'Standard_Paid'
    | 'Deposit_Based'
    | 'Donation_Based'
    | 'Free';
  registrationModel:
    | 'Application_Based'
    | 'Strict_Pre_Reg'
    | 'Simple_RSVP'
    | 'Walk_Ins_Allowed';
  createdAt: string;
  rsvpUrl: string;
}

export interface RSVP {
  id: string;
  eventId: string;
  name: string;
  email: string;
  attendance: 'yes' | 'no';
  dietaryOption: 'standard' | 'vegetarian' | 'vegan' | 'no-beef-pork';
  hasMedicalAllergies: boolean;
  allergyDetails?: string;
  submittedAt: string;
}

export interface PostEventFeedback {
  eventId: string;
  actualWasteStandard: number;
  shortageSpecialMeals: number;
  submittedAt: string;
}

const EVENTS_KEY = 'catering_events';
const RSVPS_KEY = 'catering_rsvps';
const FEEDBACK_KEY = 'catering_feedback';

// Events
export const saveEvent = (event: Event): void => {
  const events = getEvents();
  events.push(event);
  localStorage.setItem(EVENTS_KEY, JSON.stringify(events));
};

export const getEvents = (): Event[] => {
  const data = localStorage.getItem(EVENTS_KEY);
  return data ? JSON.parse(data) : [];
};

export const getEventById = (id: string): Event | null => {
  const events = getEvents();
  return events.find(e => e.id === id) || null;
};

// RSVPs
export const saveRSVP = (rsvp: RSVP): void => {
  const rsvps = getRSVPs();
  rsvps.push(rsvp);
  localStorage.setItem(RSVPS_KEY, JSON.stringify(rsvps));
};

export const getRSVPs = (): RSVP[] => {
  const data = localStorage.getItem(RSVPS_KEY);
  return data ? JSON.parse(data) : [];
};

export const getRSVPsByEventId = (eventId: string): RSVP[] => {
  const rsvps = getRSVPs();
  return rsvps.filter(r => r.eventId === eventId);
};

// Feedback
export const saveFeedback = (feedback: PostEventFeedback): void => {
  const feedbacks = getFeedbacks();
  feedbacks.push(feedback);
  localStorage.setItem(FEEDBACK_KEY, JSON.stringify(feedbacks));
};

export const getFeedbacks = (): PostEventFeedback[] => {
  const data = localStorage.getItem(FEEDBACK_KEY);
  return data ? JSON.parse(data) : [];
};

export const getFeedbackByEventId = (eventId: string): PostEventFeedback | null => {
  const feedbacks = getFeedbacks();
  return feedbacks.find(f => f.eventId === eventId) || null;
};