const note = document.getElementById("bridge-note");
const link = document.getElementById("bridge-home");
if (window.self === window.top && note) {
  const onOrigin2 = location.hostname.includes("ethio-rhd-reference");
  if (link) {
    link.href = onOrigin2 ? "https://ethio-rhd-reference.vercel.app/" : "https://cardiac-agentic-origin1.vercel.app/";
    link.textContent = onOrigin2 ? "Back to Ethio RHD Reference" : "Back to Cardiac Companion";
  }
  note.hidden = false;
}
