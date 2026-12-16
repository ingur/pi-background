import { setTimeout as delay } from "node:timers/promises";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

// Takes a while when the agent has settled, as extensions do that write files.
export default (pi: ExtensionAPI) => pi.on("agent_settled", async () => { await delay(600); });
