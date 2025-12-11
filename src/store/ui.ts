import { create } from 'zustand';

interface UIState {
  isCreateLinkDialogOpen: boolean;
  setCreateLinkDialogOpen: (open: boolean) => void;
  openCreateLinkDialog: () => void;
  closeCreateLinkDialog: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  isCreateLinkDialogOpen: false,
  setCreateLinkDialogOpen: (open) => set({ isCreateLinkDialogOpen: open }),
  openCreateLinkDialog: () => set({ isCreateLinkDialogOpen: true }),
  closeCreateLinkDialog: () => set({ isCreateLinkDialogOpen: false }),
}));
