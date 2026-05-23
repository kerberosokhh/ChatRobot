const base = process.env.VITE_API_BASE_URL || process.env.API_BASE_URL || "http://localhost:8000/api";
const url = `${base.replace(/\/$/, "")}/health`;

const res = await fetch(url);
if (!res.ok) {
  console.error(`FAIL: ${res.status} ${res.statusText}`);
  process.exit(1);
}
const data = await res.json();
if (data.status !== "ok") {
  console.error("FAIL: status not ok", data);
  process.exit(1);
}
console.log("OK:", url, data);
