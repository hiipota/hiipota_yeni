
async function checkApi() {
  const versions = ["v1", "v2", "v3"];
  const endpoints = ["Announcement_Sc1_Cont", "Announcement_Sc1_Cons", "Announcement_Sc1", "Announcements"];
  
  for (const v of versions) {
    for (const ep of endpoints) {
      const url = `https://tkmservices.ibb.gov.tr/web/api/TrafficData/${v}/${ep}`;
      try {
        const res = await fetch(url);
        if (res.status === 200) {
          console.log(`FOUND: ${url}`);
        }
      } catch (e) {}
    }
  }
}

checkApi();
