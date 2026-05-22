
async function checkApi() {
  const domains = [
    "tkmservices.ibb.gov.tr",
    "tkm.ibb.gov.tr"
  ];
  const endpoints = [
    "Announcement_Sc1_Cont",
    "Announcement_Sc1_Cons",
    "Announcement_Sc1_Cons_v1",
    "Announcements"
  ];
  
  for (const domain of domains) {
    for (const ep of endpoints) {
      try {
        const url = `https://${domain}/web/api/TrafficData/v1/${ep}`;
        const res = await fetch(url);
        if (res.status === 200) {
          const text = await res.text();
          console.log(`FOUND: ${url}`);
          console.log(`Snippet: ${text.substring(0, 100)}`);
        }
      } catch (e) {}
    }
  }
}

checkApi();
