async function req(path, opts = {}) {
  let res;
  try {
    res = await fetch("/api" + path, { headers: { "Content-Type": "application/json" }, ...opts });
  } catch {
    throw new Error("Cannot reach the server. Start the Flask backend on port 5000.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}
const body = (b) => JSON.stringify(b);
export const api = {
  students: () => req("/students"),
  add: (b) => req("/students", { method: "POST", body: body(b) }),
  update: (id, b) => req(`/students/${id}`, { method: "PUT", body: body(b) }),
  remove: (id) => req(`/students/${id}`, { method: "DELETE" }),
  predict: (b) => req("/predict", { method: "POST", body: body(b) }),
  stats: () => req("/stats"),
  model: () => req("/model-info"),
  seed: () => req("/seed", { method: "POST" }),
};
