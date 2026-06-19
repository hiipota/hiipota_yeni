export type LoaderPreset = {
  id: string;
  name: string;
  description: string;
  settings: {
    loaderIcon: string;
    loaderBarStyle: string;
    loaderAllowProfilePhoto: boolean;
    loaderBarTrail: boolean;
    loaderSoundEnabled: boolean;
    loaderSoundType: string;
    loaderSoundVolume: number;
    loaderSpeed: string;
    loaderPerformanceMode: boolean;
  };
};

export const LOADER_PRESETS: LoaderPreset[] = [
  {
    id: "corporate",
    name: "Kurumsal",
    description: "Sade mavi çubuk, şirket logosu, sessiz",
    settings: {
      loaderIcon: "logo",
      loaderBarStyle: "default",
      loaderAllowProfilePhoto: false,
      loaderBarTrail: false,
      loaderSoundEnabled: false,
      loaderSoundType: "chime",
      loaderSoundVolume: 40,
      loaderSpeed: "50",
      loaderPerformanceMode: false,
    },
  },
  {
    id: "train_fun",
    name: "Tren Teması",
    description: "Buharlı tren, tren yolu, tren sesi",
    settings: {
      loaderIcon: "steam_train",
      loaderBarStyle: "train_track",
      loaderAllowProfilePhoto: true,
      loaderBarTrail: false,
      loaderSoundEnabled: true,
      loaderSoundType: "train",
      loaderSoundVolume: 100,
      loaderSpeed: "50",
      loaderPerformanceMode: false,
    },
  },
  {
    id: "national",
    name: "Milli",
    description: "Türk bayrağı simgesi, kırmızı-beyaz çubuk",
    settings: {
      loaderIcon: "flag_tr",
      loaderBarStyle: "tr",
      loaderAllowProfilePhoto: false,
      loaderBarTrail: true,
      loaderSoundEnabled: true,
      loaderSoundType: "arrow",
      loaderSoundVolume: 60,
      loaderSpeed: "45",
      loaderPerformanceMode: false,
    },
  },
  {
    id: "premium",
    name: "Premium",
    description: "Galaktik çubuk, roket simgesi, sihir sesi",
    settings: {
      loaderIcon: "rocket",
      loaderBarStyle: "galactic",
      loaderAllowProfilePhoto: true,
      loaderBarTrail: true,
      loaderSoundEnabled: true,
      loaderSoundType: "magic",
      loaderSoundVolume: 70,
      loaderSpeed: "65",
      loaderPerformanceMode: false,
    },
  },
  {
    id: "minimal",
    name: "Minimal / Hızlı",
    description: "Performans modu, hızlı yükleme, ses kapalı",
    settings: {
      loaderIcon: "default",
      loaderBarStyle: "default",
      loaderAllowProfilePhoto: false,
      loaderBarTrail: false,
      loaderSoundEnabled: false,
      loaderSoundType: "chime",
      loaderSoundVolume: 0,
      loaderSpeed: "90",
      loaderPerformanceMode: true,
    },
  },
];
