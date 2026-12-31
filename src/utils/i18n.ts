/**
 * Localization dictionary (English / Khmer) and custom greeting storage helpers.
 */

export type Language = 'en' | 'km';

export interface CustomGreeting {
  title: string;
  subtitle: string;
}

export interface LocaleStrings {
  timezoneLabel: string;
  goodbye: string;
  welcome: string;
  countdownSubtitle: string;
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  daysAria: string;
  hoursAria: string;
  minutesAria: string;
  secondsAria: string;
  journeyTitle: string;
  completeTitle: string;
  celebrationKicker: string;
  celebrationTitle: string;
  celebrationSubtitle: string;
  finalCountdownLabel: string;
  launchFireworks: string;
  replayCelebration: string;
  soundOn: string;
  soundOff: string;
  fullscreenEnter: string;
  fullscreenExit: string;
  share: string;
  copiedToast: string;
  sharedToast: string;
  fullscreenUnsupported: string;
  settingsTitle: string;
  autoFireworks: string;
  fireworksVolume: string;
  customGreetingTitle: string;
  customGreetingTitleLabel: string;
  customGreetingSubtitleLabel: string;
  saveGreeting: string;
  resetGreeting: string;
  close: string;
  musicTitle: string;
  musicPlay: string;
  musicPause: string;
  musicMute: string;
  musicUnmute: string;
  musicStatusPaused: string;
  musicStatusPlaying: string;
  musicStatusLoading: string;
  musicStatusReady: string;
  musicStatusError: string;
  musicOn: string;
  musicOff: string;
  musicFallbackTrack: string;
  musicExpand: string;
  musicCollapse: string;
  musicVolume: string;
  footerHint: string;
  langToggleLabel: string;
  installApp: string;
  installIosTitle: string;
  installIosSubtitle: string;
  installIosStep1: string;
  installIosStep2: string;
  installIosStep3: string;
  installDone: string;
  offlineNotice: string;
}

export const STRINGS: Record<Language, LocaleStrings> = {
  en: {
    timezoneLabel: 'Cambodia (UTC+7)',
    goodbye: 'GOODBYE 2026',
    welcome: 'WELCOME 2027',
    countdownSubtitle: 'Counting down to midnight on January 1, 2027.',
    days: 'DAYS',
    hours: 'HOURS',
    minutes: 'MINUTES',
    seconds: 'SECONDS',
    daysAria: 'days remaining',
    hoursAria: 'hours remaining',
    minutesAria: 'minutes remaining',
    secondsAria: 'seconds remaining',
    journeyTitle: 'Journey to 2027',
    completeTitle: '2026 Complete',
    celebrationKicker: 'January 1, 2027 · Cambodia Time',
    celebrationTitle: 'HAPPY NEW YEAR 2027!',
    celebrationSubtitle: 'Wishing You Happiness, Success & Love.',
    finalCountdownLabel: 'Seconds until 2027',
    launchFireworks: 'Launch Fireworks',
    replayCelebration: 'Replay Celebration',
    soundOn: 'Sound: On',
    soundOff: 'Sound: Off',
    fullscreenEnter: 'Fullscreen',
    fullscreenExit: 'Exit Fullscreen',
    share: 'Share',
    copiedToast: 'Celebration link copied to clipboard.',
    sharedToast: 'Thanks for sharing the New Year 2027 countdown.',
    fullscreenUnsupported: 'Fullscreen mode is not available in this browser view.',
    settingsTitle: 'Celebration Settings',
    autoFireworks: 'Automatic Fireworks',
    fireworksVolume: 'Fireworks Volume',
    customGreetingTitle: 'Custom Midnight Greeting',
    customGreetingTitleLabel: 'Greeting Headline',
    customGreetingSubtitleLabel: 'Greeting Message',
    saveGreeting: 'Save Greeting',
    resetGreeting: 'Reset Default',
    close: 'Close',
    musicTitle: 'Celebration Music',
    musicPlay: 'Play',
    musicPause: 'Pause',
    musicMute: 'Mute',
    musicUnmute: 'Unmute',
    musicStatusPaused: 'Paused',
    musicStatusPlaying: 'Playing',
    musicStatusLoading: 'Loading YouTube player...',
    musicStatusReady: 'Ready · Click Play',
    musicStatusError: 'YouTube player unavailable here',
    musicOn: 'ON',
    musicOff: 'OFF',
    musicFallbackTrack: 'New Year 2027 Theme',
    musicExpand: 'Show Video',
    musicCollapse: 'Hide Video',
    musicVolume: 'Music Volume',
    footerHint: 'Click sky for sparkles · Space to launch fireworks · M to toggle sound',
    langToggleLabel: 'Switch language',
    installApp: 'Install App',
    installIosTitle: 'Add to Home Screen',
    installIosSubtitle: 'Install New Year 2027 on your iPhone or iPad for a full-screen celebration.',
    installIosStep1: 'Tap the Share icon at the bottom of Safari.',
    installIosStep2: 'Scroll down and tap "Add to Home Screen".',
    installIosStep3: 'Tap "Add" in the top-right corner.',
    installDone: 'Got it',
    offlineNotice: 'Offline mode · Live countdown continues accurately',
  },
  km: {
    timezoneLabel: 'កម្ពុជា (UTC+7)',
    goodbye: 'លាហើយឆ្នាំ ២០២៦',
    welcome: 'ស្វាគមន៍ឆ្នាំ ២០២៧',
    countdownSubtitle: 'រាប់ថយក្រោយទៅកាន់អធ្រាត្រថ្ងៃទី ១ ខែមករា ឆ្នាំ ២០២៧។',
    days: 'ថ្ងៃ',
    hours: 'ម៉ោង',
    minutes: 'នាទី',
    seconds: 'វិនាទី',
    daysAria: 'ថ្ងៃដែលនៅសល់',
    hoursAria: 'ម៉ោងដែលនៅសល់',
    minutesAria: 'នាទីដែលនៅសល់',
    secondsAria: 'វិនាទីដែលនៅសល់',
    journeyTitle: 'ដំណើរឆ្ពោះទៅឆ្នាំ ២០២៧',
    completeTitle: 'បញ្ចប់ឆ្នាំ ២០២៦',
    celebrationKicker: 'ថ្ងៃទី ១ ខែមករា ឆ្នាំ ២០២៧ · ម៉ោងកម្ពុជា',
    celebrationTitle: 'សួស្តីឆ្នាំថ្មី ២០២៧!',
    celebrationSubtitle: 'សូមជូនពរឱ្យអ្នកមានសុភមង្គល ជោគជ័យ និងសេចក្តីស្រឡាញ់។',
    finalCountdownLabel: 'វិនាទីចុងក្រោយមុនឆ្នាំ ២០២៧',
    launchFireworks: 'បាញ់កាំជ្រួច',
    replayCelebration: 'ចាក់ពិធីអបអរឡើងវិញ',
    soundOn: 'សំឡេង៖ បើក',
    soundOff: 'សំឡេង៖ បិទ',
    fullscreenEnter: 'ពេញអេក្រង់',
    fullscreenExit: 'ចាកចេញពីពេញអេក្រង់',
    share: 'ចែករំលែក',
    copiedToast: 'បានចម្លងតំណគេហទំព័ររួចរាល់។',
    sharedToast: 'សូមអរគុណសម្រាប់ការចែករំលែក!',
    fullscreenUnsupported: 'មុខងារពេញអេក្រង់មិនត្រូវបានគាំទ្រនៅទីនេះទេ។',
    settingsTitle: 'ការកំណត់ពិធីអបអរ',
    autoFireworks: 'បាញ់កាំជ្រួចស្វ័យប្រវត្តិ',
    fireworksVolume: 'កម្រិតសំឡេងកាំជ្រួច',
    customGreetingTitle: 'កែប្រែសារជូនពរឆ្នាំថ្មី',
    customGreetingTitleLabel: 'ចំណងជើងសារជូនពរ',
    customGreetingSubtitleLabel: 'ខ្លឹមសារសារជូនពរ',
    saveGreeting: 'រក្សាទុក',
    resetGreeting: 'កំណត់ដើមវិញ',
    close: 'បិទ',
    musicTitle: 'តន្ត្រីអបអរសាទរ',
    musicPlay: 'ចាក់',
    musicPause: 'ផ្អាក',
    musicMute: 'បិទសំឡេង',
    musicUnmute: 'បើកសំឡេង',
    musicStatusPaused: 'បានផ្អាក',
    musicStatusPlaying: 'កំពុងចាក់',
    musicStatusLoading: 'កំពុងផ្ទុក YouTube...',
    musicStatusReady: 'រួចរាល់ · ចុចចាក់',
    musicStatusError: 'មិនអាចផ្ទុក YouTube បានទេ',
    musicOn: 'បើក',
    musicOff: 'បិទ',
    musicFallbackTrack: 'បទភ្លេងអបអរឆ្នាំថ្មី ២០២៧',
    musicExpand: 'បង្ហាញវីដេអូ',
    musicCollapse: 'លាក់វីដេអូ',
    musicVolume: 'កម្រិតសំឡេងតន្ត្រី',
    footerHint: 'ចុចលើមេឃសម្រាប់ពន្លឺផ្កាយ · ចុច Space បាញ់កាំជ្រួច · M បិទ/បើកសំឡេង',
    langToggleLabel: 'ប្តូរភាសា',
    installApp: 'ដំឡើងកម្មវិធី',
    installIosTitle: 'បន្ថែមទៅអេក្រង់ដើម',
    installIosSubtitle: 'ដំឡើងកម្មវិធីឆ្នាំថ្មី ២០២៧ លើ iPhone ឬ iPad សម្រាប់ការបង្ហាញពេញអេក្រង់។',
    installIosStep1: 'ចុចប៊ូតុង Share នៅខាងក្រោម Safari។',
    installIosStep2: 'អូសចុះក្រោម រួចចុច "Add to Home Screen"។',
    installIosStep3: 'ចុច "Add" នៅជ្រុងខាងស្តាំខាងលើ។',
    installDone: 'យល់ព្រម',
    offlineNotice: 'គ្មានអ៊ីនធឺណិត · ការរាប់ថយក្រោយនៅតែបន្តយ៉ាងត្រឹមត្រូវ',
  },
};

export const GREETING_STORAGE_KEY = 'ny2027_custom_greeting';
export const LANG_STORAGE_KEY = 'ny2027_lang';

export function sanitizeGreeting(input: Partial<CustomGreeting> | null): CustomGreeting | null {
  if (!input) return null;
  const title = (input.title ?? '').trim().slice(0, 64);
  const subtitle = (input.subtitle ?? '').trim().slice(0, 140);
  if (!title && !subtitle) return null;
  return { title, subtitle };
}

export function loadCustomGreeting(): CustomGreeting | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(GREETING_STORAGE_KEY);
    if (!raw) return null;
    return sanitizeGreeting(JSON.parse(raw) as Partial<CustomGreeting>);
  } catch {
    return null;
  }
}

export function saveCustomGreeting(greeting: CustomGreeting | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!greeting) {
      window.localStorage.removeItem(GREETING_STORAGE_KEY);
    } else {
      window.localStorage.setItem(GREETING_STORAGE_KEY, JSON.stringify(greeting));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
    return raw === 'km' ? 'km' : 'en';
  } catch {
    return 'en';
  }
}

export function saveLanguage(lang: Language): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
}
