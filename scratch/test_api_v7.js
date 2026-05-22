
async function checkApi() {
  const urls = [
    "https://api.ibb.gov.tr/tkm/Announcement/GetAnnouncements",
    "https://api.ibb.gov.tr/tkm/Announcement/GetAnnouncementsJson",
    "https://tkm.ibb.gov.tr/web/api/TrafficData/v1/Announcement_Sc1_Cont"
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url);
      console.log(`URL: ${url} | Status: ${res.status}`);
      if (res.status === 200) {
        const text = await res.text();
        console.log(`Snippet: ${text.substring(0, 100)}`);
      }
    } catch (e) {}
  }
}

checkApi();
