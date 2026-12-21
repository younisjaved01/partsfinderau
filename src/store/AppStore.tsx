import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react';
import type {
  QuoteLine,
  Rfq,
  Order,
  SearchHistoryEntry,
  Part,
  SearchResult,
  VehicleQuery,
  Community,
  Post,
  Comment,
  Vote,
  PostFlair,
  VehicleProfile,
  OverrideRecord,
  CompatStatus,
} from '@/types';
import { partById } from '@/data/parts';
import { profileToVehicleQuery } from '@/services/vehicleProfile';
import { createRfq, simulateQuote, rollupStatus } from '@/services/rfq';
import { bestPrice } from '@/services/inventory';
import { seedCommunities, seedPosts, seedComments } from '@/data/forum';
import { supplierById } from '@/data/suppliers';

/**
 * Global application state (quote basket, RFQs, orders, search history,
 * activity feed). Persisted to localStorage so a demo survives reloads.
 *
 * All mutations flow through action methods on the context so components never
 * reach into the reducer directly.
 */

interface ActivityItem {
  id: string;
  label: string;
  kind: 'search' | 'rfq' | 'quote' | 'order' | 'alternative';
  at: string;
}

interface AppState {
  quote: QuoteLine[];
  rfqs: Rfq[];
  orders: Order[];
  history: SearchHistoryEntry[];
  activity: ActivityItem[];
  searchesToday: number;
  /** Vehicle context that persists across the Find Part → Catalogue workflow. */
  activeVehicle: VehicleQuery | null;
  /** Community forum. */
  communities: Community[];
  posts: Post[];
  comments: Comment[];
  /** VIN-LOCK: the active verified vehicle, and the manual-override audit log. */
  vehicleProfile: VehicleProfile | null;
  overrides: OverrideRecord[];
}

type Action =
  | { type: 'ADD_TO_QUOTE'; partId: string; quantity: number }
  | { type: 'REMOVE_FROM_QUOTE'; partId: string }
  | { type: 'SET_QUOTE_QTY'; partId: string; quantity: number }
  | { type: 'CLEAR_QUOTE' }
  | { type: 'ADD_RFQ'; rfq: Rfq }
  | { type: 'SET_QUOTE_RESPONSE'; rfqId: string; supplierId: string; quote: Rfq['quotes'][number] }
  | { type: 'AWARD_RFQ'; rfqId: string; supplierId: string }
  | { type: 'CANCEL_RFQ'; rfqId: string }
  | { type: 'ADD_ORDER'; order: Order }
  | { type: 'ADD_HISTORY'; entry: SearchHistoryEntry }
  | { type: 'PUSH_ACTIVITY'; item: ActivityItem }
  | { type: 'SET_ACTIVE_VEHICLE'; vehicle: VehicleQuery | null }
  | { type: 'VOTE_POST'; postId: string; vote: Vote }
  | { type: 'VOTE_COMMENT'; commentId: string; vote: Vote }
  | { type: 'ADD_POST'; post: Post }
  | { type: 'ADD_COMMENT'; comment: Comment }
  | { type: 'JOIN_COMMUNITY'; communityId: string }
  | { type: 'SET_VEHICLE_PROFILE'; profile: VehicleProfile }
  | { type: 'CLEAR_VEHICLE_PROFILE' }
  | { type: 'UPDATE_PROFILE_FIELD'; field: keyof VehicleProfile; value: string | number }
  | { type: 'ADD_OVERRIDE'; record: OverrideRecord };

const STORAGE_KEY = 'parts-iq-state-v2';

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}

function activity(kind: ActivityItem['kind'], label: string): ActivityItem {
  return { id: uid('act'), kind, label, at: new Date().toISOString() };
}

// ---------------------------------------------------------------------------
// Seed data — makes the dashboard/RFQ/quote screens meaningful on first load.
// ---------------------------------------------------------------------------

function seedState(): AppState {
  const now = Date.now();
  const iso = (minsAgo: number) => new Date(now - minsAgo * 60000).toISOString();

  const hiluxPad = partById('brake-pad-front__veh-hilux__premium');
  const cruiserShock = partById('shock-front__veh-lc70__premium');

  const rfqs: Rfq[] = [];
  if (hiluxPad) {
    rfqs.push({
      id: 'seed-rfq-1',
      reference: 'RFQ #10480',
      partId: hiluxPad.id,
      partName: hiluxPad.name,
      quantity: 2,
      delivery: 'Standard',
      createdAt: iso(180),
      status: 'partial',
      quotes: [
        { id: 's1', supplierId: 'sup-outback', status: 'quoted', price: 89, stock: 23, leadTime: 'Same day', respondedAt: iso(178) },
        { id: 's2', supplierId: 'sup-torque', status: 'waiting' },
        { id: 's3', supplierId: 'sup-nationwide', status: 'declined', note: 'Out of stock', respondedAt: iso(160) },
      ],
    });
  }
  if (cruiserShock) {
    rfqs.push({
      id: 'seed-rfq-2',
      reference: 'RFQ #10481',
      partId: cruiserShock.id,
      partName: cruiserShock.name,
      quantity: 4,
      delivery: 'Express',
      createdAt: iso(90),
      status: 'complete',
      quotes: [
        { id: 's4', supplierId: 'sup-desert', status: 'quoted', price: 198, stock: 12, leadTime: '2–3 days', respondedAt: iso(80) },
        { id: 's5', supplierId: 'sup-outback', status: 'quoted', price: 205, stock: 6, leadTime: 'Next day', respondedAt: iso(75) },
        { id: 's6', supplierId: 'sup-metro', status: 'quoted', price: 189, stock: 3, leadTime: '2–3 days', respondedAt: iso(70) },
      ],
    });
  }

  const orders: Order[] = [];
  if (hiluxPad) {
    orders.push({
      id: 'seed-order-1',
      reference: 'ORD-20591',
      partId: hiluxPad.id,
      partName: hiluxPad.name,
      supplierId: 'sup-outback',
      quantity: 2,
      unitPrice: 89,
      status: 'shipped',
      createdAt: iso(1440),
      eta: 'Tomorrow',
    });
  }

  const history: SearchHistoryEntry[] = [];
  if (hiluxPad) {
    history.push({
      id: 'seed-h1',
      query: 'front brake pads for 2019 hilux',
      modalities: ['text', 'vehicle'],
      vehicleLabel: 'Toyota Hilux',
      matchedPartId: hiluxPad.id,
      matchedPartName: hiluxPad.name,
      confidence: 0.96,
      createdAt: iso(30),
      input: { text: 'front brake pads for 2019 hilux', vehicle: { make: 'Toyota', model: 'Hilux', year: 2019 } },
    });
  }
  history.push({
    id: 'seed-h2',
    query: 'shockey for a 79',
    modalities: ['text'],
    vehicleLabel: 'Toyota LandCruiser 70 Series',
    matchedPartId: cruiserShock?.id,
    matchedPartName: cruiserShock?.name,
    confidence: 0.88,
    createdAt: iso(55),
    input: { text: 'shockey for a 79' },
  });

  return {
    quote: hiluxPad ? [{ partId: hiluxPad.id, quantity: 2, addedAt: iso(10) }] : [],
    rfqs,
    orders,
    history,
    activity: [
      activity('order', 'Supplier shipped Hilux brake pads (ORD-20591)'),
      activity('quote', 'Metro Parts responded to RFQ #10481'),
      activity('search', 'Brake pad identified — Toyota Hilux'),
      activity('rfq', 'RFQ #10480 sent to 3 suppliers'),
    ],
    searchesToday: 7,
    activeVehicle: { make: 'Toyota', model: 'Hilux', year: 2021, engine: '2.8L Diesel' },
    communities: seedCommunities.map((c) => ({ ...c })),
    posts: seedPosts.map((p) => ({ ...p })),
    comments: seedComments.map((c) => ({ ...c })),
    vehicleProfile: null,
    overrides: [],
  };
}

function loadState(): AppState {
  const base = seedState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      // Merge so older persisted state still gets the forum seed.
      return {
        ...base,
        ...parsed,
        communities: parsed.communities?.length ? parsed.communities : base.communities,
        posts: parsed.posts?.length ? parsed.posts : base.posts,
        comments: parsed.comments?.length ? parsed.comments : base.comments,
      };
    }
  } catch {
    /* ignore */
  }
  return base;
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'ADD_TO_QUOTE': {
      const existing = state.quote.find((l) => l.partId === action.partId);
      const quote = existing
        ? state.quote.map((l) =>
            l.partId === action.partId ? { ...l, quantity: l.quantity + action.quantity } : l,
          )
        : [...state.quote, { partId: action.partId, quantity: action.quantity, addedAt: new Date().toISOString() }];
      return { ...state, quote };
    }
    case 'REMOVE_FROM_QUOTE':
      return { ...state, quote: state.quote.filter((l) => l.partId !== action.partId) };
    case 'SET_QUOTE_QTY':
      return {
        ...state,
        quote: state.quote.map((l) =>
          l.partId === action.partId ? { ...l, quantity: Math.max(1, action.quantity) } : l,
        ),
      };
    case 'CLEAR_QUOTE':
      return { ...state, quote: [] };
    case 'ADD_RFQ':
      return { ...state, rfqs: [action.rfq, ...state.rfqs] };
    case 'SET_QUOTE_RESPONSE': {
      const rfqs = state.rfqs.map((r) => {
        if (r.id !== action.rfqId) return r;
        const quotes = r.quotes.map((q) => (q.supplierId === action.supplierId ? action.quote : q));
        const updated = { ...r, quotes };
        return { ...updated, status: rollupStatus(updated) };
      });
      return { ...state, rfqs };
    }
    case 'AWARD_RFQ': {
      const rfq = state.rfqs.find((r) => r.id === action.rfqId);
      if (!rfq) return state;
      const quote = rfq.quotes.find((q) => q.supplierId === action.supplierId);
      const order: Order = {
        id: uid('order'),
        reference: `ORD-${Math.floor(20000 + Math.random() * 9999)}`,
        partId: rfq.partId,
        partName: rfq.partName,
        supplierId: action.supplierId,
        quantity: rfq.quantity,
        unitPrice: quote?.price ?? 0,
        status: 'confirmed',
        createdAt: new Date().toISOString(),
        eta: quote?.leadTime ?? 'TBC',
      };
      const rfqs = state.rfqs.map((r) =>
        r.id === action.rfqId ? { ...r, status: 'awarded' as const } : r,
      );
      const item = activity('order', `Awarded ${rfq.reference} → order ${order.reference}`);
      return {
        ...state,
        rfqs,
        orders: [order, ...state.orders],
        activity: [item, ...state.activity].slice(0, 30),
      };
    }
    case 'CANCEL_RFQ':
      return {
        ...state,
        rfqs: state.rfqs.map((r) => (r.id === action.rfqId ? { ...r, status: 'cancelled' as const } : r)),
      };
    case 'ADD_ORDER':
      return { ...state, orders: [action.order, ...state.orders] };
    case 'ADD_HISTORY':
      return {
        ...state,
        history: [action.entry, ...state.history].slice(0, 50),
        searchesToday: state.searchesToday + 1,
      };
    case 'PUSH_ACTIVITY':
      return { ...state, activity: [action.item, ...state.activity].slice(0, 30) };
    case 'SET_ACTIVE_VEHICLE':
      return { ...state, activeVehicle: action.vehicle };
    case 'VOTE_POST':
      return {
        ...state,
        posts: state.posts.map((p) =>
          p.id === action.postId ? { ...p, score: p.score + (action.vote - p.myVote), myVote: action.vote } : p,
        ),
      };
    case 'VOTE_COMMENT':
      return {
        ...state,
        comments: state.comments.map((c) =>
          c.id === action.commentId ? { ...c, score: c.score + (action.vote - c.myVote), myVote: action.vote } : c,
        ),
      };
    case 'ADD_POST':
      return { ...state, posts: [action.post, ...state.posts] };
    case 'ADD_COMMENT':
      return {
        ...state,
        comments: [...state.comments, action.comment],
        posts: state.posts.map((p) =>
          p.id === action.comment.postId ? { ...p, commentCount: p.commentCount + 1 } : p,
        ),
      };
    case 'JOIN_COMMUNITY':
      return {
        ...state,
        communities: state.communities.map((c) =>
          c.id === action.communityId ? { ...c, joined: !c.joined, members: c.members + (c.joined ? -1 : 1) } : c,
        ),
      };
    case 'SET_VEHICLE_PROFILE':
      return { ...state, vehicleProfile: action.profile, activeVehicle: profileToVehicleQuery(action.profile) };
    case 'CLEAR_VEHICLE_PROFILE':
      return { ...state, vehicleProfile: null };
    case 'UPDATE_PROFILE_FIELD': {
      if (!state.vehicleProfile) return state;
      const verified = state.vehicleProfile.verifiedFields.includes(action.field)
        ? state.vehicleProfile.verifiedFields
        : [...state.vehicleProfile.verifiedFields, action.field as string];
      const profile = { ...state.vehicleProfile, [action.field]: action.value, verifiedFields: verified };
      return { ...state, vehicleProfile: profile, activeVehicle: profileToVehicleQuery(profile) };
    }
    case 'ADD_OVERRIDE':
      return { ...state, overrides: [action.record, ...state.overrides].slice(0, 50) };
    default:
      return state;
  }
}

interface AppContextValue {
  state: AppState;
  addToQuote: (partId: string, quantity?: number) => void;
  removeFromQuote: (partId: string) => void;
  setQuoteQty: (partId: string, quantity: number) => void;
  clearQuote: () => void;
  quoteCount: number;
  sendRfq: (part: Part, quantity: number, delivery: string, supplierIds: string[]) => Rfq;
  respondRfq: (rfqId: string, supplierId: string, part: Part) => void;
  awardRfq: (rfqId: string, supplierId: string) => void;
  cancelRfq: (rfqId: string) => void;
  recordSearch: (result: SearchResult) => void;
  buyNow: (part: Part, supplierId: string, quantity: number, unitPrice: number) => Order;
  activeVehicle: VehicleQuery | null;
  setActiveVehicle: (vehicle: VehicleQuery | null) => void;
  votePost: (postId: string, vote: Vote) => void;
  voteComment: (commentId: string, vote: Vote) => void;
  joinCommunity: (communityId: string) => void;
  createPost: (input: CreatePostInput) => Post;
  addComment: (postId: string, body: string, parentId?: string) => void;
  vehicleProfile: VehicleProfile | null;
  setVehicleProfile: (profile: VehicleProfile) => void;
  clearVehicleProfile: () => void;
  updateProfileField: (field: keyof VehicleProfile, value: string | number) => void;
  recordOverride: (input: { partId: string; partName: string; vehicleLabel: string; status: CompatStatus; reason: string; employee: string }) => void;
}

export interface CreatePostInput {
  communityId: string;
  title: string;
  body: string;
  flair: PostFlair;
  partId?: string;
  vehicleId?: string;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage may be unavailable */
    }
  }, [state]);

  const addToQuote = useCallback((partId: string, quantity = 1) => {
    dispatch({ type: 'ADD_TO_QUOTE', partId, quantity });
    const p = partById(partId);
    dispatch({ type: 'PUSH_ACTIVITY', item: activity('quote', `Added ${p?.name.split(' — ')[0] ?? 'part'} to quote`) });
  }, []);

  const removeFromQuote = useCallback((partId: string) => dispatch({ type: 'REMOVE_FROM_QUOTE', partId }), []);
  const setQuoteQty = useCallback((partId: string, quantity: number) => dispatch({ type: 'SET_QUOTE_QTY', partId, quantity }), []);
  const clearQuote = useCallback(() => dispatch({ type: 'CLEAR_QUOTE' }), []);

  const sendRfq = useCallback(
    (part: Part, quantity: number, delivery: string, supplierIds: string[]) => {
      const rfq = createRfq(part, quantity, delivery, supplierIds);
      dispatch({ type: 'ADD_RFQ', rfq });
      dispatch({ type: 'PUSH_ACTIVITY', item: activity('rfq', `${rfq.reference} sent to ${supplierIds.length} suppliers`) });
      // Simulate staggered supplier responses.
      supplierIds.forEach((supplierId, i) => {
        const delay = 1500 + i * 1800 + Math.random() * 2500;
        window.setTimeout(() => {
          const q = simulateQuote(part, supplierId);
          dispatch({ type: 'SET_QUOTE_RESPONSE', rfqId: rfq.id, supplierId, quote: q });
          const sup = supplierById(supplierId);
          dispatch({
            type: 'PUSH_ACTIVITY',
            item: activity('quote', `${sup?.name ?? 'Supplier'} responded to ${rfq.reference}`),
          });
        }, delay);
      });
      return rfq;
    },
    [],
  );

  const respondRfq = useCallback((rfqId: string, supplierId: string, part: Part) => {
    const quote = simulateQuote(part, supplierId);
    // Force a positive quote when a supplier chooses to respond in the portal.
    if (quote.status === 'declined') {
      quote.status = 'quoted';
      quote.price = quote.price ?? Math.round(bestPrice(part));
      quote.stock = quote.stock ?? Math.floor(Math.random() * 15) + 1;
      quote.leadTime = quote.leadTime ?? 'Next day';
    }
    dispatch({ type: 'SET_QUOTE_RESPONSE', rfqId, supplierId, quote });
    const sup = supplierById(supplierId);
    dispatch({ type: 'PUSH_ACTIVITY', item: activity('quote', `${sup?.name ?? 'You'} quoted ${quote.price ? `$${quote.price}` : ''}`) });
  }, []);

  const awardRfq = useCallback((rfqId: string, supplierId: string) => {
    dispatch({ type: 'AWARD_RFQ', rfqId, supplierId });
  }, []);

  const cancelRfq = useCallback((rfqId: string) => dispatch({ type: 'CANCEL_RFQ', rfqId }), []);

  const recordSearch = useCallback((result: SearchResult) => {
    const { input, interpretation, best } = result;
    const entry: SearchHistoryEntry = {
      id: uid('h'),
      query:
        input.text ||
        input.voiceTranscript ||
        input.partNumber ||
        (input.imageName ? `Image: ${input.imageName}` : 'Vehicle search'),
      modalities: interpretation.modalities,
      imageName: input.imageName,
      vehicleLabel: interpretation.detectedVehicleLabel,
      matchedPartId: best?.part.id,
      matchedPartName: best?.part.name,
      confidence: best?.score ?? interpretation.confidence,
      createdAt: new Date().toISOString(),
      input,
    };
    dispatch({ type: 'ADD_HISTORY', entry });
    if (best) {
      dispatch({
        type: 'PUSH_ACTIVITY',
        item: activity('search', `${best.part.name.split(' — ')[0]} identified`),
      });
    }
  }, []);

  const buyNow = useCallback(
    (part: Part, supplierId: string, quantity: number, unitPrice: number) => {
      const sup = supplierById(supplierId);
      const order: Order = {
        id: uid('order'),
        reference: `ORD-${Math.floor(20000 + Math.random() * 9999)}`,
        partId: part.id,
        partName: part.name,
        supplierId,
        quantity,
        unitPrice,
        status: 'confirmed',
        createdAt: new Date().toISOString(),
        eta: sup ? `${sup.responseTimeHours}h dispatch` : 'TBC',
      };
      dispatch({ type: 'ADD_ORDER', order });
      dispatch({ type: 'PUSH_ACTIVITY', item: activity('order', `Order ${order.reference} placed`) });
      return order;
    },
    [],
  );

  const setActiveVehicle = useCallback(
    (vehicle: VehicleQuery | null) => dispatch({ type: 'SET_ACTIVE_VEHICLE', vehicle }),
    [],
  );

  const votePost = useCallback((postId: string, vote: Vote) => dispatch({ type: 'VOTE_POST', postId, vote }), []);
  const voteComment = useCallback((commentId: string, vote: Vote) => dispatch({ type: 'VOTE_COMMENT', commentId, vote }), []);
  const joinCommunity = useCallback((communityId: string) => dispatch({ type: 'JOIN_COMMUNITY', communityId }), []);

  const setVehicleProfile = useCallback((profile: VehicleProfile) => {
    dispatch({ type: 'SET_VEHICLE_PROFILE', profile });
    dispatch({ type: 'PUSH_ACTIVITY', item: activity('search', `Vehicle identified — ${[profile.make, profile.model, profile.series].filter(Boolean).join(' ')}`) });
  }, []);
  const clearVehicleProfile = useCallback(() => dispatch({ type: 'CLEAR_VEHICLE_PROFILE' }), []);
  const updateProfileField = useCallback(
    (field: keyof VehicleProfile, value: string | number) => dispatch({ type: 'UPDATE_PROFILE_FIELD', field, value }),
    [],
  );
  const recordOverride = useCallback(
    (input: { partId: string; partName: string; vehicleLabel: string; status: CompatStatus; reason: string; employee: string }) => {
      const record: OverrideRecord = { id: uid('ovr'), at: new Date().toISOString(), ...input };
      dispatch({ type: 'ADD_OVERRIDE', record });
      dispatch({ type: 'PUSH_ACTIVITY', item: activity('order', `Manual fitment override by ${input.employee} — ${input.partName.split(' — ')[0]}`) });
    },
    [],
  );

  const createPost = useCallback((input: CreatePostInput): Post => {
    const post: Post = {
      id: uid('post'),
      communityId: input.communityId,
      author: 'u/you',
      title: input.title,
      body: input.body,
      flair: input.flair,
      createdAt: new Date().toISOString(),
      score: 1,
      myVote: 1,
      commentCount: 0,
      partId: input.partId,
      vehicleId: input.vehicleId,
    };
    dispatch({ type: 'ADD_POST', post });
    dispatch({ type: 'PUSH_ACTIVITY', item: activity('search', `Posted “${post.title}”`) });
    return post;
  }, []);

  const addComment = useCallback((postId: string, body: string, parentId?: string) => {
    const comment: Comment = {
      id: uid('cm'),
      postId,
      parentId,
      author: 'u/you',
      body,
      createdAt: new Date().toISOString(),
      score: 1,
      myVote: 1,
    };
    dispatch({ type: 'ADD_COMMENT', comment });
  }, []);

  const quoteCount = state.quote.reduce((n, l) => n + l.quantity, 0);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      addToQuote,
      removeFromQuote,
      setQuoteQty,
      clearQuote,
      quoteCount,
      sendRfq,
      respondRfq,
      awardRfq,
      cancelRfq,
      recordSearch,
      buyNow,
      activeVehicle: state.activeVehicle,
      setActiveVehicle,
      votePost,
      voteComment,
      joinCommunity,
      createPost,
      addComment,
      vehicleProfile: state.vehicleProfile,
      setVehicleProfile,
      clearVehicleProfile,
      updateProfileField,
      recordOverride,
    }),
    [state, addToQuote, removeFromQuote, setQuoteQty, clearQuote, quoteCount, sendRfq, respondRfq, awardRfq, cancelRfq, recordSearch, buyNow, setActiveVehicle, votePost, voteComment, joinCommunity, createPost, addComment, setVehicleProfile, clearVehicleProfile, updateProfileField, recordOverride],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppStore(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore must be used within AppStoreProvider');
  return ctx;
}

/** Derived dashboard metrics. */
export function useDashboardMetrics() {
  const { state } = useAppStore();
  const successfulMatches = state.history.filter((h) => (h.confidence ?? 0) >= 0.7).length;
  const activeRfqs = state.rfqs.filter((r) => r.status === 'open' || r.status === 'partial').length;

  // Potential savings: for each order, gap between an OEM-tier equivalent and paid price.
  let potentialSavings = 0;
  for (const order of state.orders) {
    const part = partById(order.partId);
    if (!part) continue;
    const oemAlt = part.alternativeIds
      .map((id) => partById(id))
      .find((p) => p?.specs.Tier?.includes('OEM'));
    const oemPrice = oemAlt ? bestPrice(oemAlt) : part.price * 1.5;
    potentialSavings += Math.max(0, (oemPrice - order.unitPrice) * order.quantity);
  }

  return {
    searchesToday: state.searchesToday,
    successfulMatches,
    activeRfqs,
    orders: state.orders.length,
    potentialSavings: Math.round(potentialSavings),
  };
}
