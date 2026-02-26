'use client';

import { create } from 'zustand';

type FeedEvent = {
  sequence: number;
  type: string;
  payload: {
    user: string;
    game: string;
    amountEth: number;
  };
};

type BlueprintSection = {
  id: string;
  title: string;
  content: string;
  implementation?: string[];
};

type AppState = {
  sections: BlueprintSection[];
  events: FeedEvent[];
  setSections: (sections: BlueprintSection[]) => void;
  pushEvent: (event: FeedEvent) => void;
};

export const useAppStore = create<AppState>((set) => ({
  sections: [],
  events: [],
  setSections: (sections) => set({ sections }),
  pushEvent: (event) =>
    set((state) => ({
      events: [event, ...state.events].slice(0, 10),
    })),
}));
