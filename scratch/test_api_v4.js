
async function checkApi() {
  try {
    const res = await fetch("https://api.ibb.gov.tr/tkm/Announcement");
    const json = await res.json();
    console.log("JSON Response:", JSON.stringify(json, null, 2));
  } catch (e) {
    console.error("Fetch Error:", e.message);
  }
}

checkApi();
