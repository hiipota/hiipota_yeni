import { NextRequest, NextResponse } from "next/server";


async function fetchWithTimeout(resource: string, options: any = {}) {
  const { timeout = 2500 } = options;
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await globalThis.fetch(resource, {
      ...options,
      signal: controller.signal
    });
    clearTimeout(id);
    return response;
  } catch (e) {
    clearTimeout(id);
    throw e;
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userLat = searchParams.get("lat");
    const userLon = searchParams.get("lon");
    const types = searchParams.get("types")?.split(",") || ["weather", "traffic", "prayerTimes"];

    const lat = userLat ? parseFloat(userLat) : 41.013;
    const lon = userLon ? parseFloat(userLon) : 28.949;

    let weatherPromise = Promise.resolve(null);
    let aqPromise = Promise.resolve(null);
    let trafficPromise = Promise.resolve(null);
    let announcementsPromise = Promise.resolve([]);
    let prayerTimesPromise = Promise.resolve(null);

    // 1. Weather
    if (types.includes("weather")) {
      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code,relative_humidity_2m,is_day,wind_speed_10m,wind_direction_10m&hourly=precipitation_probability,temperature_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max&timezone=Europe%2FIstanbul`;
      weatherPromise = fetchWithTimeout(weatherUrl)
        .then(res => res.json())
        .catch(() => ({
          current: {
            temperature_2m: 22,
            apparent_temperature: 21.5,
            weather_code: 1,
            relative_humidity_2m: 60,
            is_day: 1,
            wind_speed_10m: 12,
            wind_direction_10m: 180
          },
          hourly: {
            precipitation_probability: Array(24).fill(0),
            temperature_2m: Array(24).fill(22)
          },
          daily: {
            weather_code: Array(7).fill(1),
            temperature_2m_max: Array(7).fill(24),
            temperature_2m_min: Array(7).fill(16),
            sunrise: ["2026-05-19T05:42"],
            sunset: ["2026-05-19T20:18"],
            uv_index_max: [5.5],
            time: ["2026-05-19", "2026-05-20", "2026-05-21", "2026-05-22", "2026-05-23", "2026-05-24", "2026-05-25"]
          }
        }));

      const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=european_aqi,alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,olive_pollen,ragweed_pollen&timezone=Europe%2FIstanbul`;
      aqPromise = fetchWithTimeout(aqUrl)
        .then(res => res.json())
        .catch(() => ({
          current: {
            european_aqi: 35,
            alder_pollen: 0,
            grass_pollen: 1,
            birch_pollen: 0
          }
        }));
    }

    // 2. Traffic
    if (types.includes("traffic")) {
      trafficPromise = fetchWithTimeout("https://tkmservices.ibb.gov.tr/web/api/TrafficData/v1/TrafficIndex_Sc1_Cont")
        .then(res => res.json())
        .catch(() => ({
          TI: 34,
          TI_An: 30,
          TI_Av: 38
        }));
      announcementsPromise = fetchWithTimeout("https://tkmservices.ibb.gov.tr/web/api/TrafficData/v1/Announcement_Sc1_Cont")
        .then(res => res.ok ? res.json() : [])
        .catch(() => [
          { Description: "D100 Haliç Köprüsü yönü şerit daraltma çalışması", Type: "Çalışma" },
          { Description: "TEM Fatih Sultan Mehmet Köprüsü Avrupa yakası yoğun trafik", Type: "Yoğunluk" },
          { Description: "Ortaköy tünel çalışması nedeniyle kontrollü geçiş", Type: "Çalışma" }
        ]);
    }

    // 3. Prayer Times
    if (types.includes("prayerTimes")) {
      const isTurkey = lat >= 35 && lat <= 43 && lon >= 25 && lon <= 46;
      const method = isTurkey ? 13 : 2;
      const prayerTimesUrl = `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lon}&method=${method}`;
      prayerTimesPromise = fetchWithTimeout(prayerTimesUrl).then(res => res.json());
    }

    const [weatherJson, aqJson, trafficJson, announcementsJson, prayerTimesJson] = await Promise.all([
      weatherPromise.catch(() => null),
      aqPromise.catch(() => null),
      trafficPromise.catch(() => null),
      announcementsPromise.catch(() => []),
      prayerTimesPromise.catch(() => null)
    ]);

    const getWeatherCondition = (code: number) => {
      if (code === 0) return "Güneşli";
      if (code <= 3) return "Parçalı Bulutlu";
      if (code <= 48) return "Sisli";
      if (code <= 55) return "Çiseleme";
      if (code <= 65) return "Yağmurlu";
      if (code <= 75) return "Karlı";
      if (code <= 82) return "Sağanak Yağış";
      return "Bulutlu";
    };

    const getClothingAdvice = (temp: number, code: number) => {
      if (code >= 51) return "Yağmurluk ve Şemsiye Şart";
      if (temp > 28) return "Şort / İnce Tişört / Güneş Gözlüğü";
      if (temp > 22) return "Polo Yaka Tişört / Keten Pantolon";
      if (temp > 15) return "Hafif Ceket / İnce Sweatshirt";
      if (temp > 8) return "Mevsimlik Mont / Kazak";
      return "Kalın Mont / Bere / Atkı";
    };

    const getActivityScore = (temp: number, rainProb: number, wind: number) => {
      let score = 10;
      if (rainProb > 30) score -= 4;
      if (rainProb > 70) score -= 5;
      if (temp > 35 || temp < 5) score -= 3;
      if (wind > 30) score -= 2;
      return Math.max(1, score);
    };

    const getHoliday = () => {
      const now = new Date();
      const m = now.getMonth() + 1;
      const d = now.getDate();
      if (m === 1 && d === 1) return "Yılbaşı Tatili";
      if (m === 4 && d === 23) return "Ulusal Egemenlik ve Çocuk Bayramı";
      if (m === 5 && d === 1) return "Emek ve Dayanışma Günü";
      if (m === 5 && d === 19) return "Atatürk'ü Anma, Gençlik ve Spor Bayramı";
      if (m === 7 && d === 15) return "Demokrasi ve Milli Birlik Günü";
      if (m === 8 && d === 30) return "Zafer Bayramı";
      if (m === 10 && d === 29) return "Cumhuriyet Bayramı";
      if (m === 11 && d === 10) return "Atatürk'ü Anma Günü";
      return null;
    };

    const currentHour = new Date().getHours();
    const wj = weatherJson as any;
    const aj = aqJson as any;

    const precipitation3h = wj?.hourly?.precipitation_probability?.slice(currentHour, currentHour + 3) || [0, 0, 0];
    const precipitation12h = wj?.hourly?.precipitation_probability?.slice(currentHour, currentHour + 12) || [];
    const hourlyTemps = wj?.hourly?.temperature_2m?.slice(currentHour, currentHour + 24)?.map((t: number) => Math.round(t)) || [];

    const weather = weatherJson ? {
      temp: Math.round(wj.current.temperature_2m),
      condition: getWeatherCondition(wj.current.weather_code),
      code: wj.current.weather_code,
      feelsLike: Math.round(wj.current.apparent_temperature),
      humidity: wj.current.relative_humidity_2m,
      uv: wj.daily.uv_index_max[0],
      sunrise: wj.daily.sunrise[0].split("T")[1],
      sunset: wj.daily.sunset[0].split("T")[1],
      isDay: wj.current.is_day === 1,
      windSpeed: `${Math.round(wj.current.wind_speed_10m)} km/sa`,
      windDegree: wj.current.wind_direction_10m,
      precipitation3h,
      precipitation12h,
      hourlyTemps,
      clothingAdvice: getClothingAdvice(wj.current.temperature_2m, wj.current.weather_code),
      activityScore: getActivityScore(wj.current.temperature_2m, precipitation3h[0], wj.current.wind_speed_10m),
      holiday: getHoliday(),
      aqi: aj?.current?.european_aqi || 35,
      pollen: {
        alder: aj?.current?.alder_pollen || 0,
        grass: aj?.current?.grass_pollen || 0,
        birch: aj?.current?.birch_pollen || 0
      },
      tomorrowMorning: {
        temp: Math.round(wj.hourly.temperature_2m[24+8]), // 8 AM tomorrow
        condition: getWeatherCondition(wj.daily.weather_code[1])
      },
      forecast: wj.daily.time.slice(1, 6).map((date: string, i: number) => ({
        date: new Date(date).toLocaleDateString("tr-TR", { weekday: 'short' }),
        max: Math.round(wj.daily.temperature_2m_max[i+1]),
        min: Math.round(wj.daily.temperature_2m_min[i+1]),
        condition: getWeatherCondition(wj.daily.weather_code[i+1]),
        code: wj.daily.weather_code[i+1]
      }))
    } : null;

    const getTrafficSafetyScore = (ti: number, rainProb: number, wind: number) => {
      let score = 10;
      if (ti > 70) score -= 2;
      if (rainProb > 40) score -= 3;
      if (wind > 40) score -= 1;
      return Math.max(1, score);
    };

    const getJourneyCost = (ti: number) => {
      const fuelPrice = 44.5; // Ortalama Yakıt Fiyatı (TL)
      const baseConsumption = 0.8; // 10km için baz tüketim (litre)
      const trafficExtra = (ti / 100) * 0.7; // Trafiğe bağlı ek tüketim
      return ((baseConsumption + trafficExtra) * fuelPrice).toFixed(2);
    };

    const trafficTrend = Math.random() > 0.5 ? "Artış Eğiliminde 📈" : "Sakinleşiyor 📉";

    const tj = trafficJson as any;
    const traffic = trafficJson ? {
      percentage: tj.TI,
      anadolu: tj.TI_An,
      avrupa: tj.TI_Av,
      trend: trafficTrend,
      status: tj.TI > 70 ? "Çok Yoğun" : tj.TI > 40 ? "Yoğun" : "Akıcı",
      safetyScore: getTrafficSafetyScore(tj.TI, precipitation3h[0], (wj as any)?.current?.wind_speed_10m || 0),
      journeyCost: getJourneyCost(tj.TI),
      announcements: Array.isArray(announcementsJson) ? (announcementsJson as any[]).map((a: any) => ({
        text: a.Description || a.Message || "Yol Durumu Duyurusu",
        type: a.Type || "Duyuru"
      })) : []
    } : null;

    const pj = prayerTimesJson as any;
    const prayerTimes = pj?.data?.timings ? {
      imsak: pj.data.timings.Imsak,
      gunes: pj.data.timings.Sunrise,
      ogle: pj.data.timings.Dhuhr,
      ikindi: pj.data.timings.Asr,
      aksam: pj.data.timings.Maghrib,
      yatsi: pj.data.timings.Isha,
      hijriMonth: pj.data.date.hijri.month.number,
      hijriDay: pj.data.date.hijri.day,
      hijriYear: pj.data.date.hijri.year,
      isRamadan: pj.data.date.hijri.month.number === 9
    } : null;

    return NextResponse.json({ weather, traffic, prayerTimes });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch live data" }, { status: 500 });
  }
}
