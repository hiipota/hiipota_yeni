import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface LoaderSettings {
  loaderIcon: string;
  loaderAllowProfilePhoto: boolean;
  loaderBarStyle: string;
  loaderBarTrail: boolean;
  loaderSoundEnabled: boolean;
  loaderSoundType: string;
  loaderSoundVolume: number;
  loaderSpeed: string;
  loaderPerformanceMode: boolean;
}

interface LoaderStore {
  settings: LoaderSettings;
  setSettings: (settings: Partial<LoaderSettings>) => void;
  fetchSettings: () => Promise<void>;
  isLoading: boolean;
}

const defaultSettings: LoaderSettings = {
  loaderIcon: "logo",
  loaderAllowProfilePhoto: false,
  loaderBarStyle: "tr",
  loaderBarTrail: false,
  loaderSoundEnabled: false,
  loaderSoundType: "chime",
  loaderSoundVolume: 50,
  loaderSpeed: "normal",
  loaderPerformanceMode: false
};

export const useLoaderStore = create<LoaderStore>()(
  persist(
    (set, get) => ({
      settings: defaultSettings,
      isLoading: true,
      setSettings: (newSettings) => set({ settings: { ...get().settings, ...newSettings } }),
      fetchSettings: async () => {
        try {
          const res = await fetch("/api/admin/tenant-settings?t=" + Date.now(), { cache: "no-store" });
          if (res.ok) {
            const data = await res.json();
            const fetchedSettings: Partial<LoaderSettings> = {};
            if (data.loaderIcon) fetchedSettings.loaderIcon = data.loaderIcon;
            if (data.loaderAllowProfilePhoto !== undefined) fetchedSettings.loaderAllowProfilePhoto = data.loaderAllowProfilePhoto;
            if (data.loaderBarStyle) fetchedSettings.loaderBarStyle = data.loaderBarStyle;
            if (data.loaderBarTrail !== undefined) fetchedSettings.loaderBarTrail = data.loaderBarTrail;
            if (data.loaderSoundEnabled !== undefined) fetchedSettings.loaderSoundEnabled = data.loaderSoundEnabled;
            if (data.loaderSoundType) fetchedSettings.loaderSoundType = data.loaderSoundType;
            if (data.loaderSoundVolume !== undefined) fetchedSettings.loaderSoundVolume = data.loaderSoundVolume;
            if (data.loaderSpeed) fetchedSettings.loaderSpeed = data.loaderSpeed;
            if (data.loaderPerformanceMode !== undefined) fetchedSettings.loaderPerformanceMode = data.loaderPerformanceMode;
            
            set({ settings: { ...get().settings, ...fetchedSettings }, isLoading: false });
          } else {
            set({ isLoading: false });
          }
        } catch (error) {
          console.error("Failed to fetch loader settings", error);
          set({ isLoading: false });
        }
      }
    }),
    {
      name: 'loader-settings-storage',
    }
  )
);
