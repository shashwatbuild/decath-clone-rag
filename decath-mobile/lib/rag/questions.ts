/**
 * A request to open the camera fitting room ("try on", "open the camera preview"), matched on the whole message
 * so questions that merely mention trying something on are still answered.
 */
export const isTryOnCommand = (message: string) =>
  /^(?:please\s+)?(?:(?:open|show(?: me)?|start|launch|take me to|go to)\s+(?:the\s+)?|(?:can i|let me|i want to|i'd like to)\s+)?(?:virtual\s+try[- ]?on|try[- ]?on|camera preview|outfit preview)(?:\s+(?:this|it|a|the)(?:\s+(?:top|t-?shirt|shirt))?)?(?:\s+(?:(?:on|with)\s+(?:my\s+|the\s+)?camera|page|room))?(?:\s+please)?[.!?]*$/i.test(message.trim());

/** Bounded decomposition of explicit questions; never invents a question or splits a comparison. */
export function splitQuestions(message: string): string[] {
  const parts = message.trim().split(/\?\s+(?:and\s+|also\s+)?|\s+(?:and|also)\s+(?=(?:how|why|what|when|can|does|do|is|are|should)\b)/i)
    .map(s => s.replace(/^[\s?]+|[\s?]+$/g, "")).filter(Boolean);
  return parts.length > 1 && parts.length <= 3 && parts.every(p => p.length >= 10) ? parts : [message];
}
