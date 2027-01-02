/*
 * The Experience 2.0 shell's own words, Turkish (the default). `en.ts` must carry the same keys: the
 * type below makes a missing or extra key a type error. Page text is not here; each screen brings its own.
 * `#` stands for a number.
 */
export const tr = {
  mainMenu: "Ana menü",
  menu: "Menü",
  close: "Kapat",
  toggleMenu: "Menüyü daralt veya genişlet",
  heby: "Heby",
  hebyDetail: "Konuş, planla, devret",
  overview: "Genel Bakış",
  approvals: "Onaylar",
  approvalsWaitingOne: "Onaylar, 1 karar bekliyor",
  approvalsWaiting: "Onaylar, # karar bekliyor",
  tasks: "Görevler",
  content: "İçerik",
  ai: "Yapay zekâ",
  agents: "Agent'lar",
  knowledge: "Bilgi",
  management: "Yönetim",
  analytics: "Analitik",
  connections: "Bağlantılar",
  settings: "Ayarlar",
  notifications: "Bildirimler",
  account: "Hesap",
  plan: "Plan ve kullanım",
  theme: "Tema",
  light: "Açık",
  dark: "Koyu",
  language: "Dil",
  signOut: "Çıkış yap",
} as const;

export type ShellMessageKey = keyof typeof tr;
export type ShellMessages = Readonly<Record<ShellMessageKey, string>>;
