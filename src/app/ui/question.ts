// Ephemeral handoff between the floating widget and /chat, never in a URL.
let question = "";
export function passQuestion(value:string) { question = value.trim().slice(0,300); }
export function takeQuestion() {
  const value = question;
  question = "";
  return value;
}
