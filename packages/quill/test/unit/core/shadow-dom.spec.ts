import '../../../src/quill.js';
import { describe, expect, test } from 'vitest';
import Quill from '../../../src/core.js';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Shadow DOM 内のエディタを作る
const createShadowQuill = () => {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const shadowRoot = host.attachShadow({ mode: 'open' });
  const container = document.createElement('div');
  shadowRoot.appendChild(container);
  const quill = new Quill(container);
  quill.setText('0123\n4567\n');
  return { host, quill };
};

describe('Shadow DOM', () => {
  test('選択を変えると、ツールバーの色の選択状態も選択範囲に合わせて更新される', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const shadowRoot = host.attachShadow({ mode: 'open' });
    const container = document.createElement('div');
    shadowRoot.appendChild(container);
    const quill = new Quill(container, {
      theme: 'snow',
      modules: { toolbar: [[{ background: [] }]] },
    });
    quill.setText('0123\n4567\n');
    quill.formatText(0, 4, 'background', '#ffff00');
    quill.focus();
    const selectedValue = () =>
      shadowRoot
        .querySelector('.ql-background .ql-picker-item.ql-selected')
        ?.getAttribute('data-value') ?? null;
    const select = async (line: number) => {
      const p = quill.root.querySelectorAll('p')[line];
      const text = (p.querySelector('span')?.firstChild ??
        p.firstChild) as Text;
      document.getSelection()?.setBaseAndExtent(text, 0, text, 4);
      await wait(50);
    };

    await select(0);
    expect(selectedValue()).toEqual('#ffff00');

    // 色の無い行を選んだら選択状態が外れる（外れないと同じ色を押しても無視される）
    await select(1);
    expect(selectedValue()).toEqual(null);
  });

  test('DOM から外れたエディタには document のイベントを配らない', () => {
    const { host, quill } = createShadowQuill();
    let calls = 0;
    quill.emitter.listenDOM('click', document.body, () => {
      calls += 1;
    });

    document.body.click();
    expect(calls).toEqual(1);

    host.remove();
    document.body.click();
    expect(calls).toEqual(1);
  });

  test('disconnect() を2回呼んでも他のエディタの登録は外れない', () => {
    const { quill } = createShadowQuill();
    const other = createShadowQuill().quill;
    let calls = 0;
    other.emitter.listenDOM('click', document.body, () => {
      calls += 1;
    });

    quill.emitter.disconnect();
    quill.emitter.disconnect();
    document.body.click();
    expect(calls).toEqual(1);
  });
});
