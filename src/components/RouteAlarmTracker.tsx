"use client";

import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";

interface SavedRoute {
  id: string;
  name: string;
  startName: string;
  endName: string;
  startCoords: { lat: number; lon: number };
  endCoords: { lat: number; lon: number };
  distance: number;
  duration: number;
  preferredCrossing: "none" | "avrasya" | "15temmuz" | "fsm";
  alarm?: {
    targetDuration: number;
    durationMinutes: number;
    options: {
      alternativeCrossingTimes: boolean;
      activeTimeWindow: boolean;
      peakDensityTrendAnalysis: boolean;
    };
    createdAt: number;
    expiresAt: number;
    notifiedCount: number;
    soundEnabled: boolean;
  };
}

// Bosphorus dividing longitude
function getBosphorusLongitude(lat: number): number {
  return 29.04 - (lat - 41.0) * 0.08;
}

// Play a polite alarm sound using AudioContext
const playAlarmSound = () => {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const playNote = (freq: number, start: number, duration: number) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      
      gain.gain.setValueAtTime(0.1, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration - 0.05);
      
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.start(start);
      osc.stop(start + duration);
    };

    const now = audioCtx.currentTime;
    playNote(523.25, now, 0.3); // C5
    playNote(659.25, now + 0.35, 0.5); // E5
  } catch (e) {
    console.error("Audio API error:", e);
  }
};

export default function RouteAlarmTracker() {
  const { data: session } = useSession();
  const userEmail = session?.user?.email;
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!userEmail) return;

    const checkAlarms = async () => {
      const key = `saved_routes_${userEmail}`;
      let routes: SavedRoute[] = [];
      try {
        routes = JSON.parse(localStorage.getItem(key) || "[]");
      } catch (e) {
        return;
      }

      let updated = false;

      for (let i = 0; i < routes.length; i++) {
        const route = routes[i];
        if (!route.alarm) continue;

        const now = Date.now();

        // Check if alarm has expired
        if (now > route.alarm.expiresAt) {
          console.log(`Alarm for route ${route.name} has expired.`);
          delete route.alarm;
          updated = true;
          continue;
        }

        // Check if maximum notification count (2 times) has been reached
        if (route.alarm.notifiedCount >= 3) {
          continue;
        }

        // Calculate and verify duration
        try {
          // 1. Fetch live traffic percentage and incidents
          const trafficRes = await fetch("/api/live-info?types=traffic");
          const trafficData = await trafficRes.json();
          const trafficPercentage = trafficData?.traffic?.percentage || 35;
          const activeIncidents = trafficData?.traffic?.announcements || [];

          // 2. Fetch OSRM route data
          const { lat: lat1, lon: lon1 } = route.startCoords;
          const { lat: lat2, lon: lon2 } = route.endCoords;
          
          const fetchRouteDetails = async (via: string) => {
            const url = `https://router.project-osrm.org/route/v1/driving/${lon1},${lat1};${via}${lon2},${lat2}?overview=full&geometries=geojson`;
            const res = await fetch(url);
            const data = await res.json();
            
            if (data.code === "Ok" && data.routes && data.routes[0]) {
              const r = data.routes[0];
              const coords = r.geometry.coordinates.map((c: any) => [c[1], c[0]]);
              const dist = parseFloat((r.distance / 1000).toFixed(1));
              
              // Count color/segment density like in calculateTrafficRoute
              let countBlue = 0, countOrange = 0, countRed = 0, countPurple = 0, countPink = 0;
              const step = Math.max(1, Math.floor(coords.length / 30));
              
              for (let k = 0; k < coords.length; k += step) {
                const [lat, lon] = coords[k];
                let matchedIncident = null;
                for (const inc of activeIncidents) {
                  const distToInc = Math.sqrt(Math.pow(lat - inc.lat, 2) + Math.pow(lon - inc.lon, 2));
                  if (distToInc < 0.018) {
                    matchedIncident = inc;
                    break;
                  }
                }
                
                if (matchedIncident) {
                  const type = matchedIncident.type.toLowerCase();
                  const desc = matchedIncident.desc.toLowerCase();
                  if (type.includes("çalışma") || type.includes("bakım") || desc.includes("çalışma") || desc.includes("şşerit daralt")) {
                    countPurple++;
                  } else if (type.includes("kaza") || desc.includes("kaza") || desc.includes("hasarlıı")) {
                    countPink++;
                  } else {
                    countRed++;
                  }
                } else {
                  const HOTSPOTS = [
                    { lat: 41.091, lon: 29.062, weight: 1.2 },
                    { lat: 41.046, lon: 29.034, weight: 1.3 },
                    { lat: 41.003, lon: 29.020, weight: 1.1 },
                    { lat: 41.050, lon: 28.941, weight: 1.2 },
                    { lat: 41.057, lon: 28.810, weight: 1.1 },
                    { lat: 41.067, lon: 29.010, weight: 1.3 },
                    { lat: 40.998, lon: 29.052, weight: 1.2 },
                    { lat: 41.048, lon: 29.022, weight: 1.0 },
                    { lat: 40.975, lon: 29.095, weight: 1.1 },
                    { lat: 41.010, lon: 29.015, weight: 1.0 }
                  ];

                  let minDistance = 999;
                  let closestHotspot = HOTSPOTS[0];

                  for (const hot of HOTSPOTS) {
                    const d = Math.sqrt(Math.pow((lat - hot.lat) * 111, 2) + Math.pow((lon - hot.lon) * 85, 2));
                    if (d < minDistance) {
                      minDistance = d;
                      closestHotspot = hot;
                    }
                  }

                  const impactRadius = 2.5 * (trafficPercentage / 35) * closestHotspot.weight;
                  const outerRadius = 5.0 * (trafficPercentage / 35) * closestHotspot.weight;

                  if (minDistance <= impactRadius) {
                    countRed++;
                  } else if (minDistance <= outerRadius) {
                    countOrange++;
                  } else {
                    countBlue++;
                  }
                }
              }
              
              const totalSegs = countBlue + countOrange + countRed + countPurple + countPink || 1;
              const delayMultiplier = 1.0 
                + (countRed / totalSegs) * 1.2 
                + (countOrange / totalSegs) * 0.3 
                + (countPurple / totalSegs) * 0.6 
                + (countPink / totalSegs) * 1.5;

              const baseDuration = r.duration / 60;
              const finalDuration = Math.round(baseDuration * delayMultiplier);
              return { duration: finalDuration, distance: dist };
            }
            return null;
          };

          let calculated: { duration: number, distance: number } | null = null;
          if (route.preferredCrossing === "none") {
            const side1 = lon1 >= getBosphorusLongitude(lat1);
            const side2 = lon2 >= getBosphorusLongitude(lat2);
            const crossesSides = (side1 !== side2);

            if (crossesSides) {
              const [rAvrasya, r15Temmuz, rFSM] = await Promise.all([
                fetchRouteDetails("29.020,41.003;"),
                fetchRouteDetails("29.034,41.046;"),
                fetchRouteDetails("29.062,41.091;")
              ]);
              const valid = [rAvrasya, r15Temmuz, rFSM].filter(Boolean) as { duration: number, distance: number }[];
              if (valid.length > 0) {
                valid.sort((a, b) => a.duration - b.duration);
                calculated = valid[0];
              }
            }
          }

          if (!calculated) {
            let viaStr = "";
            if (route.preferredCrossing === "avrasya") viaStr = "29.020,41.003;";
            else if (route.preferredCrossing === "15temmuz") viaStr = "29.034,41.046;";
            else if (route.preferredCrossing === "fsm") viaStr = "29.062,41.091;";
            calculated = await fetchRouteDetails(viaStr);
          }

          if (calculated) {
            const currentDuration = calculated.duration;
            const targetDuration = route.alarm.targetDuration;

            console.log(`Checking route: ${route.name}. Current: ${currentDuration} min. Target: <= ${targetDuration} min.`);

                        let weatherWarning = "";
            try {
              const wRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat1}&longitude=${lon1}&hourly=precipitation&forecast_hours=2`);
              const wData = await wRes.json();
              const precipitation = wData?.hourly?.precipitation?.[1] || 0;
              if (precipitation > 0.5) weatherWarning = "🌧️ Güzergah üzerinde şiddetli yağış bekleniyor, yola erken çıkmanız önerilir!";
              else if (precipitation > 0.1) weatherWarning = "🌦️ Güzergah üzerinde hafif yağış bekleniyor.";
            } catch(e) {}

            // Verify if duration meets the target duration alarm threshold
            if (currentDuration <= targetDuration) {
              // 1. Browser Notification
              if (typeof window !== "undefined" && "Notification" in window) {
                if (Notification.permission === "granted") {
                  new Notification(`Hiipota Trafik Alarmı: ${route.name}`, {
                    body: `Rotanız ${currentDuration} dakikaya düştü! Belirlediğiniz eşik: ${targetDuration} dk.`,
                    icon: "/favicon.ico"
                  });
                } else if (Notification.permission !== "denied") {
                  Notification.requestPermission();
                }
              }

              // 2. Local Sound Alert
              if (route.alarm.soundEnabled) {
                playAlarmSound(); if (typeof document !== "undefined") { const originalTitle = document.title; document.title = "🚨 TRAFİK ALARMI!"; setTimeout(() => { document.title = originalTitle; }, 10000); }
              }

              // 4. Telegram Notification
              try {
                const tToken = localStorage.getItem(`telegram_token_${userEmail}`);
                const tChatId = localStorage.getItem(`telegram_chat_id_${userEmail}`);
                if (tToken && tChatId) {
                  const msg = `🚨 *TRAFİK ALARMI* 🚨\n📍 *Rota:* ${route.name}\n⏱️ *Güncel Süre:* ${currentDuration} dk (Hedef: ${targetDuration} dk)\n${weatherWarning ? weatherWarning + "\n" : ""}🗺️ [Yandex Haritalar'da Aç](https://yandex.com/map-widget/v1/?l=sat,trf&text=${encodeURIComponent(route.endName)})`;
                  await fetch(`https://api.telegram.org/bot${tToken}/sendMessage`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ chat_id: tChatId, text: msg, parse_mode: "Markdown" })
                  });
                }
              } catch (err) {
                console.error("Telegram error:", err);
              }

              // 3. Email Notification API Request
              try {
                await fetch("/api/notifications/route-alarm", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    email: userEmail,
                    routeName: route.name,
                    currentDuration,
                    targetDuration,
                    distance: calculated.distance,
                    startName: route.startName,
                    endName: route.endName
                  })
                });
              } catch (err) {
                console.error("Failed to send route alarm email:", err);
              }

              // Increment notification count (max 2 times)
              route.alarm.notifiedCount++;
              updated = true;

              // Save the active alarm to local storage for dynamic updates
              const currentActiveStr = localStorage.getItem("active_route_alarms") || "[]"; let currentActive = []; try { currentActive = JSON.parse(currentActiveStr); } catch(e){} currentActive.push({ routeName: route.name, currentDuration, targetDuration, timestamp: Date.now() }); localStorage.setItem("active_route_alarms", JSON.stringify(currentActive));
            }
          }
        } catch (err) {
          console.error(`Error calculating route alarm for ${route.name}:`, err);
        }
      }

      if (updated) {
        localStorage.setItem(key, JSON.stringify(routes));
      }
    };

    // Check immediately and then every 2 minutes
    checkAlarms();
    intervalRef.current = setInterval(checkAlarms, 180000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [userEmail]);

  return null;
}
