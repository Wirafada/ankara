import messages from "../../../messages/assistant.json";
import { useLocale } from "./locale";

export function useAssistant() {
  return useLocale() === "en" ? messages.en : messages.id;
}
