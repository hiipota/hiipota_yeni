
async function checkApi() {
  const endpoints = [
    "TrafficIndex_Sc1_Cont",
    "Announcement_Sc1_Cont",
    "Announcement_Sc1",
    "Announcement",
    "Announcements"
  ];
  
  for (const ep of endpoints) {
    try {
      const url = `https://tkmservices.ibb.gov.tr/web/api/TrafficData/v1/${ep}`;
      const res = await fetch(url);
      const text = await res.text();
      console.log(`Endpoint: ${ep}`);
      console.log(`Status: ${res.status}`);
      console.log(`Snippet: ${text.substring(0, 100)}`);
    } catch (e) {
      console.error(`Error for ${ep}:`, e.message);
    }
  }
}

checkApi();
