import "server-only";
import Anthropic from "@anthropic-ai/sdk";

let klient: Anthropic | null = null;
/** null när nyckeln saknas. Då säger verktygen att de inte är öppna än. */
export const claude = (): Anthropic | null => (process.env.ANTHROPIC_API_KEY ? (klient ??= new Anthropic({ timeout: 30_000, maxRetries: 1 })) : null);

export const HAIKU = "claude-haiku-5-5";
export const SONNET = "claude-sonnet-5-6";
