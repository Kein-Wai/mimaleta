/**
 * Analiza el clima de una ciudad y devuelve los tags térmicos.
 */
export async function analyzeWeatherAndTags(city, startDateStr) {
  let newTags = [];
  let isHistorical = false;
  let avgMax = null;

  try {
    // 1. GEOCODING (Solo para obtener Latitud y Longitud)
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=es`,
    );
    const geoData = await geoRes.json();

    if (geoData.results && geoData.results.length > 0) {
      const location = geoData.results[0];
      const lat = location.latitude;
      const lon = location.longitude;

      // 2. LÓGICA DE FECHAS (Previsión vs Histórico)
      const safeDateStr = startDateStr
        ? startDateStr
        : new Date().toISOString();
      const today = new Date();
      const tripStart = new Date(safeDateStr);

      if (isNaN(tripStart.getTime())) {
        return { tags: newTags, isHistorical: false, temp: null };
      }

      const diffTime = tripStart - today;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      let weatherUrl = "";

      // 3. CONSULTA AL CLIMA
      if (diffDays >= 0 && diffDays <= 14) {
        isHistorical = false;
        weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max&timezone=auto`;
      } else {
        isHistorical = true;
        const lastYearStart = new Date(tripStart);
        lastYearStart.setFullYear(lastYearStart.getFullYear() - 1);

        const lastYearEnd = new Date(lastYearStart);
        lastYearEnd.setDate(lastYearEnd.getDate() + 7);

        const d1 = lastYearStart.toISOString().split("T")[0];
        const d2 = lastYearEnd.toISOString().split("T")[0];
        weatherUrl = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${d1}&end_date=${d2}&daily=temperature_2m_max&timezone=auto`;
      }

      const weatherRes = await fetch(weatherUrl);
      const weatherData = await weatherRes.json();

      if (weatherData.daily?.temperature_2m_max) {
        const maxTemps = weatherData.daily.temperature_2m_max;
        const validTemps = maxTemps.filter((t) => t !== null);

        if (validTemps.length > 0) {
          avgMax = validTemps.reduce((a, b) => a + b, 0) / validTemps.length;

          // --- NUEVA REGLA DE TEMPERATURAS ---
          if (avgMax > 24) {
            newTags.push("hot");
          } else if (avgMax >= 16 && avgMax <= 24) {
            newTags.push("mild");
          } else {
            newTags.push("cold");
          }
        }
      }
    }
  } catch (e) {
    console.log("Error analizando el clima:", e);
  }

  return {
    tags: newTags,
    isHistorical: isHistorical,
    temp: avgMax ? avgMax.toFixed(1) : null,
  };
}

export function getTranslatedName(i18nObject, currentLang) {
  if (!i18nObject) return "Sin nombre";
  const baseLang = currentLang.split("-")[0];
  return (
    i18nObject[baseLang] ||
    i18nObject["en"] ||
    i18nObject["es"] ||
    Object.values(i18nObject)[0] ||
    "Sin nombre"
  );
}

export function formatLocalDate(date) {
  if (!date) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
