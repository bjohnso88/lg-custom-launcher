import { describe, expect, it } from 'vitest';
import { actionCall, inputAppId, pickBrowserAppId } from './actions';

describe('tile actions', () => {
  it('launches an app by id, passing params only when given', () => {
    expect(actionCall({ type: 'launchApp', appId: 'netflix' })).toEqual({
      uri: 'luna://com.webos.applicationManager/launch',
      params: { id: 'netflix' },
    });
    expect(actionCall({ type: 'launchApp', appId: 'youtube.leanback.v4', params: { contentTarget: 'x' } }).params).toEqual({
      id: 'youtube.leanback.v4',
      params: { contentTarget: 'x' },
    });
  });

  it("opens a web page in the TV's browser", () => {
    expect(actionCall({ type: 'openUrl', url: 'https://example.com/dash' })).toEqual({
      uri: 'luna://com.webos.applicationManager/launch',
      params: { id: 'com.webos.app.enactbrowser', params: { target: 'https://example.com/dash' } },
    });
  });

  it('opens a web page in whichever browser the caller resolved', () => {
    const call = actionCall({ type: 'openUrl', url: 'https://example.com' }, 'com.webos.app.browser');
    expect(call.params).toEqual({ id: 'com.webos.app.browser', params: { target: 'https://example.com' } });
  });

  describe('pickBrowserAppId', () => {
    const appMap = (...ids: string[]) => new Map(ids.map((id) => [id, { id }]));

    it('prefers the webOS 5+ browser when the TV has it', () => {
      expect(pickBrowserAppId(appMap('com.webos.app.enactbrowser', 'com.webos.app.browser'))).toBe(
        'com.webos.app.enactbrowser',
      );
    });

    it('uses the older browser on firmware that only ships that one', () => {
      expect(pickBrowserAppId(appMap('netflix', 'com.webos.app.browser'))).toBe('com.webos.app.browser');
    });

    it('falls back to the preferred id when the app list is missing or has neither', () => {
      expect(pickBrowserAppId(undefined)).toBe('com.webos.app.enactbrowser');
      expect(pickBrowserAppId(appMap('netflix'))).toBe('com.webos.app.enactbrowser');
    });
  });

  it('switches HDMI input by opening the built-in input app', () => {
    expect(inputAppId('HDMI_1')).toBe('com.webos.app.hdmi1');
    expect(actionCall({ type: 'switchInput', input: 'HDMI_4' })).toEqual({
      uri: 'luna://com.webos.applicationManager/launch',
      params: { id: 'com.webos.app.hdmi4' },
    });
  });
});
