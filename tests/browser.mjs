import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from 'playwright';

const baseUrl = process.env.BLINK_TEST_URL ?? 'http://127.0.0.1:4187/blink-vip-gift-ny/';
const screenDir = process.env.BLINK_SCREEN_DIR;
if (screenDir) await mkdir(screenDir, {recursive: true});
const server = process.env.BLINK_TEST_URL ? null : spawn(process.execPath, ['preview.mjs'], {stdio: ['ignore', 'pipe', 'inherit']});
let browser;
try {
  if (server) {
    await new Promise((ok, fail) => {
      server.once('error', fail);
      server.once('exit', code => fail(new Error('Preview exited with ' + code)));
      server.stdout.once('data', ok);
    });
  }
  browser = await chromium.launch();
  for (const viewport of [{width: 390, height: 844}, {width: 360, height: 780}]) {
    const context = await browser.newContext({viewport});
    const page = await context.newPage();
    page.setDefaultTimeout(5500);
    const errors = [];
    context.on('page', tab => {
      tab.on('pageerror', error => errors.push(error.message));
      tab.on('response', response => {if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());});
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());});
    const exactBtn = name => page.getByRole('button', {name, exact: true});
    const heading = (name, scope = page) => scope.getByRole('heading', {name, exact: true}).waitFor();
    const demo = page.getByRole('complementary', {name: 'Сценарии демо'});
    const giftMessage = page.locator('.chat-gift[data-selected="true"]');
    const openGift = () => giftMessage.getByRole('link', {name:'открыть подарок'});
    const toggle = () => page.getByRole('button', {name: /^Сценарии демо/}).click();

    async function chooseScenario(scenario) {
      await toggle();
      await demo.getByLabel('Условия заказа').selectOption(scenario);
      await exactBtn('Подарить Blink VIP').waitFor();
    }

    async function screenshot(name) {
      const overflow = await page.evaluate(() => [...document.querySelectorAll('.phone, .screen-main, .phone h1:not(.sr-only)')]
        .filter(element => element.scrollWidth > element.clientWidth + 1)
        .map(element => [element.className || element.tagName, element.clientWidth, element.scrollWidth]));
      assert.deepEqual(overflow, [], 'Unexpected horizontal overflow on ' + name);
      await page.locator('.phone').evaluate(async phone => {
        await document.fonts.ready;
        await Promise.all([...phone.querySelectorAll('img')]
          .filter(image => image.getClientRects().length)
          .map(image => image.decode()));
      });
      if (screenDir) await page.screenshot({path: resolve(screenDir, `${viewport.width}-${name}.png`), animations: 'disabled'});
    }

    async function checkBlinkAvatar(scope) {
      await scope.getByRole('img', {name: 'Проверенный чат'}).waitFor();
      const avatar = await scope.locator('img.blink-avatar').evaluate(async image => {
        await image.decode();
        const {width, height} = image.getBoundingClientRect();
        return {
          path: new URL(image.currentSrc).pathname,
          dimensions: [width, height, image.naturalWidth, image.naturalHeight],
          blend: getComputedStyle(image).mixBlendMode,
        };
      });
      assert.equal(avatar.path, new URL('assets/blink-app-icon.jpg', baseUrl).pathname);
      assert.deepEqual(avatar.dimensions, [46, 46, 512, 512]);
      assert.equal(avatar.blend, 'normal');
    }

    async function pick(name, term) {
      name = new RegExp(name.source, 'i');
      await exactBtn('Подарить Blink VIP').click();
      await page.getByRole('heading', {name: /подари Blink VIP/}).waitFor();
      await exactBtn('выбрать друга').click();
      await page.getByRole('button', {name}).first().click();
      await page.getByRole('radio', {name: term}).check();
    }

    async function checkout() {
      await page.getByRole('button', {name: /^к оплате/}).click();
      await heading('оплата подарка');
      return page.url();
    }

    async function chat() {
      await toggle();
      await demo.getByRole('button', {name: 'Чат получателя'}).click();
      await giftMessage.getByRole('heading', {name:'тебе подарили Blink VIP'}).waitFor();
    }

    await page.goto(baseUrl + '?view=product#/map');
    await exactBtn('Подарить Blink VIP').waitFor();
    if (viewport.width === 390) {
      const box = await exactBtn('Подарить Blink VIP').boundingBox();
      assert.deepEqual(box, {x:10,y:308,width:56,height:56});
    }
    const map = page.getByLabel(/Карта, перетащите/);
    const mapBox = await map.boundingBox();
    await page.mouse.move(mapBox.x + 165, mapBox.y + 400);
    await page.mouse.down();
    await page.mouse.move(mapBox.x + 251, mapBox.y + 431, {steps: 5});
    await page.mouse.up();
    assert.notEqual(await map.evaluate(node => node.style.getPropertyValue('--map-x')), '0px');
    await map.focus();
    await page.keyboard.press('Home');
    assert.equal(await map.evaluate(node => node.style.getPropertyValue('--map-x')), '0px');
    await screenshot('01-map');
    for (const label of ['Гексы', 'Новогодняя ситуативка']) {
      const entry = exactBtn(label);
      assert.equal(await entry.getAttribute('aria-disabled'), 'true');
      const rect = await entry.boundingBox();
      await page.mouse.click(rect.x + rect.width / 2, rect.y + rect.height / 2);
      assert.equal(new URL(page.url()).hash, '#/map');
    }
    await exactBtn('чаты').click();
    await heading('чаты');
    await exactBtn('карта').click();
    await exactBtn('Подарить Blink VIP').click();
    await exactBtn('Закрыть WebView').click();
    await exactBtn('Подарить Blink VIP').waitFor();
    await page.goto(baseUrl);
    await exactBtn('Подарить Blink VIP').click();
    await page.locator('.gift-reveal[data-review-label], .gift-reveal .gift-box').waitFor();
    assert.equal(await exactBtn('выбрать друга').count(), 0);
    await page.getByRole('heading', {name: /подари Blink VIP/}).waitFor();
    const info = await page.locator('.landing-note').boundingBox();
    const landingViewport = await page.locator('.screen-main').boundingBox();
    assert(info.y + info.height <= landingViewport.y + landingViewport.height, 'Gift details fit the opening viewport');
    await screenshot('02-landing');
    assert.equal(await page.locator('.gift-artwork').count(), 0);
    for (const giftStyle of ['lime', 'fuchsia', 'crystal']) {
      await toggle();
      await demo.getByLabel('Вариант коробки').selectOption(giftStyle);
      const gift = page.locator(`.artwork[data-box="${giftStyle}"] .gift-box`);
      await gift.waitFor();
      assert.match(await gift.evaluate(node => getComputedStyle(node).animationName), /box-open/);
      await screenshot('box-' + giftStyle);
    }
    await page.getByRole('link', {name: 'условия дарения'}).click();
    await heading('условия дарения');
    await heading('кому и на какой срок');
    await heading('как открыть подарок');
    await heading('если у друга уже есть Blink VIP');
    await screenshot('31-rules');
    const closeBounds = await exactBtn('Закрыть WebView').boundingBox();
    const rules = page.locator('.screen-main');
    await rules.hover();
    await page.mouse.wheel(0, 980);
    await page.waitForFunction(() => {
      const box = document.querySelector('.screen-main');
      return box.scrollTop + box.clientHeight >= box.scrollHeight - 2;
    });
    await heading('оплата и возврат');
    await screenshot('32-rules-scrolled');
    assert.deepEqual(await exactBtn('Закрыть WebView').boundingBox(), closeBounds);
    await exactBtn('Назад').click();
    await exactBtn('выбрать друга').click();
    await heading('кому подаришь?');
    await screenshot('21-picker');
    await toggle();
    await demo.getByLabel('Список друзей').selectOption('empty');
    await demo.getByRole('button', {name: 'Свернуть сценарии'}).click();
    await page.getByText('ни души!', {exact:true}).waitFor();
    await screenshot('22-picker-empty');
    await toggle();
    await demo.getByLabel('Список друзей').selectOption('loading');
    await demo.getByRole('button', {name: 'Свернуть сценарии'}).click();
    await page.getByRole('status', {name:'Список друзей загружается'}).waitFor();
    await screenshot('27-picker-loading');
    await toggle();
    await demo.getByLabel('Список друзей').selectOption('error');
    await demo.getByRole('button', {name: 'Свернуть сценарии'}).click();
    await page.getByText('не получилось загрузить список друзей').waitFor();
    await screenshot('28-picker-error');
    await exactBtn('повторить').click();
    const input = page.getByRole('searchbox', {name: 'поиск', exact: true});
    await input.fill('несуществующее имя');
    await page.getByText('не нашли ни одного друга').waitFor();
    await screenshot('23-picker-no-results');
    await exactBtn('Очистить поиск').click();
    await page.locator('.friends-list').hover();
    await page.mouse.wheel(0, 850);
    await page.waitForFunction(() => document.querySelector('.friends-list').scrollTop > 0);
    await page.getByRole('button', {name: /руслан искров/i}).scrollIntoViewIfNeeded();
    await input.fill('@dasha.malina');
    await screenshot('03-friends');
    await page.getByRole('button', {name: /даша малиновская-ветрова/i}).click();
    await page.getByRole('radio', {name: /3 месяца/}).check();
    await screenshot('04-term');
    await page.getByRole('link', {name: 'условия дарения'}).click();
    await exactBtn('Назад').click();
    assert(await page.getByRole('radio', {name: /3 месяца/}).isChecked());
    await checkout();
    await heading('оплата подарка');
    await screenshot('05-cloud');
    await page.getByRole('button', {name: /^подтвердить оплату/}).click();
    await heading('ждём подтверждения оплаты');
    await page.reload();
    await heading('оплачено, отправляем');
    await heading('подарок отправлен');
    await screenshot('06-sent');
    await exactBtn('готово').click();
    await page.getByRole('button', {name: /чаты, есть непрочитанные/}).click();
    await heading('чаты');
    await page.locator('.chat-list-row--blink').getByLabel('непрочитанных сообщений: 1').waitFor();
    assert.equal(await page.locator('.chat-list-row--blink .chat-row-unread').evaluate(node => node.offsetHeight), 38);
    assert.match(await page.locator('.chat-row-preview span').evaluate(node => getComputedStyle(node).backgroundImage), /linear-gradient/);
    await checkBlinkAvatar(page.locator('.chat-list-row--blink'));
    await screenshot('24-chats-unread');
    await page.getByRole('button', {name: /^блинк/}).click();
    await giftMessage.getByRole('heading', {name:'тебе подарили Blink VIP'}).waitFor();
    const dialogHeader = page.locator('.dialog-header');
    await checkBlinkAvatar(dialogHeader);
    assert.equal(await dialogHeader.getByRole('button').count(), 1);
    await dialogHeader.getByRole('button', {name: 'Назад к чатам'}).waitFor();
    await screenshot('07-chat');
    await openGift().click();
    await exactBtn('активировать').waitFor();
    const giftLink = page.url();
    await screenshot('08-gift');
    await toggle();
    await demo.getByRole('button', {name: 'Завершить продажи'}).click();
    await demo.getByRole('button', {name: 'Продажи завершены'}).waitFor();
    await demo.getByRole('button', {name: 'Свернуть сценарии'}).click();
    await exactBtn('активировать').click();
    await heading('Blink VIP активирован');
    assert.equal(await page.getByText('следующее списание', {exact: true}).count(), 0);
    await exactBtn('Закрыть WebView').click();
    await giftMessage.getByRole('heading', {name:'тебе подарили Blink VIP'}).waitFor();
    await openGift().click();
    assert.equal(page.url(), giftLink);
    await heading('Blink VIP активирован');
    assert.equal(await exactBtn('активировать').count(), 0);
    await screenshot('25-gift-reopened');
    await exactBtn('Закрыть WebView').click();
    await exactBtn('Назад к чатам').click();
    await heading('чаты');
    assert.equal(await page.locator('.chat-list-row--blink').getByLabel(/непрочитанных сообщений/).count(), 0);
    assert.equal(await page.locator('.chat-row-preview span').evaluate(node => getComputedStyle(node).backgroundImage), 'none');
    await toggle();
    await demo.getByRole('button', {name:'Заказ дарителя'}).click();
    await heading('подарок активирован');

    await chooseScenario('rub');
    await pick(/миша север/i, /3 месяца/);
    await checkout();
    await page.getByRole('button', {name: /^подтвердить оплату/}).click();
    await heading('подарок отправлен');
    await chat();
    await openGift().click();
    await exactBtn('активировать').click();
    await heading('активируем Blink VIP');
    assert.equal(await page.getByText('12 апреля 2027', {exact: true}).count(), 0);
    await heading('Blink VIP продлён');
    assert.equal(await page.getByText('12 апреля 2027', {exact: true}).count(), 2);
    for (const label of ['добавлено 90 дней', 'Blink VIP до', 'следующее списание', 'стоимость']) {
      await page.getByText(label, {exact: true}).waitFor();
    }
    await exactBtn('готово').waitFor();
    await page.getByText('199 ₽ за 30 дней', {exact: true}).waitFor();
    await screenshot('09-renewal');

    await chooseScenario('failure');
    await pick(/Лера Мирная/, /12 месяцев/);
    const failed = await checkout();
    await page.getByRole('button', {name: /^подтвердить оплату/}).click();
    await page.getByRole('alert').waitFor();
    await screenshot('10-payment-failure');
    await toggle();
    assert.equal(await demo.locator('dd').last().innerText(), '0');
    await demo.getByRole('button', {name: 'Свернуть сценарии'}).click();
    await exactBtn('Закрыть WebView').click();
    await heading('оплата не прошла');
    await exactBtn('попробовать ещё раз').click();
    await heading('оплата подарка');
    await page.getByRole('button', {name: /^подтвердить оплату/}).click();
    await heading('подарок отправлен');
    assert.equal(page.url(), failed);
    await toggle();
    assert.equal(await demo.locator('dd').last().innerText(), '1');
    await demo.getByRole('button', {name: 'Возврат через поддержку'}).click();
    await demo.getByText('Подтвердить возврат 1 499 ₽?', {exact:true}).waitFor();
    await demo.getByRole('button', {name: 'Подтвердить возврат'}).click();
    await heading('подарок недоступен');
    assert.equal(await openGift().count(), 0);

    await chooseScenario('low');
    await toggle();
    await demo.getByLabel('Подарок в чате').selectOption('full');
    await demo.getByRole('button', {name:'Свернуть сценарии'}).click();
    await pick(/Миша Север/, /6 месяцев/);
    const payCoins = page.getByRole('button', {name: /^оплатить/});
    const giftComment = page.getByRole('textbox', {name: 'коммент к подарку'});
    const anonymousGift = page.getByRole('switch', {name: 'анонимно'});
    await giftComment.fill('с новым годом');
    await anonymousGift.click();
    await payCoins.click();
    await heading('Не хватает блинкоинов');
    const coinOrder = page.url();
    const popup = page.getByRole('dialog',{name:'Не хватает блинкоинов'});
    assert.equal(await popup.getByRole('link',{name:'пополнить'}).getAttribute('href'),'blink:///market/coins');
    await screenshot('11-coins-low');
    await toggle();
    await demo.getByLabel('Демо-баланс').selectOption('110');
    await demo.getByRole('button',{name:'Свернуть сценарии'}).click();
    await heading('Подтверди оплату');
    await page.getByRole('dialog').getByRole('button',{name:'подтвердить оплату'}).click();
    await heading('подарок отправлен');
    assert.equal(page.url(), coinOrder);
    await chat();
    assert.equal(await giftMessage.getByText('с новым годом', {exact: true}).count(), 1);
    assert.equal(await giftMessage.getByText('анонимный подарок', {exact: true}).count(), 1);
    const oldLink = await openGift().getAttribute('href');
    const stale = await context.newPage();
    await stale.goto(new URL(oldLink, baseUrl).href);
    await stale.getByRole('button', {name: 'активировать', exact: true}).waitFor();
    await toggle();
    await demo.getByRole('button', {name: 'Возврат через поддержку'}).click();
    await demo.getByRole('button', {name: 'Подтвердить возврат'}).click();
    await demo.getByRole('button', {name: 'Свернуть сценарии'}).click();
    await stale.getByText('возврат ещё выполняется', {exact: true}).waitFor();
    await openGift().waitFor();
    assert.equal(await stale.getByRole('button', {name:'активировать', exact: true}).count(), 0);
    await screenshot('15-refund-pending-chat');
    await heading('подарок недоступен');
    assert.equal(await openGift().count(), 0);
    await heading('подарок недоступен', stale);
    assert.equal(await stale.getByRole('button', {name:'активировать', exact: true}).count(), 0);
    await stale.close();
    await screenshot('12-refunded-message');
    await toggle();
    await demo.getByText('110 Блинкоинов', {exact:true}).waitFor();
    await demo.getByRole('button', {name:'Открыть старую ссылку'}).click();
    await heading('подарок недоступен');
    await page.reload();
    await heading('подарок недоступен');
    assert.equal(await exactBtn('активировать').count(), 0);
    await screenshot('13-refunded-link');

    await chooseScenario('coins');
    await pick(/Тим Вьюгин/, /1 месяц/);
    await payCoins.click();
    await page.getByRole('dialog').getByRole('button',{name:'подтвердить оплату'}).click();
    await heading('подарок отправлен');
    assert.equal(await page.getByRole('heading', {name: 'оплата блинкоинами'}).count(), 0);
    await screenshot('14-coins-order');
    for (const scenario of ['low', 'rub']) {
      await chooseScenario(scenario);
      await pick(/Тим Вьюгин/, /1 месяц/);
      if (scenario === 'rub') await checkout();
      else {
        await payCoins.click();
        await heading('Не хватает блинкоинов');
      }
      const unpaidCheckout = page.url();
      const secondCheckout = await context.newPage();
      await secondCheckout.goto(unpaidCheckout);
      await heading(scenario === 'rub' ? 'оплата подарка' : 'Не хватает блинкоинов', secondCheckout);
      await toggle();
      await demo.getByRole('button', {name: 'Завершить продажи'}).click();
      await demo.getByRole('button', {name: 'Свернуть сценарии'}).click();
      await heading('продажи завершены');
      await heading('продажи завершены', secondCheckout);
      assert.equal(await secondCheckout.getByRole('button', {name: /^(подтвердить оплату|оплатить)/}).count(), 0);
      await secondCheckout.close();
      await page.reload();
      await heading('продажи завершены');
      await screenshot('16-closed-checkout-' + scenario);
      await toggle();
      await demo.getByText('Списаний', {exact:true}).waitFor();
      assert.equal(await demo.getByText('Списаний', {exact:true}).locator('..').locator('dd').innerText(), '0');
      await demo.getByRole('button', {name: 'Свернуть сценарии'}).click();
      await exactBtn('на карту').click();
      await page.getByLabel(/Карта, перетащите/).waitFor();
      assert.equal(await exactBtn('Подарить Blink VIP').count(), 0);
    }
    await page.goto(baseUrl + '?view=product&platform=android#/landing');
    await page.locator('.webview--android').waitFor();
    const androidBounds = await exactBtn('Закрыть WebView').boundingBox();
    await screenshot('26-android-webview');
    await page.getByRole('link', {name: 'условия дарения'}).click();
    await heading('условия дарения');
    await page.locator('.screen-main').hover();
    await page.mouse.wheel(0, 1000);
    await page.waitForFunction(() => document.querySelector('.screen-main').scrollTop > 0);
    assert.deepEqual(await exactBtn('Закрыть WebView').boundingBox(), androidBounds);
    await exactBtn('Закрыть WebView').click();
    await exactBtn('Гексы').waitFor();
    assert.deepEqual(errors, [], 'Browser errors');
    console.log(`${viewport.width}×${viewport.height} · map entries, chat tab and unread, friend picker, fixed iOS and Android close, three animated boxes, terms, four terms, rubles, coins, retries, reload, activation, renewal, closed sales, refund and stale link`);
    await context.close();
  }
} finally {
  await browser?.close();
  server?.kill();
}
