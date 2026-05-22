
async function checkApi() {
  try {
    const res = await fetch("https://api.ibb.gov.tr/tkm/Announcement", {
      headers: { "Accept": "application/json" }
    });
    const text = await res.text();
    console.log("Status:", res.status);
    console.log("Snippet:", text.substring(0, 200));
  } catch (e) {
    console.error("Error:", e.message);
  }
}

checkApi();
