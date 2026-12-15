// A random edit secret protects updates; a name and a phone number are not credentials.
let memory;
export function submissionIdentity() {
  if (memory) return memory;
  try {
    const saved = JSON.parse(sessionStorage.getItem("wedding-rsvp") || "null");
    if (saved?.id && saved?.edit_token) return (memory = saved);
  } catch {
    /* private browsing */
  }
  memory = {
    id: crypto.randomUUID(),
    edit_token: Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join(""),
  };
  try {
    sessionStorage.setItem("wedding-rsvp", JSON.stringify(memory));
  } catch {
    /* usable in memory */
  }
  return memory;
}
export function submissionRequest(answer) {
  const identity = submissionIdentity(),
    signature = JSON.stringify(answer);
  if (identity.signature !== signature) {
    identity.signature = signature;
    identity.request_id = crypto.randomUUID();
  }
  try {
    sessionStorage.setItem("wedding-rsvp", JSON.stringify(identity));
  } catch {
    /* usable in memory */
  }
  return {
    id: identity.id,
    edit_token: identity.edit_token,
    request_id: identity.request_id,
    answer,
  };
}
