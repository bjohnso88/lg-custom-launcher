import { describe, expect, it } from 'vitest';
import { iconPath, parseApps } from './apps';

describe('installed apps', () => {
  it('resolves icons relative to the app folder and prefers the large one', () => {
    const apps = parseApps({
      returnValue: true,
      apps: [
        {
          id: 'netflix',
          icon: 'icon.png',
          largeIcon: 'largeIcon.png',
          folderPath: '/usr/palm/applications/netflix/',
          bgColor: '#E50914',
        },
        { id: 'abs', icon: '/opt/apps/abs/icon.png', iconColor: '#123456' },
        { id: 'nofolder', icon: 'icon.png' },
        { id: 'badcolor', icon: 'http://x/i.png', bgColor: 'red; background:url(x)' },
        { title: 'no id' },
      ],
    });
    expect(apps.get('netflix')).toEqual({
      id: 'netflix',
      title: undefined,
      icon: 'file:///usr/palm/applications/netflix/largeIcon.png',
      bgColor: '#E50914',
    });
    expect(apps.get('abs')).toMatchObject({ icon: 'file:///opt/apps/abs/icon.png', bgColor: '#123456' });
    expect(apps.get('nofolder')?.icon).toBeUndefined();
    expect(apps.get('badcolor')).toMatchObject({ icon: 'http://x/i.png', bgColor: undefined });
    expect(apps.size).toBe(4);
  });

  it('copes with a reply that has no app list', () => {
    expect(parseApps({ returnValue: true }).size).toBe(0);
  });

  it('leaves URLs alone', () => {
    expect(iconPath('data:image/png;base64,AA', '/x')).toBe('data:image/png;base64,AA');
    expect(iconPath(undefined, '/x')).toBeUndefined();
  });
});
