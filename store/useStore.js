import { create } from 'zustand';

const useStore = create((set) => ({
  user: null,
  token: null,
  trees: [],

  setUser: (user, token) => set({ user, token }),
  logout: () => set({ user: null, token: null, trees: [] }),
  setTrees: (trees) => set({ trees }),
  addTree: (tree) => set(state => ({ trees: [tree, ...state.trees] })),
  updateTree: (id, updates) => set(state => ({
    trees: state.trees.map(t => t.id === id ? { ...t, ...updates } : t)
  })),
}));

export default useStore;