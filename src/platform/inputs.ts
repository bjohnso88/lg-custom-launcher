/**
 * Which HDMI inputs have something plugged in, as the TV's external input
 * manager (EIM) reports it. HDMI tiles use this to gray out when nothing is
 * connected. Anything the TV doesn't report stays "unknown" and looks normal.
 */
import { hbExec, lunaCall, type LunaResponse } from './luna';

const INPUT_STATUS = 'luna://com.webos.service.eim/getAllInputStatus';

/** "HDMI_1", "HDMI1", "hdmi_1" … -> "HDMI_1"; anything else -> null. */
export function normalizeInputId(id: unknown): string | null {
  const m = /^hdmi_?(\d)$/i.exec(String(id ?? '').trim());
  return m ? `HDMI_${m[1]}` : null;
}

/** Input id -> connected, for every HDMI input the reply describes clearly. */
export function parseInputStatus(res: LunaResponse): Map<string, boolean> {
  const out = new Map<string, boolean>();
  const devices = Array.isArray(res.devices) ? (res.devices as Record<string, unknown>[]) : [];
  for (const d of devices) {
    const id = normalizeInputId(d?.id);
    if (id && typeof d.connected === 'boolean') out.set(id, d.connected);
  }
  return out;
}

/** Asks the TV directly; if this app isn't allowed to, asks again as root through Homebrew Channel. */
export async function getInputStatus(): Promise<Map<string, boolean>> {
  try {
    return parseInputStatus(await lunaCall(INPUT_STATUS, {}));
  } catch {
    const out = await hbExec(`luna-send -n 1 -w 5000 ${INPUT_STATUS} '{}'`);
    return parseInputStatus(JSON.parse(out) as LunaResponse);
  }
}
