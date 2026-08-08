import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import * as Localization from "expo-localization";
import AsyncStorage from "@react-native-async-storage/async-storage";

import es from "./locales/es.json";
import en from "./locales/en.json";

const resources = {
  es: { translation: es },
  en: { translation: en },
};

// 👇 NUEVO: Plugin que lee y guarda en la memoria interna 👇
const languageDetector = {
  type: "languageDetector",
  async: true,
  detect: async (callback) => {
    try {
      // 1. Miramos si el usuario ya guardó un idioma en sesiones anteriores
      const savedLanguage = await AsyncStorage.getItem("user-language");
      if (savedLanguage) {
        return callback(savedLanguage);
      }

      // 2. Si es la primera vez en la app, usamos el idioma de su móvil
      const deviceLanguage = Localization.getLocales()[0].languageCode;
      return callback(deviceLanguage);
    } catch (error) {
      console.log("Error leyendo el idioma de la memoria:", error);
      return callback("en"); // Por si todo falla, lo ponemos en inglés
    }
  },
  init: () => {},
  cacheUserLanguage: (language) => {
    // 3. Magia pura: Cuando llamas a i18n.changeLanguage(), esto se ejecuta solo y lo guarda
    AsyncStorage.setItem("user-language", language).catch(() => {});
  },
};

i18n
  .use(languageDetector) // <-- Conectamos el plugin a la librería
  .use(initReactI18next)
  .init({
    resources,
    // lng: deviceLanguage, <-- ¡IMPORTANTE! Hemos borrado esta línea porque ahora manda el detector
    fallbackLng: "en",
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
