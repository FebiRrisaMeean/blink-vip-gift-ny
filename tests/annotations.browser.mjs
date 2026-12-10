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
  for (const viewport of [{width: 390, height: 844}, {width: 360, height: 780}, {width: 1440, height: 900}]) {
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
      const list = page.getByRole('button', {name: /^Замечания \d+$/});
      const selectionMode = page.getByRole('status').getByText('Выберите элемент для замечания. Escape выключит режим', {exact: true});
      const entry = button('Подарить Blink VIP');
      const closeWebView = button('Закрыть WebView');
      const backToChats = button('Назад к чатам');
      const systemChat = page.getByRole('button', {name: /^блинк/});
      const scenarios = page.getByRole('complementary', {name: 'Сценарии демо'});
      const scenarioToggle = button('Сценарии демо');
      const narrow = viewport.width < 736;
      const modal = page.getByRole('dialog');
      const textarea = page.getByLabel('Текст замечания');
      const submit = page.locator('button[data-blink-vip-annotation-submit]');
      const closeList = button('Закрыть список');
      const feedback = message => modal.getByRole('status').getByText(message).waitFor();
      const payload = async () => JSON.parse(await submit.getAttribute('data-blink-vip-annotation-payload'));
      const hash = () => new URL(page.url()).hash;

      async function screenshot(name) {
        await page.evaluate(() => document.fonts.ready);
        const overflow = await page.evaluate(() => [...document.querySelectorAll('html, .phone, .demo-toolbar, .review-dialog[open]')]
          .filter(element => element.scrollWidth > element.clientWidth + 1)
          .map(element => element.className));
        assert.deepEqual(overflow, []);
        if (screenDir) await page.screenshot({path: resolve(screenDir, `${viewport.width}-${viewport.height}-${platform}-${name}.png`), animations: 'disabled'});
      }

      async function checkControls(product) {
        const phone = await page.locator('.phone').boundingBox();
        const toolbar = page.locator('.demo-area > .demo-toolbar');
        const controls = [list];
        if (!product && narrow) controls.push(scenarioToggle);
        for (const control of controls) {
          assert(await control.evaluate(element => element.closest('.demo-toolbar')?.parentElement.matches('.demo-area')));
          const box = await control.boundingBox();
          assert(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= viewport.width && box.y + box.height <= viewport.height);
          assert(narrow ? box.y >= phone.y + phone.height : box.x >= phone.x + phone.width,
            JSON.stringify({product, screen: hash(), phone, control: box}));
          assert(await control.evaluate(element => {
            const bounds = element.getBoundingClientRect();
            return element.contains(document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2));
          }));
        }
        assert.equal(await button('Аннотации').count(), 0);
        assert.equal(await toolbar.getByRole('button').count(), controls.length);
        assert.equal(await scenarioToggle.isVisible(), !product && narrow);
        assert.equal(await scenarios.isVisible(), !product && (!narrow || await scenarioToggle.getAttribute('aria-expanded') === 'true'));
        if (!product && !narrow) assert(await scenarios.evaluate(element => element.parentElement.matches('.demo-area')));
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

      await page.goto(baseUrl + '?platform=' + platform + '#/map');
      await entry.waitFor();
      assert.equal(await list.count(), 0);
      await page.keyboard.press('Control');
      await selectionMode.waitFor();
      await checkControls(false);
      await screenshot('demo-map');
      await entry.click();
      await modal.getByText('Карта / Подарить Blink VIP').waitFor();
      await save('Проверка замечания со сценариями');
      await list.click();
      await modal.getByText('Проверка замечания со сценариями').waitFor();
      await button('Удалить').click();
      await closeList.click();
      await page.keyboard.press('Escape');
      await entry.click();
      await closeWebView.waitFor();
      await page.keyboard.press('Control');
      await checkControls(false);
      await screenshot('demo-webview');
      if (narrow) {
        await scenarioToggle.click();
        await checkControls(false);
      }
      const conditions = scenarios.getByLabel('Условия заказа');
      await conditions.selectOption('failure');
      await entry.waitFor();
      if (narrow) await scenarioToggle.click();
      assert.equal(await conditions.inputValue(), 'failure');
      await conditions.selectOption('rub');
      await page.keyboard.press('Escape');
      await button('чаты').click();
      await systemChat.click();
      await backToChats.waitFor();
      await page.keyboard.press('Control');
      await checkControls(false);
      await screenshot('demo-chat');

      await page.goto(baseUrl + '?view=product&platform=' + platform + '#/map');
      const response = await page.request.get(baseUrl + 'version.json');
      assert(response.ok());
      const {commit} = await response.json();
      await entry.waitFor();
      await page.evaluate(() => localStorage.setItem('unrelated-storage-qa', 'PRIVATE-STOP-MARKER'));
      await page.keyboard.press('Control+c');
      assert.equal(await list.count(), 0);
      await page.keyboard.press('Control');
      await selectionMode.waitFor();
      await checkControls(true);
      await entry.hover();
      assert.equal(await entry.getAttribute('data-review-target'), '');
      await screenshot('01-map-highlight');
      await page.locator('.map-entry .gift-box-image').click();
      await heading('Новое замечание').waitFor();
      await modal.getByText('Карта / Подарить Blink VIP').waitFor();
      assert.equal(hash(), '#/map');
      assert(await textarea.evaluate(node => node === document.activeElement));
      await button('Сохранить').click();
      await modal.getByRole('alert').getByText('Введите замечание').waitFor();
      await save('Сместить подпись у коробки', true);

      await page.keyboard.press('Escape');
      assert.equal(await list.textContent(), 'Замечания 1');
      await entry.tap();
      await closeWebView.waitFor();
      await page.keyboard.press('Control');
      await checkControls(true);
      await closeWebView.hover();
      assert.equal(await closeWebView.getAttribute('data-review-target'), '');
      await screenshot('02-webview-highlight');
      await closeWebView.tap();
      await modal.getByText('WebView · Дарение VIP / Закрыть WebView').waitFor();
      assert.equal(hash(), '#/landing');
      await save('Проверить контраст крестика');
      await page.keyboard.press('Control');
      await closeWebView.tap();
      await entry.waitFor();

      await button('чаты').tap();
      await systemChat.tap();
      await backToChats.waitFor();
      await backToChats.focus();
      await page.keyboard.press('Control');
      await checkControls(true);
      assert(await backToChats.evaluate(node => node === document.activeElement));
      await page.keyboard.press('Tab');
      await page.keyboard.press('Shift+Tab');
      assert.equal(await backToChats.getAttribute('data-review-target'), '');
      await screenshot('03-chat-highlight');
      await page.keyboard.press('Enter');
      await modal.getByText('Чат «блинк» / Назад к чатам').waitFor();
      assert.equal(hash(), '#/chat');
      assert(await textarea.evaluate(node => node === document.activeElement));
      await page.keyboard.press('Escape');
      assert(await backToChats.evaluate(node => node === document.activeElement));
      await page.keyboard.press('Control');
      await page.keyboard.press('Enter');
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
      assert(await list.evaluate(node => node === document.activeElement));
      await page.keyboard.press('Control');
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
      await heading('чаты').waitFor();
      assert.equal(await list.count(), 0);
      await page.keyboard.press('Control');
      await list.click();
      await modal.getByText('Пока нет замечаний').waitFor();

      assert.deepEqual(pageErrors, []);
      console.log(`${viewport.width}×${viewport.height} ${platform} · Ctrl-only annotation mode, external list in both modes, scenario switching, map, chat, WebView, mouse, touch, keyboard, persistence, copy/fallback, retry, edit/delete, simulated receipts and concurrent changes`);
      await context.close();
    }
  }
} finally {
  await browser?.close();
  server?.kill();
}
