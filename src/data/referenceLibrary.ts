import type { InputMode, RiskLevel } from '../types';

export type ReferenceCategory = 'all' | 'android' | 'ios' | 'browser' | 'battery_files';

export interface ReferenceEntry {
  id: string;
  term: string;
  plainName: string;
  category: Exclude<ReferenceCategory, 'all'>;
  categoryLabel: string;
  riskLevel: RiskLevel;
  summary: string;
  legitReasons: string;
  redFlagWhen: string;
  settingTip: string;
}

export interface SamplePreset {
  id: string;
  label: string;
  mode: InputMode;
  appContext: string;
  platform: string;
  content: string;
}

export interface BatterySymptomOption {
  id: string;
  label: string;
  detail: string;
}

export interface BatteryGuideTopic {
  id: string;
  title: string;
  symptom: string;
  drainLevel: 'Heavy drain' | 'Moderate drain' | 'Preventive check';
  whatIsHappening: string;
  androidSteps: string[];
  iosSteps: string[];
  desktopSteps: string[];
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'flashlight-apk',
    label: 'Flashlight app permissions',
    mode: 'paste',
    appContext: 'Simple LED flashlight app downloaded outside the app store',
    platform: 'Android',
    content: `<manifest package="com.brightlite.free.flashlight">
  <uses-permission android:name="android.permission.CAMERA" />
  <uses-permission android:name="android.permission.READ_SMS" />
  <uses-permission android:name="android.permission.RECEIVE_SMS" />
  <uses-permission android:name="android.permission.READ_CONTACTS" />
  <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
  <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
  <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />
  <uses-permission android:name="android.permission.BIND_ACCESSIBILITY_SERVICE" />
  <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
</manifest>`,
  },
  {
    id: 'browser-ext',
    label: 'Browser coupon extension',
    mode: 'paste',
    appContext: 'Browser extension claiming to find shopping coupons automatically',
    platform: 'Chrome / Edge',
    content: `{
  "name": "QuickSave Coupon Finder",
  "manifest_version": 3,
  "permissions": [
    "tabs",
    "cookies",
    "storage",
    "webRequest",
    "clipboardRead",
    "alarms",
    "scripting"
  ],
  "host_permissions": [
    "<all_urls>"
  ],
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["inject.js"]
    }
  ]
}`,
  },
  {
    id: 'battery-log',
    label: 'Heavy battery drain alert',
    mode: 'paste',
    appContext: 'Free weather widget app running on phone',
    platform: 'Android',
    content: `Warning: App "SkyPulse Weather" is draining battery in the background.
- Background CPU usage: 2h 41m over last 12 hours (screen off)
- Partial wakelocks held: 482 times (WakeLock: "SkySyncKeepAlive")
- Location requests: High-accuracy GPS polled every 4 minutes
- Network data used in background: 184 MB (12% foreground, 88% background)
- Foreground service persistent notification disabled by user`,
  },
];

export const BATTERY_SYMPTOM_OPTIONS: BatterySymptomOption[] = [
  {
    id: 'screen-off',
    label: 'Heavy drain while screen is off',
    detail: 'Battery drops 10% or more overnight without touching the device.',
  },
  {
    id: 'warm-idle',
    label: 'Device feels warm when idle',
    detail: 'Phone or laptop heats up in your pocket or sitting on a desk.',
  },
  {
    id: 'gps-icon',
    label: 'Location arrow keeps appearing',
    detail: 'GPS indicator stays active even when you are not using maps.',
  },
  {
    id: 'wakelock',
    label: 'App refuses to sleep (wakelock)',
    detail: 'System alert mentions keeping the CPU awake or frequent alarms.',
  },
  {
    id: 'background-data',
    label: 'High background mobile data',
    detail: 'An app uploads or downloads megabytes when you rarely open it.',
  },
  {
    id: 'foreground-service',
    label: 'Persistent background notification',
    detail: 'A silent or stuck alert says "App is running in the background."',
  },
];

export const REFERENCE_LIBRARY: ReferenceEntry[] = [
  {
    id: 'read-sms',
    term: 'READ_SMS / RECEIVE_SMS',
    plainName: 'Read your text messages',
    category: 'android',
    categoryLabel: 'Android',
    riskLevel: 'high',
    summary: 'Lets the app read existing texts and silently see new incoming messages, including bank one-time passcodes (OTP).',
    legitReasons: 'Default messaging apps, SMS backup utilities, or caller ID tools.',
    redFlagWhen: 'Games, flashlights, PDF readers, photo editors, or coupon apps ask for it.',
    settingTip: 'Deny this immediately unless the app is literally your main texting app.',
  },
  {
    id: 'accessibility',
    term: 'BIND_ACCESSIBILITY_SERVICE',
    plainName: 'Full screen reading & tap control',
    category: 'android',
    categoryLabel: 'Android',
    riskLevel: 'high',
    summary: 'One of the most powerful Android permissions. It can read everything displayed on screen (passwords, banking balances) and tap buttons as if it were you.',
    legitReasons: 'Screen readers for vision accessibility, password managers filling forms, or automation tools like Tasker.',
    redFlagWhen: 'Any sideloaded APK, document viewer, cleaner app, or unexpected update urges you to turn on Accessibility.',
    settingTip: 'Never enable Accessibility for an app downloaded outside the official store unless you personally know and trust its developer.',
  },
  {
    id: 'overlay',
    term: 'SYSTEM_ALERT_WINDOW',
    plainName: 'Draw over other apps',
    category: 'android',
    categoryLabel: 'Android',
    riskLevel: 'high',
    summary: 'Allows an app to float invisible or fake screens on top of other apps, which scammers use to steal passwords or trick you into tapping hidden buttons.',
    legitReasons: 'Chat head bubbles, blue-light screen filters, or call-screening popups.',
    redFlagWhen: 'Utility apps or games demand it right after installing.',
    settingTip: 'Turn off under Settings > Apps > Special app access > Display over other apps.',
  },
  {
    id: 'install-packages',
    term: 'REQUEST_INSTALL_PACKAGES',
    plainName: 'Install other apps',
    category: 'android',
    categoryLabel: 'Android',
    riskLevel: 'high',
    summary: 'Lets an app download and prompt you to install extra APK files, commonly used to drop secondary malware after passing an initial check.',
    legitReasons: 'Alternative app stores, file managers, or web browsers you use to install trusted apps.',
    redFlagWhen: 'A calculator, wallpaper app, or game asks for "Install unknown apps."',
    settingTip: 'Revoke in Settings > Apps > Special app access > Install unknown apps.',
  },
  {
    id: 'fine-location',
    term: 'ACCESS_FINE_LOCATION / Precise Location',
    plainName: 'Exact GPS street address',
    category: 'android',
    categoryLabel: 'Android',
    riskLevel: 'medium',
    summary: 'Pinpoints your phone within a few meters, enough to identify your exact house, workplace, or daily route.',
    legitReasons: 'Maps, rideshare, food delivery, local transit, or camera geotagging.',
    redFlagWhen: 'Weather, news, or shopping apps demand "Always" or "Precise" when city-level "Approximate" works fine.',
    settingTip: 'Choose "While using the app" and switch off Precise Location if approximate is good enough.',
  },
  {
    id: 'background-location',
    term: 'ACCESS_BACKGROUND_LOCATION',
    plainName: 'Track location even when closed',
    category: 'android',
    categoryLabel: 'Android',
    riskLevel: 'high',
    summary: 'Continuously gathers where you go 24/7, which both reduces privacy and steadily drains battery via GPS and cell lookups.',
    legitReasons: 'Family safety sharing, smart home geofencing, or automated workout recorders.',
    redFlagWhen: 'Retail, weather, coupon, or social apps insist on "Allow all the time."',
    settingTip: 'Downgrade to "Allow only while using the app" unless you actively need closed-app alerts.',
  },
  {
    id: 'read-contacts',
    term: 'READ_CONTACTS',
    plainName: 'Read your address book',
    category: 'android',
    categoryLabel: 'Android',
    riskLevel: 'medium',
    summary: 'Copies names, phone numbers, and email addresses of everyone stored in your contacts.',
    legitReasons: 'Phone dialers, messaging apps, email clients, or finding friends on a social network.',
    redFlagWhen: 'Single-player games, flashlights, scanners, or wallpaper apps request it.',
    settingTip: 'Deny unless you actually want the app to message or call people in your contacts.',
  },
  {
    id: 'camera',
    term: 'CAMERA',
    plainName: 'Take photos & record video',
    category: 'android',
    categoryLabel: 'Android',
    riskLevel: 'medium',
    summary: 'Grants access to front and rear cameras while the app is open (or running a foreground service).',
    legitReasons: 'Camera apps, QR scanners, video calling, or banking check deposit.',
    redFlagWhen: 'A flashlight app on modern phones asks for Camera (modern OS APIs control the torch directly), or a file tool asks unexpectedly.',
    settingTip: 'Allow only while using, and watch for the green camera indicator dot in your status bar.',
  },
  {
    id: 'record-audio',
    term: 'RECORD_AUDIO',
    plainName: 'Use your microphone',
    category: 'android',
    categoryLabel: 'Android',
    riskLevel: 'high',
    summary: 'Allows recording nearby conversations and ambient audio whenever active.',
    legitReasons: 'Voice memos, phone/video calls, voice assistants, or dictation apps.',
    redFlagWhen: 'Games, calculators, PDF viewers, or news readers ask for microphone access.',
    settingTip: 'Set to "Ask every time" or "Don’t allow" for apps that do not need voice features.',
  },
  {
    id: 'boot-completed',
    term: 'RECEIVE_BOOT_COMPLETED',
    plainName: 'Auto-start when phone turns on',
    category: 'android',
    categoryLabel: 'Android',
    riskLevel: 'low',
    summary: 'Lets the app launch background tasks automatically after every device restart without you opening it.',
    legitReasons: 'Alarm clocks, messaging apps, VPNs, and reminder apps.',
    redFlagWhen: 'Combined with wakelocks, high background data, or an app you rarely use.',
    settingTip: 'Harmless alone, but restrict background battery use if you notice slow startups or drain.',
  },
  {
    id: 'notification-listener',
    term: 'BIND_NOTIFICATION_LISTENER_SERVICE',
    plainName: 'Read all your notifications',
    category: 'android',
    categoryLabel: 'Android',
    riskLevel: 'high',
    summary: 'Can read every alert that arrives — including message previews, bank alerts, and 2-step login codes — and even dismiss them silently.',
    legitReasons: 'Smartwatch companion apps, car dashboards, or Do Not Disturb managers.',
    redFlagWhen: 'Any unrelated utility app or game requests "Notification access."',
    settingTip: 'Audit Settings > Notifications > Notification read, reply & control periodically.',
  },
  {
    id: 'all-files',
    term: 'MANAGE_EXTERNAL_STORAGE',
    plainName: 'Access every file on your phone',
    category: 'android',
    categoryLabel: 'Android',
    riskLevel: 'high',
    summary: 'Bypasses modern folder isolation so the app can read, modify, or delete downloads, photos, and saved documents across the entire device.',
    legitReasons: 'Dedicated file managers, full-device backup apps, and antivirus scanners.',
    redFlagWhen: 'Single-purpose apps (ringtone makers, meme apps, calculators) demand full storage access.',
    settingTip: 'Prefer apps that use the system file picker so you only share the specific file you choose.',
  },
  {
    id: 'ios-local-network',
    term: 'NSLocalNetworkUsageDescription',
    plainName: 'Find devices on your Wi-Fi',
    category: 'ios',
    categoryLabel: 'iOS',
    riskLevel: 'medium',
    summary: 'Lets an iPhone/iPad app discover and talk to smart TVs, printers, speakers, and other gadgets on your home Wi-Fi.',
    legitReasons: 'Casting video to a TV, controlling smart lights, printing, or local multiplayer.',
    redFlagWhen: 'Shopping or ad-supported apps ask for it even though you never connect them to home devices (sometimes used for ad fingerprinting).',
    settingTip: 'Tap "Don’t Allow" first — you can turn it back on in Settings if casting or printing stops working.',
  },
  {
    id: 'ios-tracking',
    term: 'NSUserTrackingUsageDescription (ATT)',
    plainName: 'Track across other apps & sites',
    category: 'ios',
    categoryLabel: 'iOS',
    riskLevel: 'medium',
    summary: 'Asks permission to tie your activity in this app to ads and data brokers across other companies’ apps and websites.',
    legitReasons: 'Personalized advertising and ad-campaign measurement.',
    redFlagWhen: 'No app requires this to function properly.',
    settingTip: 'Safely tap "Ask App Not to Track" — the app will still work normally.',
  },
  {
    id: 'ios-photos-full',
    term: 'NSPhotoLibraryUsageDescription (Full Access)',
    plainName: 'Browse your entire photo library',
    category: 'ios',
    categoryLabel: 'iOS',
    riskLevel: 'medium',
    summary: 'Lets the app scan all your photos, videos, screenshots, and the date/location attached to them.',
    legitReasons: 'Backup services, photo organizers, and editing apps.',
    redFlagWhen: 'A profile-picture uploader or single-form app wants Full Access instead of Selected Photos.',
    settingTip: 'Pick "Limit Access / Select Photos" to share only the exact pictures needed.',
  },
  {
    id: 'ios-bluetooth',
    term: 'NSBluetoothAlwaysUsageDescription',
    plainName: 'Use Bluetooth in the background',
    category: 'ios',
    categoryLabel: 'iOS',
    riskLevel: 'medium',
    summary: 'Allows Bluetooth connections even when closed. Useful for wearables, but also used by store beacons to detect proximity.',
    legitReasons: 'Headphones, smartwatches, medical sensors, and car stereos.',
    redFlagWhen: 'Retail or food apps ask for Bluetooth when you have no paired accessory.',
    settingTip: 'Deny Bluetooth for apps that do not pair with a physical gadget.',
  },
  {
    id: 'ios-clipboard',
    term: 'Paste from Other Apps prompt',
    plainName: 'Reading what you copied',
    category: 'ios',
    categoryLabel: 'iOS',
    riskLevel: 'medium',
    summary: 'Alerts you when an app tries to read your clipboard, which might hold passwords, bank numbers, or private links.',
    legitReasons: 'Pasting a tracking number, URL, or verification code right after you tap a paste button.',
    redFlagWhen: 'An app reads your clipboard the moment it opens before you tap anything.',
    settingTip: 'Tap "Don’t Allow" unless you are actively pasting something into that screen.',
  },
  {
    id: 'ios-bg-modes',
    term: 'UIBackgroundModes (location / fetch / audio)',
    plainName: 'Stay awake when you leave the app',
    category: 'ios',
    categoryLabel: 'iOS',
    riskLevel: 'medium',
    summary: 'Declares reasons iOS should let the app keep running or wake up after you swipe it away.',
    legitReasons: 'Navigation, music players, VoIP calls, and periodic news/email refresh.',
    redFlagWhen: 'A simple utility lists silent audio or continuous location to stay alive longer.',
    settingTip: 'Turn off Background App Refresh for non-essential apps in Settings > General.',
  },
  {
    id: 'ext-all-urls',
    term: '<all_urls> / *://*/*',
    plainName: 'Read & change every site you visit',
    category: 'browser',
    categoryLabel: 'Browser',
    riskLevel: 'high',
    summary: 'Grants the extension permission to see page text, form entries, shopping carts, and even inject ads or scripts on every website.',
    legitReasons: 'Password managers, dark-mode stylers, ad blockers, or grammar checkers.',
    redFlagWhen: 'A niche tool (single-site downloader, PDF converter, cursor skin) asks for all websites.',
    settingTip: 'Switch site access to "On click" or specific sites in your browser’s extension settings.',
  },
  {
    id: 'ext-cookies',
    term: 'cookies',
    plainName: 'Access your login session tokens',
    category: 'browser',
    categoryLabel: 'Browser',
    riskLevel: 'high',
    summary: 'Cookies often store the secret token proving you are signed in to email, banking, or social accounts. Exposing them can allow session hijacking.',
    legitReasons: 'Cookie managers, privacy cleaners, or developer testing tools.',
    redFlagWhen: 'Simple themes, coupon finders, or font changers ask for cookie access.',
    settingTip: 'Only grant cookie access to extensions from well-verified, open-source or major publishers.',
  },
  {
    id: 'ext-clipboard',
    term: 'clipboardRead',
    plainName: 'Read anything you copy in the browser',
    category: 'browser',
    categoryLabel: 'Browser',
    riskLevel: 'high',
    summary: 'Can inspect text you copy (like crypto addresses, passwords, or private notes) without waiting for you to press Ctrl+V.',
    legitReasons: 'Clipboard history tools or specialized note clippers.',
    redFlagWhen: 'Shopping extensions, video downloaders, or weather widgets request it.',
    settingTip: 'Remove extensions asking for background clipboard reads unless that is their main job.',
  },
  {
    id: 'ext-tabs',
    term: 'tabs / history',
    plainName: 'See every website address & title open',
    category: 'browser',
    categoryLabel: 'Browser',
    riskLevel: 'medium',
    summary: 'Reveals every URL, search query, and tab title you open — allowing detailed browsing-history profiling.',
    legitReasons: 'Tab organizers, session savers, and bookmark managers.',
    redFlagWhen: 'Combined with <all_urls> on an unknown free utility.',
    settingTip: 'Check the publisher’s privacy policy and review count before installing.',
  },
  {
    id: 'ext-webrequest',
    term: 'webRequest / declarativeNetRequest',
    plainName: 'Intercept or modify web traffic',
    category: 'browser',
    categoryLabel: 'Browser',
    riskLevel: 'medium',
    summary: 'Lets an extension watch, block, or redirect connections your browser makes.',
    legitReasons: 'Ad blockers, HTTPS enforcers, and tracker shields.',
    redFlagWhen: 'Unrelated extensions redirect shopping links or inject tracking parameters.',
    settingTip: 'Keep only one reputable blocker installed rather than stacking several overlapping ones.',
  },
  {
    id: 'wakelock',
    term: 'Partial WakeLock',
    plainName: 'Keeps the processor awake silently',
    category: 'battery_files',
    categoryLabel: 'Battery & Files',
    riskLevel: 'medium',
    summary: 'Stops your phone’s CPU from entering deep sleep even while the screen is black, causing overnight drain and warmth.',
    legitReasons: 'Active downloads, music playback, GPS turn-by-turn navigation, or voice calls.',
    redFlagWhen: 'Held hundreds of times overnight by a weather, shopping, or social app you did not open.',
    settingTip: 'Set that app’s battery mode to "Restricted" or turn off Background App Refresh.',
  },
  {
    id: 'double-ext',
    term: 'Double extension (.pdf.exe)',
    plainName: 'Disguised program filename',
    category: 'battery_files',
    categoryLabel: 'Battery & Files',
    riskLevel: 'high',
    summary: 'Windows and some email clients hide the final extension by default, so "invoice.pdf.exe" can look like a PDF while actually being a runnable program.',
    legitReasons: 'Almost none for consumer documents, photos, or invoices.',
    redFlagWhen: 'Always treat unexpected double extensions ending in .exe, .scr, .bat, .js, or .apk as a strong red flag.',
    settingTip: 'Turn on "File name extensions" in Windows File Explorer View options.',
  },
  {
    id: 'magic-mismatch',
    term: 'Magic-byte mismatch',
    plainName: 'File contents do not match the label',
    category: 'battery_files',
    categoryLabel: 'Battery & Files',
    riskLevel: 'high',
    summary: 'Every file format starts with hidden signature bytes. If a file named ".jpg" or ".pdf" actually starts with Windows executable bytes (MZ), it was disguised.',
    legitReasons: 'Occasional misnamed exports from niche software (for example, a PNG saved with a .jpg extension).',
    redFlagWhen: 'A document or image turns out to be a program binary or archive.',
    settingTip: 'Do not open mismatched executable files — delete them and verify with the sender through another channel.',
  },
  {
    id: 'office-macro',
    term: 'Macro-enabled Office file (.docm / .xlsm)',
    plainName: 'Document with embedded code',
    category: 'battery_files',
    categoryLabel: 'Battery & Files',
    riskLevel: 'high',
    summary: 'Standard documents only display text/numbers, while macro-enabled files can execute scripts that download malware if you approve the yellow warning bar.',
    legitReasons: 'Automated company spreadsheets or accounting templates shared internally.',
    redFlagWhen: 'Emailed invoices, resumes, shipping notices, or HR forms tell you to "Enable Content to view."',
    settingTip: 'Never click Enable Content on an unexpected file; ask the sender for a plain PDF instead.',
  },
  {
    id: 'unsigned-binary',
    term: 'SmartScreen / Gatekeeper unsigned warning',
    plainName: 'No verified publisher signature',
    category: 'battery_files',
    categoryLabel: 'Battery & Files',
    riskLevel: 'medium',
    summary: 'The operating system cannot confirm who made the installer or whether anyone altered it after it was built.',
    legitReasons: 'Small independent open-source tools or brand-new releases from tiny developers.',
    redFlagWhen: 'Supposedly from a major company (like Adobe, Chrome, Zoom, or a bank) — real major vendors sign every installer.',
    settingTip: 'Download again only from the official vendor domain rather than search-ad links or email attachments.',
  },
  {
    id: 'thermal-throttle',
    term: 'Thermal throttling / CPU runaway',
    plainName: 'Overheating slowdown loop',
    category: 'battery_files',
    categoryLabel: 'Battery & Files',
    riskLevel: 'medium',
    summary: 'A stuck background script, video decoder, or aggressive ad tracker keeps the chip busy near 100%, forcing the device to slow down to cool off.',
    legitReasons: 'Long 4K video recording, 3D gaming, or heavy photo exports.',
    redFlagWhen: 'Happens while just reading articles, idle on a desk, or charging.',
    settingTip: 'Force-close the top energy consumer in Battery settings (phone) or Activity Monitor / Task Manager (computer).',
  },
  {
    id: 'sha256-hash',
    term: 'SHA-256 checksum',
    plainName: 'Unique digital fingerprint of a file',
    category: 'battery_files',
    categoryLabel: 'Battery & Files',
    riskLevel: 'low',
    summary: 'A 64-character fingerprint calculated from the exact bytes of a file. Changing even one single character completely alters the hash.',
    legitReasons: 'Confirming a download matches the official checksum published on a developer’s release page.',
    redFlagWhen: 'Your calculated SHA-256 differs from the official checksum listed by the publisher.',
    settingTip: 'Compare hashes character-for-character when downloading system installers or sensitive tools.',
  },
];

export const BATTERY_GUIDE_TOPICS: BatteryGuideTopic[] = [
  {
    id: 'overnight-drain',
    title: 'Rapid overnight battery drop',
    symptom: 'Battery falls 10–25% overnight while the screen stays off.',
    drainLevel: 'Heavy drain',
    whatIsHappening:
      'One or more apps are holding partial wakelocks, retrying failed network uploads, or running scheduled sync loops every few minutes instead of letting the device enter deep sleep.',
    androidSteps: [
      'Open Settings > Battery > Battery usage and sort by usage since last full charge.',
      'Tap any surprising app with high "Background" minutes and select Restricted.',
      'Disable Wi-Fi/Bluetooth background scanning under Settings > Location > Location services if you rarely use indoor mapping.',
    ],
    iosSteps: [
      'Open Settings > Battery and tap "Show Activity" to compare On Screen vs. Background time.',
      'Go to Settings > General > Background App Refresh and switch off non-essential apps.',
      'Force-close apps stuck retrying an upload, then reboot once to clear stale background tasks.',
    ],
    desktopSteps: [
      'On Windows, open Settings > System > Power & battery > Battery usage per app to see background hours.',
      'On macOS, open Activity Monitor > Energy tab and sort by "12 hr Power" and "Preventing Sleep."',
      'Close unused browser tabs running live video players, crypto widgets, or auto-refreshing dashboards.',
    ],
  },
  {
    id: 'location-polling',
    title: 'GPS icon stuck on or appearing constantly',
    symptom: 'The location arrow flickers even when you are not navigating.',
    drainLevel: 'Moderate drain',
    whatIsHappening:
      'Apps set to "Always" with Precise Location repeatedly wake the GPS radio, Wi-Fi scanner, and cellular modem to record coordinates for weather alerts, geofencing, or targeted ads.',
    androidSteps: [
      'Open Settings > Location > App location permissions and review every app under "Allowed all the time."',
      'Switch non-essential apps to "Allow only while using the app."',
      'Turn off "Use precise location" for weather, shopping, and local news apps.',
    ],
    iosSteps: [
      'Open Settings > Privacy & Security > Location Services.',
      'Change apps marked "Always" to "While Using the App" unless you rely on automated home/safety alerts.',
      'Scroll down to System Services to spot unexpected persistent location toggles.',
    ],
    desktopSteps: [
      'On Windows, go to Settings > Privacy & security > Location and turn off apps that do not need GPS.',
      'On macOS, go to System Settings > Privacy & Security > Location Services and uncheck rarely used apps.',
      'Check browser site permissions so random shopping tabs cannot keep polling your location.',
    ],
  },
  {
    id: 'warm-idle',
    title: 'Phone or laptop feels warm while idle',
    symptom: 'Device gets noticeably hot in your pocket or with the lid closed.',
    drainLevel: 'Heavy drain',
    whatIsHappening:
      'A stuck background process, corrupted photo indexing loop, rogue browser tab, or aggressive ad SDK is keeping CPU cores awake at high clock speeds.',
    androidSteps: [
      'Check Settings > Battery > Battery usage for any app showing unusually high active time today.',
      'Restart the device once to clear hung media-scanning or camera services.',
      'Remove recently installed free games, cleaners, or sideloaded apps that started right before the heat began.',
    ],
    iosSteps: [
      'Check Settings > Battery for any app showing sudden spikes in Background activity.',
      'Pause iCloud Photos syncing temporarily if you just imported hundreds of videos.',
      'Check for pending OS updates under Settings > General > Software Update.',
    ],
    desktopSteps: [
      'Open Task Manager (Windows) or Activity Monitor (macOS) and sort by CPU %. ',
      'Look for a single browser tab or helper process pinned near 100% CPU.',
      'Quit stalled updater helpers or unnecessary startup apps under Login Items / Startup Apps.',
    ],
  },
  {
    id: 'persistent-services',
    title: 'Unknown "running in background" alerts',
    symptom: 'System warns that a service stays active even after closing the app.',
    drainLevel: 'Preventive check',
    whatIsHappening:
      'Android and desktop operating systems show persistent notifications when an app requests a foreground service exemption so it will not be closed automatically.',
    androidSteps: [
      'Swipe down to inspect the exact app name issuing the persistent notification.',
      'Open its App Info page > Notifications to confirm whether you genuinely need live tracking (like a VPN or music).',
      'If not needed, tap Force Stop, restrict background battery, or uninstall.',
    ],
    iosSteps: [
      'Check Settings > Privacy & Security > App Privacy Report to see which apps wake up most frequently.',
      'Remove unused widgets from your Home Screen and Lock Screen — widgets refresh data periodically.',
      'Disable Live Activities for apps you do not actively track.',
    ],
    desktopSteps: [
      'Review system tray / menu bar icons and quit utilities you no longer use.',
      'Disable "Continue running background apps when closed" inside your browser settings if idle RAM/battery suffers.',
      'Run a quick built-in antivirus scan if an unrecognized process automatically re-launches after quitting.',
    ],
  },
];
