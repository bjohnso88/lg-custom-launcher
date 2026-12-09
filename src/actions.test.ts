import { describe, expect, it } from 'vitest';
import { actionCall, inputAppId } from './actions';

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

  it('switches HDMI input by opening the built-in input app', () => {
    expect(inputAppId('HDMI_1')).toBe('com.webos.app.hdmi1');
    expect(actionCall({ type: 'switchInput', input: 'HDMI_4' })).toEqual({
      uri: 'luna://com.webos.applicationManager/launch',
      params: { id: 'com.webos.app.hdmi4' },
    });
  });
});
