/**
 * SMS Kütüphanesi
 * DEV_MODE=true › Simüle edilir (gerçek SMS gitmez)
 * Üretimde: smsSettings JSON'ından gateway bilgileri okunur
 *
 * Desteklenen Gateway'ler: Netgsm, İletimerkezi, Twilio, Vonage (Nexmo), MessageBird
 */

export interface SmsSettings {
  provider: string;       // "netgsm" | "iletimerkezi" | "twilio" | "vonage" | "messagebird"
  apiKey: string;
  apiSecret?: string;
  accountSid?: string;    // Twilio
  authToken?: string;     // Twilio
  senderId: string;       // Gönderici ismi/numarası
  apiUrl?: string;        // Özel endpoint (Netgsm vb.)
}

export interface SmsSendResult {
  success: boolean;
  simulated?: boolean;
  simulatedContent?: string;
  error?: string;
}

const DEV_MODE = process.env.DEV_SIMULATION === "true" || process.env.NODE_ENV === "development";

export async function sendSms(
  to: string,
  message: string,
  settings?: SmsSettings | null
): Promise<SmsSendResult> {
  if (DEV_MODE || !settings?.apiKey) {
    // GELİŞTİRME MODU: Simüle et
    console.log("?? [SMS SİMÜLASYON]");
    console.log(`  Alıcı: ${to}`);
    console.log(`  Mesaj: ${message}`);

    return {
      success: true,
      simulated: true,
      simulatedContent: message,
    };
  }

  // GERÇEK GÖNDERIM — Provider'a göre yönlendir
  try {
    switch (settings.provider) {
      case "netgsm":
        return await sendNetgsm(to, message, settings);
      case "iletimerkezi":
        return await sendIletimerkezi(to, message, settings);
      case "twilio":
        return await sendTwilio(to, message, settings);
      case "vonage":
        return await sendVonage(to, message, settings);
      default:
        return { success: false, error: "Bilinmeyen SMS sağlayıcısı." };
    }
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// ¦¦ Netgsm (Türkiye) ¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦
async function sendNetgsm(to: string, message: string, s: SmsSettings): Promise<SmsSendResult> {
  const url = s.apiUrl ?? "https://api.netgsm.com.tr/sms/send/get/";
  const phone = to.replace(/\D/g, "").replace(/^0/, "90");
  const params = new URLSearchParams({
    usercode: s.apiKey,
    password: s.apiSecret ?? "",
    gsmno: phone,
    message,
    msgheader: s.senderId,
    dil: "TR",
  });
  const res = await fetch(`${url}?${params}`);
  const text = await res.text();
  const success = text.startsWith("00");
  return { success, error: success ? undefined : `Netgsm Hatası: ${text}` };
}

// ¦¦ İletimerkezi (Türkiye) ¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦
async function sendIletimerkezi(to: string, message: string, s: SmsSettings): Promise<SmsSendResult> {
  const url = s.apiUrl ?? "https://api.iletimerkezi.com/v1/send-sms";
  const phone = to.replace(/\D/g, "").replace(/^0/, "90");
  const body = JSON.stringify({
    request: {
      authentication: { key: s.apiKey, hash: s.apiSecret },
      order: {
        sender: s.senderId,
        sendDateTime: "",
        message: { text: message, receipents: { number: [phone] } },
      },
    },
  });
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body });
  const data = await res.json();
  const success = data?.response?.status?.code === 200;
  return { success, error: success ? undefined : "İletimerkezi Hatası" };
}

// ¦¦ Twilio ¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦
async function sendTwilio(to: string, message: string, s: SmsSettings): Promise<SmsSendResult> {
  const accountSid = s.accountSid ?? s.apiKey;
  const authToken = s.authToken ?? s.apiSecret ?? "";
  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
  const body = new URLSearchParams({ To: to, From: s.senderId, Body: message });
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${accountSid}:${authToken}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
  const data = await res.json();
  const success = !!data.sid;
  return { success, error: success ? undefined : data.message };
}

// ¦¦ Vonage (Nexmo) ¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦¦
async function sendVonage(to: string, message: string, s: SmsSettings): Promise<SmsSendResult> {
  const url = "https://rest.nexmo.com/sms/json";
  const body = new URLSearchParams({
    api_key: s.apiKey,
    api_secret: s.apiSecret ?? "",
    to,
    from: s.senderId,
    text: message,
  });
  const res = await fetch(url, { method: "POST", body });
  const data = await res.json();
  const success = data.messages?.[0]?.status === "0";
  return { success, error: success ? undefined : data.messages?.[0]?.["error-text"] };
}
