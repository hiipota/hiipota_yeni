
async function checkApi() {
  try {
    const res = await fetch("https://tkmservices.ibb.gov.tr/web/api/TrafficData/v1/Announcement_Sc1_Cont");
    const json = await res.json();
    console.log("JSON Response:", JSON.stringify(json, null, 2));
    console.log("Is Array:", Array.isArray(json));
  } catch (e) {
    console.error("Fetch Error:", e);
  }
}

checkApi();
