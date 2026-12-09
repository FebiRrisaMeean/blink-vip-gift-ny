import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from 'playwright';

const port = process.env.BLINK_ANNOTATION_PORT || '4192';
const baseUrl = process.env.BLINK_TEST_URL ?? `http://127.0.0.1:${port}/blink-vip-gift-ny/`;
const screenDir = process.env.BLINK_SCREEN_DIR;
if (screenDir) await mkdir(screenDir, {recursive: true});
const server = process.env.BLINK_TEST_URL ? null : spawn(process.execPath, ['preview.mjs'], {
  env: {...process.env, BLINK_PREVIEW_PORT: port}, stdio: ['ignore', 'pipe', 'inherit'],
});
let browser;
try {
  if (server) await new Promise((ok, fail) => {
    server.once('error', fail);
    server.once('exit', code => fail(new Error('Preview exited with ' + code)));
    server.stdout.once('data', ok);
  });
  browser = await chromium.launch();
  for (const viewport of [{width: 390, height: 844}, {width: 360, height: 780}]) {
    for (const platform of ['ios', 'android']) {
      const context = await browser.newContext({
        viewport, hasTouch: true,
        userAgent: platform === 'android' ? 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36' : undefined,
      });
      const page = await context.newPage();
      page.setDefaultTimeout(5000);
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      page.on('response', response => {if (response.status() >= 400) pageErrors.push(response.status() + ' ' + response.url());});
      const button = name => page.getByRole('button', {name, exact: true});
      const heading = name => page.getByRole('heading', {name, exact: true});
      const toggle = button('Аннотации');
      const list = page.getByRole('button', {name: /^Замечания \d+$/});
      const entry = button('Подарить Blink VIP');
      const modal = page.getByRole('dialog');
      const textarea = page.getByLabel('Текст замечания');
      const submit = page.locator('button[data-blink-vip-annotation-submit]');
      const closeList = button('Закрыть список');
      const feedback = message => modal.getByRole('status').getByText(message).waitFor();
      const payload = async () => JSON.parse(await submit.getAttribute('data-blink-vip-annotation-payload'));
      const hash = () => new URL(page.url()).hash;

      async function screenshot(name) {
        await page.evaluate(() => document.fonts.ready);
        const overflow = await page.evaluate(() => [...document.querySelectorAll('.phone, .review-dialog[open]')]
          .filter(element => element.scrollWidth > element.clientWidth + 1)
          .map(element => element.className));
        assert.deepEqual(overflow, []);
        if (screenDir) await page.screenshot({path: resolve(screenDir, `${viewport.width}-${viewport.height}-${platform}-${name}.png`), animations: 'disabled'});
      }

      async function save(text, viaKeyboard = false) {
        await textarea.fill(text);
        if (viaKeyboard) {
          await page.keyboard.press('Tab');
          assert(await button('Сохранить').evaluate(node => node === document.activeElement));
          await page.keyboard.press('Enter');
        } else await button('Сохранить').click();
      }

      async function receipt(detail) {
        await page.evaluate(data => document.dispatchEvent(new CustomEvent('blink-vip-annotations-delivery', {
          detail: JSON.stringify(data),
        })), detail);
      }

      await page.goto(baseUrl + '#/map');
      await toggle.waitFor();
      await page.keyboard.press('Control');
      assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
      await page.goto(baseUrl + '?view=product#/map');
      const response = await page.request.get(baseUrl + 'version.json');
      assert(response.ok());
      const {commit} = await response.json();
      await entry.waitFor();
      await page.evaluate(() => localStorage.setItem('unrelated-storage-qa', 'PRIVATE-STOP-MARKER'));
      await page.keyboard.press('Control+c');
      assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
      await page.keyboard.press('Control');
      assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
      await entry.hover();
      assert.equal(await entry.getAttribute('data-review-target'), '');
      const mapName = await page.getByText('москва', {exact: true}).boundingBox();
      const listBox = await list.boundingBox();
      assert(listBox.y + listBox.height <= mapName.y, JSON.stringify({listBox, mapName}));
      await screenshot('01-map-highlight');
      await page.locator('.map-entry img').click();
      await heading('Новое замечание').waitFor();
      await modal.getByText('Карта / Подарить Blink VIP').waitFor();
      assert.equal(hash(), '#/map');
      assert(await textarea.evaluate(node => node === document.activeElement));
      await button('Сохранить').click();
      await modal.getByRole('alert').getByText('Введите замечание').waitFor();
      await save('Сместить подпись у коробки', true);

      await page.keyboard.press('Escape');
      assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
      await entry.tap();
      const closeWebView = button('Закрыть WebView');
      await closeWebView.waitFor();
      const closeBox = await closeWebView.boundingBox();
      const toggleBox = await toggle.boundingBox();
      assert(closeBox.y + closeBox.height < toggleBox.y);
      await toggle.tap();
      await closeWebView.hover();
      assert.equal(await closeWebView.getAttribute('data-review-target'), '');
      await screenshot('02-webview-highlight');
      await closeWebView.tap();
      await modal.getByText('WebView · Дарение VIP / Закрыть WebView').waitFor();
      assert.equal(hash(), '#/landing');
      await save('Проверить контраст крестика');
      await toggle.tap();
      await closeWebView.tap();
      await entry.waitFor();

      await button('чаты').tap();
      const systemChat = page.getByRole('button', {name: /твой blink/});
      await systemChat.tap();
      const backToChats = button('Назад к чатам');
      await backToChats.waitFor();
      await toggle.focus();
      await page.keyboard.press('Enter');
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      assert(await backToChats.evaluate(node => node === document.activeElement));
      assert.equal(await backToChats.getAttribute('data-review-target'), '');
      await screenshot('03-chat-highlight');
      await page.keyboard.press('Enter');
      await modal.getByText('Чат «твой blink» / Назад к чатам').waitFor();
      assert.equal(hash(), '#/chat');
      await save('Уточнить подпись при возврате');
      await page.keyboard.press('Escape');
      await backToChats.click();
      await heading('чаты').waitFor();
      await list.click();
      const first = await payload();
      assert.equal(first.revision, commit);
      assert.equal(first.annotations.length, 3);
      assert(first.annotations.every(note => note.revision === commit && note.state.startsWith(platform === 'ios' ? 'iOS' : 'Android')));
      assert.deepEqual(first.annotations.map(note => note.element), ['Подарить Blink VIP', 'Закрыть WebView', 'Назад к чатам']);
      assert.equal(JSON.stringify(first).includes('PRIVATE-STOP-MARKER'), false);

      await submit.evaluate(node => node.click());
      assert.equal(await modal.getByText('Ждём ответа от отправителя…').count(), 0);
      await submit.click();
      await feedback('Ответ от отправителя не получен. Замечания сохранены. Можно повторить');
      assert.deepEqual(await payload(), first);
      await page.reload();
      await list.click();
      await feedback('Подтверждение не получено. Замечания сохранены. Можно повторить');
      assert.deepEqual(await payload(), first);
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await button('Скопировать замечания').click();
      await feedback('Замечания скопированы');
      assert.deepEqual(JSON.parse(await page.evaluate(() => navigator.clipboard.readText())), first);
      assert.deepEqual(await payload(), first);
      await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
        configurable: true, value: {writeText: () => Promise.reject(new Error('Permission denied in test'))},
      }));
      await button('Скопировать замечания').click();
      const fallback = page.getByLabel('Текст для копирования');
      assert.deepEqual(JSON.parse(await fallback.inputValue()), first);
      assert(await fallback.evaluate(node => node.selectionEnd === node.value.length));

      // A mock sender listens at capture time, before the application's click handler.
      await page.evaluate(() => document.addEventListener('click', event => {
        const button = event.target.closest('button[data-blink-vip-annotation-submit]');
        if (!button || !event.isTrusted) return;
        const packet = JSON.parse(button.dataset.blinkVipAnnotationPayload);
        window.annotationTestPacket = packet;
        document.dispatchEvent(new CustomEvent('blink-vip-annotations-delivery', {
          detail: JSON.stringify({id: packet.id, status: 'queued'}),
        }));
      }, {capture: true}));
      await submit.click();
      await feedback('Пакет в очереди. Замечания сохранены. Можно повторить');
      assert.deepEqual(await page.evaluate(() => window.annotationTestPacket), first);
      await receipt({id: first.id, status: 'sending'});
      await feedback('Отправляем замечания…');
      await receipt({id: first.id, status: 'error', code: 'unknown_outcome'});
      await feedback('Исход отправки неизвестен. Замечания сохранены. Можно повторить');
      await receipt({id: first.id, status: 'error', code: 'packet_too_large'});
      await feedback('Пакет больше 32 768 байт. Все замечания сохранены. Их можно скопировать');
      assert(await button('Скопировать замечания').isVisible());
      await receipt({id: 'wrong-package-id', status: 'delivered', messageId: 'test-wrong-id'});
      await receipt({id: first.id, status: 'delivered', messageId: '  '});
      assert.deepEqual(await payload(), first);

      const firstRow = modal.getByRole('listitem').first();
      await firstRow.getByRole('button', {name: 'Изменить'}).click();
      const edgeText = 'Правка после отправки\n' + 'длинноеслово'.repeat(20);
      await save(edgeText);
      assert(await firstRow.getByRole('button', {name: 'Изменить'}).evaluate(node => node === document.activeElement));
      await modal.getByRole('listitem').last().getByRole('button', {name: 'Удалить'}).click();
      let renewed = await payload();
      assert.notEqual(renewed.id, first.id);
      assert.equal(renewed.annotations.length, 2);
      assert.equal(renewed.annotations[0].text, edgeText);
      assert.equal(renewed.annotations[0].id, first.annotations[0].id);
      await closeList.click();
      await toggle.tap();
      await systemChat.tap();
      await modal.getByText('Список чатов', {exact: false}).first().waitFor();
      await save('Новая запись во время отправки');
      await list.click();
      renewed = await payload();
      assert.equal(renewed.annotations.length, 3);
      await screenshot('04-review-list');

      await page.reload();
      await list.click();
      assert.deepEqual(await payload(), renewed);
      await receipt({id: first.id, status: 'delivered', messageId: 'test-mock-receipt-1'});
      await feedback('Пакет доставлен. В списке остались замечания');
      const remaining = await payload();
      assert.deepEqual(remaining.annotations.map(note => note.text), [edgeText, 'Новая запись во время отправки']);
      await receipt({id: remaining.id, status: 'delivered', messageId: 'test-unsubmitted'});
      assert.deepEqual(await payload(), remaining);
      await submit.click();
      await receipt({id: remaining.id, status: 'delivered', messageId: 'test-mock-receipt-2'});
      await feedback('Замечания доставлены');
      await modal.getByText('Пока нет замечаний').waitFor();
      assert.equal(await submit.count(), 0);
      await page.reload();
      await toggle.tap();
      await list.click();
      await modal.getByText('Пока нет замечаний').waitFor();

      assert.deepEqual(pageErrors, []);
      console.log(`${viewport.width}×${viewport.height} ${platform} · map, chat, WebView, mouse, touch, keyboard, persistence, copy/fallback, retry, edit/delete, simulated receipts and concurrent changes`);
      await context.close();
    }
  }
} finally {
  await browser?.close();
  server?.kill();
}
