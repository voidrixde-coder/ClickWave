const german = {
  skip: "Zum Inhalt springen",
  navigation: "Hauptnavigation",
  language: "Sprache",
  navDevices: "Geräte",
  navTray: "Hintergrundsound",
  navDownload: "Download",
  heroFirst: "Dein Sound für",
  heroSecond: "jeden Klick.",
  heroLead: "Gib Tastatur, Maus und Controller deinen eigenen Sound. Sieh deine Eingaben in 3D und hör sie beim Arbeiten und Spielen.",
  download: "Für Windows herunterladen",
  release: "Release auf GitHub",
  studioAlt: "ClickWave im dunklen Design mit mechanischer 3D-Tastatur und den drei aktiven Soundprofilen",
  devicesTitle: "Ein Soundstudio für deine Geräte",
  devicesLead: "Hör dir einen Sound an und entdecke die Geräte in ClickWave.",
  keyboard: "Tastatur",
  keyboardCount: "250 Soundprofile",
  mouse: "Maus",
  mouseCount: "80 Soundprofile",
  controller: "Controller",
  controllerCount: "50 Soundprofile",
  trayLabel: "Test im Windows-Infobereich",
  trayTest: "Privater RAM, gemessen nachdem das Fenster in den Infobereich geschlossen wurde.",
  trayTitle: "Fenster schließen.",
  trayTitleSecond: "Sound läuft weiter.",
  trayLead: "ClickWave 3.0 verarbeitet Eingaben und Hintergrundsound in Rust. Beim Schließen wird das 3D-Fenster aus dem Speicher freigegeben. Deine Sounds laufen in anderen Apps und Spielen weiter.",
  trayNote: "Mit geöffnetem 3D-Fenster ist der RAM-Verbrauch höher.",
  downloadTitle: "Hol dir ClickWave 3.0",
  downloadLead: "Mit geführter Einrichtung, eigenen Themes und Soundprofilen für Tastatur, Maus und Controller.",
  upgradeTitle: "Von ClickWave 2.x umsteigen",
  upgradeText: "Beende ClickWave 2.x im Infobereich und starte einmal den neuen Installer. Die Rust-Version nutzt einen eigenen Programmordner und liest deine bisherigen Einstellungen, Soundpacks und Zuweisungen.",
  windowsTitle: "Windows SmartScreen",
  windowsText: "Der Installer von 3.0.0 ist unsigniert. Windows kann eine SmartScreen-Meldung anzeigen. Die Prüfsumme findest du im GitHub-Release.",
  source: "Quellcode auf GitHub",
  credits: "Soundquellen",
};

const devices = {
  keyboard: {
    sample: { en: "Deep Thock", de: "Deep Thock" },
    alt: { en: "Mechanical keyboard in ClickWave’s interactive 3D view", de: "Mechanische Tastatur in der interaktiven 3D-Ansicht von ClickWave" },
    description: {
      en: "Assign sounds to individual keys, preview Mechvibes packs, and switch between German ISO and US ANSI layouts.",
      de: "Weise einzelnen Tasten Sounds zu, höre Mechvibes-Packs vor und wechsle zwischen ISO-DE QWERTZ und US-ANSI QWERTY.",
    },
  },
  mouse: {
    sample: { en: "Optical Click", de: "Optischer Klick" },
    alt: { en: "Red mouse with a scroll wheel and two side buttons in ClickWave", de: "Rote Maus mit Mausrad und zwei Seitentasten in ClickWave" },
    description: {
      en: "Customize clicks, the scroll wheel, and both side buttons. See each input move on the 3D mouse.",
      de: "Passe Klicks, Mausrad und beide Seitentasten an. Die 3D-Maus bewegt sich bei deinen Eingaben.",
    },
  },
  controller: {
    sample: { en: "Arcade Click", de: "Arcade Click" },
    alt: { en: "Nintendo Switch Pro controller in ClickWave’s 3D device test", de: "Nintendo Switch Pro Controller im 3D-Gerätetest von ClickWave" },
    description: {
      en: "Use the corresponding 3D model for Xbox, PlayStation, or Nintendo Switch Pro. Test sticks, triggers, and buttons.",
      de: "Sieh das passende 3D-Modell für Xbox, PlayStation oder Nintendo Switch Pro. Teste Sticks, Trigger und Tasten.",
    },
  },
};

const labels = {
  en: { play: "Play sample", stop: "Stop sample", audioError: "The sound sample could not be played." },
  de: { play: "Sound anhören", stop: "Sound stoppen", audioError: "Das Klangbeispiel konnte nicht abgespielt werden." },
};

const localized = [...document.querySelectorAll("[data-text], [data-label], [data-alt]")].map((element) => {
  if (element.dataset.text) return { element, key: element.dataset.text, original: element.textContent };
  const [key, attribute] = element.dataset.label ? [element.dataset.label, "aria-label"] : [element.dataset.alt, "alt"];
  return { element, key, attribute, original: element.getAttribute(attribute) };
});
const languageButtons = [...document.querySelectorAll("[data-lang]")];
const tabs = [...document.querySelectorAll("[data-device]")];
const panel = document.querySelector("#device-panel");
const image = document.querySelector("#device-image");
const sample = document.querySelector("#sample");
const sampleTitle = document.querySelector("#sample-title");
const description = document.querySelector("#device-description");
const play = document.querySelector("#play-sample");
const playText = document.querySelector("#play-text");
const audioStatus = document.querySelector("#audio-status");
let language = navigator.language.startsWith("de") ? "de" : "en";
let activeDevice = "keyboard";
try {
  const stored = localStorage.getItem("clickwave-site-language");
  if (stored === "de" || stored === "en") language = stored;
} catch { /* The browser may disable storage. */ }

function updatePlayButton() {
  const playing = !sample.paused && !sample.ended;
  play.setAttribute("aria-pressed", String(playing));
  playText.textContent = playing ? labels[language].stop : labels[language].play;
}

function updateDeviceText() {
  const device = devices[activeDevice];
  image.alt = device.alt[language];
  sampleTitle.textContent = device.sample[language];
  description.textContent = device.description[language];
  updatePlayButton();
}

function setLanguage(next) {
  language = next;
  document.documentElement.lang = language;
  document.title = language === "de" ? "ClickWave — Dein Sound für jeden Klick" : "ClickWave — Sound for every press";
  for (const { element, key, attribute, original } of localized) {
    const value = language === "de" ? german[key] ?? original : original;
    if (attribute) element.setAttribute(attribute, value);
    else element.textContent = value;
  }
  for (const button of languageButtons) button.setAttribute("aria-pressed", String(button.dataset.lang === language));
  updateDeviceText();
}

function selectDevice(tab) {
  if (tab.dataset.device === activeDevice) return;
  activeDevice = tab.dataset.device;
  sample.pause();
  audioStatus.textContent = "";
  sample.src = "assets/" + activeDevice + ".wav";
  image.src = "assets/" + activeDevice + ".png";
  panel.setAttribute("aria-labelledby", tab.id);
  for (const button of tabs) {
    button.setAttribute("aria-selected", String(button === tab));
    button.tabIndex = button === tab ? 0 : -1;
  }
  updateDeviceText();
}

for (const button of languageButtons) {
  button.addEventListener("click", () => {
    setLanguage(button.dataset.lang);
    try { localStorage.setItem("clickwave-site-language", language); }
    catch { /* Keep the selection for this visit. */ }
  });
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectDevice(tab));
  tab.addEventListener("keydown", (event) => {
    const next = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowUp: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      ArrowDown: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectDevice(tabs[next]);
    tabs[next].focus();
  });
});

const mobile = matchMedia("(max-width: 760px)");
const tabList = document.querySelector(".device-tabs");
const setOrientation = () => tabList.setAttribute("aria-orientation", mobile.matches ? "horizontal" : "vertical");
mobile.addEventListener("change", setOrientation);
setOrientation();

play.addEventListener("click", async () => {
  if (!sample.paused) {
    sample.pause();
    return;
  }
  audioStatus.textContent = "";
  try {
    sample.currentTime = 0;
    sample.volume = 0.67;
    await sample.play();
  } catch {
    audioStatus.textContent = labels[language].audioError;
  }
  updatePlayButton();
});
for (const event of ["play", "pause", "ended"]) sample.addEventListener(event, updatePlayButton);
setLanguage(language);
