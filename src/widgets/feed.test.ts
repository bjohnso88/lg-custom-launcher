import { describe, expect, it } from 'vitest';
import { feedLines, getPath, renderTemplate } from './feed';

describe('feed widget helpers', () => {
  const data = { data: { items: [{ title: 'One', score: 3, by: { name: 'a' } }, { title: 'Two', score: 9 }, { title: 'Three' }] } };

  it('reads dot paths', () => {
    expect(getPath(data, 'data.items.1.title')).toBe('Two');
    expect(getPath(data, '')).toBe(data);
    expect(getPath(data, 'data.nope.x')).toBeUndefined();
  });

  it('fills templates, including nested fields, and blanks missing ones', () => {
    expect(renderTemplate('{title} ({score})', { title: 'A', score: 1 })).toBe('A (1)');
    expect(renderTemplate('{title} by {by.name}', data.data.items[0])).toBe('One by a');
    expect(renderTemplate('{title} {missing}', { title: 'A' })).toBe('A');
  });

  it('builds lines with itemsPath, template and maxItems', () => {
    expect(feedLines(data, { itemsPath: 'data.items', template: '{title}', maxItems: 2 })).toEqual({ lines: ['One', 'Two'] });
    expect(feedLines(['x', 'y'], {})).toEqual({ lines: ['x', 'y'] });
  });

  it('explains a wrong itemsPath instead of showing nothing', () => {
    expect(feedLines(data, { itemsPath: 'items' })).toEqual({ error: '"items" is not a list in the response' });
    expect(feedLines({ a: 1 }, {})).toEqual({ error: 'response is not a list; set itemsPath' });
  });
});
