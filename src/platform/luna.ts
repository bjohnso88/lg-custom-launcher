/**
 * Thin promise wrapper around webOS's PalmServiceBridge (the same bridge
 * webOSTV.js uses). In a desktop browser there is no bridge, so calls go to
 * the mock in luna.mock.ts — that keeps `npm run dev` usable without a TV.
 */
import { mockCall } from './luna.mock';

export type LunaResponse = { returnValue?: boolean; errorText?: string; [k: string]: unknown };

interface PalmBridge {
  onservicecallback: (msg: string) => void;
  call(uri: string, params: string): void;
  cancel(): void;
}
declare global {
  interface Window {
    PalmServiceBridge?: new () => PalmBridge;
  }
}

export const isWebOS = typeof window !== 'undefined' && typeof window.PalmServiceBridge === 'function';

// Keep bridges referenced until they answer, or the engine may GC them mid-call.
const inflight = new Set<PalmBridge>();

export function lunaCall(uri: string, params: Record<string, unknown> = {}, timeoutMs = 10000): Promise<LunaResponse> {
  if (!isWebOS) return mockCall(uri, params);
  return new Promise((resolve, reject) => {
    const bridge = new window.PalmServiceBridge!();
    inflight.add(bridge);
    const done = () => {
      clearTimeout(timer);
      inflight.delete(bridge);
    };
    const timer = setTimeout(() => {
      done();
      bridge.cancel();
      reject(new Error(`luna timeout: ${uri}`));
    }, timeoutMs);
    bridge.onservicecallback = (msg) => {
      done();
      let res: LunaResponse;
      try {
        res = JSON.parse(msg);
      } catch {
        reject(new Error(`bad luna response from ${uri}: ${msg}`));
        return;
      }
      if (res.returnValue === false) reject(new Error(res.errorText || `luna call failed: ${uri}`));
      else resolve(res);
    };
    bridge.call(uri, JSON.stringify(params));
  });
}

/**
 * Runs a shell command as root through Homebrew Channel's service. Only
 * available on rooted TVs with Homebrew Channel installed.
 */
export async function hbExec(command: string): Promise<string> {
  const res = await lunaCall('luna://org.webosbrew.hbchannel.service/exec', { command });
  return String(res.stdoutString ?? '');
}

export interface DeviceInfo {
  modelName?: string;
  firmwareVersion?: string;
  sdkVersion?: string;
}

export async function getDeviceInfo(): Promise<DeviceInfo> {
  const res = await lunaCall('luna://com.webos.service.tv.systemproperty/getSystemInfo', {
    keys: ['modelName', 'firmwareVersion', 'sdkVersion'],
  });
  return res as DeviceInfo;
}
