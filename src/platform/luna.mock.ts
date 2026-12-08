import type { LunaResponse } from './luna';

/** Fake luna responses for desktop development. Logs every call to the console. */
export async function mockCall(uri: string, params: Record<string, unknown>): Promise<LunaResponse> {
  console.info('[luna mock]', uri, params);
  await new Promise((r) => setTimeout(r, 50));
  if (uri.endsWith('/getSystemInfo')) {
    return { returnValue: true, modelName: 'DESKTOP-MOCK', firmwareVersion: '0.0.0', sdkVersion: 'mock' };
  }
  if (uri.endsWith('/listApps')) {
    // Desktop previews can set window.__mockApps to show app logos.
    return { returnValue: true, apps: (window as { __mockApps?: unknown[] }).__mockApps ?? [] };
  }
  if (uri.endsWith('/getAllInputStatus')) {
    // Desktop previews can set window.__mockInputs, e.g. [{ id: 'HDMI_1', connected: false }].
    return { returnValue: true, devices: (window as { __mockInputs?: unknown[] }).__mockInputs ?? [] };
  }
  if (uri.endsWith('hbchannel.service/exec')) {
    // No user config on desktop: behave like the file is missing.
    return { returnValue: false, errorText: 'mock: no Homebrew Channel on desktop' };
  }
  return { returnValue: true };
}
