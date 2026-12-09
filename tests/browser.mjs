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
    const heading = value => page.getByRole('heading', {name: value, exact: true}).waitFor();
    const demo = page.getByRole('complementary', {name: 'Сценарии демо'});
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

    async function pick(name, term) {
      await exactBtn('Подарить Blink VIP').click();
      await page.getByRole('heading', {name: /подари Blink VIP/}).waitFor();
      await exactBtn('Выбрать друга').click();
      await page.getByRole('button', {name}).first().click();
      await page.getByRole('radio', {name: term}).check();
    }

    async function checkout() {
      await page.getByRole('button', {name: /^К оплате/}).click();
      await page.getByRole('heading', {name: /^Оплата/}).waitFor();
      return page.url();
    }

    async function chat() {
      await toggle();
      await demo.getByRole('button', {name: 'Чат получателя'}).click();
      await heading('Тебе подарили Blink VIP');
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
    await exactBtn('Гексы').click();
    await heading('выбери гексы');
    await page.getByText(/выбери стартовый гекс/).waitFor();
    await screenshot('17-hex-grid-initial');
    await page.locator('.hex-cell[data-center]').click();
    await page.getByRole('status').getByText(/ещё минимум 2 гекса/).waitFor();
    await screenshot('18-hex-grid');
    await page.getByRole('button', {name: /^Снять отметку/}).click();
    await page.getByRole('status').getByText(/выбери стартовый гекс/).waitFor();
    await exactBtn('Закрыть Гексы').click();
    await exactBtn('Новогодняя ситуативка').click();
    await page.getByRole('heading', {name: /новый факт о тебе/}).waitFor();
    await screenshot('19-event-welcome');
    await exactBtn('пропустить').click();
    await heading('задания');
    await screenshot('20-event-main');
    await exactBtn('Закрыть WebView').click();
    await exactBtn('Новогодняя ситуативка').click();
    await heading('задания');
    await exactBtn('Закрыть WebView').click();
    await exactBtn('чаты').click();
    await heading('чаты');
    await exactBtn('карта').click();
    await exactBtn('Подарить Blink VIP').click();
    await exactBtn('Закрыть WebView').click();
    await exactBtn('Подарить Blink VIP').waitFor();
    await page.goto(baseUrl);
    await exactBtn('Подарить Blink VIP').click();
    await page.getByRole('heading', {name: /подари Blink VIP/}).waitFor();
    const info = await page.locator('.landing-note').boundingBox();
    const landingViewport = await page.locator('.screen-main').boundingBox();
    assert(info.y + info.height <= landingViewport.y + landingViewport.height, 'Gift details fit the opening viewport');
    await screenshot('02-landing');
    for (const [giftStyle, animation] of [['crystal', 'gift-crystal'], ['lime', 'gift-lime'], ['fuchsia', 'gift-hover']]) {
      await toggle();
      await demo.getByLabel('Вариант коробки').selectOption(giftStyle);
      const gift = page.locator(`.artwork[data-box="${giftStyle}"] img`);
      await gift.waitFor();
      assert.equal(await gift.evaluate(node => getComputedStyle(node).animationName), animation);
      await screenshot('box-' + giftStyle);
    }
    await page.getByRole('link', {name: 'Условия дарения'}).click();
    await heading('Условия дарения');
    const closeBounds = await exactBtn('Закрыть WebView').boundingBox();
    const rules = page.locator('.screen-main');
    await rules.hover();
    await page.mouse.wheel(0, 980);
    await page.waitForFunction(() => {
      const box = document.querySelector('.screen-main');
      return box.scrollTop + box.clientHeight >= box.scrollHeight - 2;
    });
    await heading('Оплата и возврат');
    assert.deepEqual(await exactBtn('Закрыть WebView').boundingBox(), closeBounds);
    await exactBtn('Назад').click();
    await exactBtn('Выбрать друга').click();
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
    await exactBtn('Повторить').click();
    const input = page.getByRole('searchbox', {name: 'поиск', exact: true});
    await input.fill('несуществующее имя');
    await page.getByText('не нашли ни одного друга').waitFor();
    await screenshot('23-picker-no-results');
    await exactBtn('Очистить поиск').click();
    await page.locator('.friends-list').hover();
    await page.mouse.wheel(0, 850);
    await page.waitForFunction(() => document.querySelector('.friends-list').scrollTop > 0);
    await page.getByRole('button', {name: /Руслан Искров/}).scrollIntoViewIfNeeded();
    await input.fill('@dasha.malina');
    await screenshot('03-friends');
    await page.getByRole('button', {name: /Даша Малиновская-Ветрова/}).click();
    await page.getByRole('radio', {name: /3 месяца/}).check();
    await screenshot('04-term');
    await page.getByRole('link', {name: 'Условия дарения'}).click();
    await exactBtn('Назад').click();
    assert(await page.getByRole('radio', {name: /3 месяца/}).isChecked());
    await checkout();
    await screenshot('05-cloud');
    await page.getByRole('button', {name: /^Подтвердить оплату/}).click();
    await heading('Ждём подтверждения оплаты');
    await page.reload();
    await heading('Оплачено, отправляем');
    await heading('Подарок отправлен');
    await screenshot('06-sent');
    await exactBtn('Готово').click();
    await page.getByRole('button', {name: /чаты, есть непрочитанные/}).click();
    await heading('чаты');
    await page.getByLabel('Непрочитанных сообщений: 1').waitFor();
    assert.equal(await page.locator('.chat-row-unread').evaluate(node => node.offsetHeight), 38);
    assert.match(await page.locator('.chat-row-preview span').evaluate(node => getComputedStyle(node).backgroundImage), /linear-gradient/);
    await screenshot('24-chats-unread');
    await page.getByRole('button', {name: /твой blink/}).click();
    await heading('Тебе подарили Blink VIP');
    await screenshot('07-chat');
    await page.getByRole('link', {name:'Открыть подарок'}).click();
    await exactBtn('Активировать').waitFor();
    const giftLink = page.url();
    await screenshot('08-gift');
    await toggle();
    await demo.getByRole('button', {name: 'Завершить продажи'}).click();
    await demo.getByRole('button', {name: 'Продажи завершены'}).waitFor();
    await demo.getByRole('button', {name: 'Свернуть сценарии'}).click();
    await exactBtn('Активировать').click();
    await heading('VIP активирован');
    await page.getByText('Выключено', {exact: true}).waitFor();
    await exactBtn('Закрыть WebView').click();
    await heading('Тебе подарили Blink VIP');
    await page.getByRole('link', {name:'Открыть подарок'}).click();
    assert.equal(page.url(), giftLink);
    await heading('VIP активирован');
    assert.equal(await exactBtn('Активировать').count(), 0);
    await screenshot('25-gift-reopened');
    await exactBtn('Закрыть WebView').click();
    await exactBtn('Назад к чатам').click();
    await heading('чаты');
    assert.equal(await page.getByLabel(/Непрочитанных сообщений/).count(), 0);
    assert.equal(await page.locator('.chat-row-preview span').evaluate(node => getComputedStyle(node).backgroundImage), 'none');
    await toggle();
    await demo.getByRole('button', {name:'Заказ дарителя'}).click();
    await heading('Подарок активирован');

    await chooseScenario('renewal');
    await pick(/Соня Лис/, /3 месяца/);
    await checkout();
    await page.getByRole('button', {name: /^Подтвердить оплату/}).click();
    await heading('Подарок отправлен');
    await chat();
    await page.getByRole('link', {name:'Открыть подарок'}).click();
    await exactBtn('Активировать').click();
    await heading('Активируем VIP');
    assert.equal(await page.getByText('12 апреля 2027', {exact: true}).count(), 0);
    await heading('VIP продлён');
    assert.equal(await page.getByText('12 апреля 2027', {exact: true}).count(), 2);
    await page.getByText('199 ₽ за 30 дней', {exact: true}).waitFor();
    await screenshot('09-renewal');

    await chooseScenario('failure');
    await pick(/Лера Мирная/, /12 месяцев/);
    const failed = await checkout();
    await page.getByRole('button', {name: /^Подтвердить оплату/}).click();
    await page.getByRole('alert').waitFor();
    await screenshot('10-payment-failure');
    await toggle();
    assert.equal(await demo.locator('dd').last().innerText(), '0');
    await demo.getByRole('button', {name: 'Свернуть сценарии'}).click();
    await page.getByRole('button', {name: /^Повторить оплату/}).click();
    await heading('Подарок отправлен');
    assert.equal(page.url(), failed);
    await toggle();
    assert.equal(await demo.locator('dd').last().innerText(), '1');
    await demo.getByRole('button', {name: 'Возврат через поддержку'}).click();
    await demo.getByText('Подтвердить возврат 1 499 ₽?', {exact:true}).waitFor();
    await demo.getByRole('button', {name: 'Подтвердить возврат'}).click();
    await heading('Подарок недоступен');
    assert.equal(await page.getByRole('link', {name:'Открыть подарок'}).count(), 0);

    await chooseScenario('low');
    await pick(/Миша Север/, /6 месяцев/);
    const coinOrder = await checkout();
    await page.getByRole('button', {name: /^Оплатить/}).click();
    await page.getByRole('alert').waitFor();
    await screenshot('11-coins-low');
    await toggle();
    await demo.getByRole('button', {name: 'Пополнить тестовый баланс'}).click();
    await demo.getByRole('button', {name: 'Свернуть сценарии'}).click();
    await page.getByRole('button', {name: /^Оплатить/}).click();
    await heading('Подарок отправлен');
    assert.equal(page.url(), coinOrder);
    await chat();
    const oldLink = await page.getByRole('link', {name:'Открыть подарок'}).getAttribute('href');
    const stale = await context.newPage();
    await stale.goto(new URL(oldLink, baseUrl).href);
    await stale.getByRole('button', {name: 'Активировать', exact: true}).waitFor();
    await toggle();
    await demo.getByRole('button', {name: 'Возврат через поддержку'}).click();
    await demo.getByRole('button', {name: 'Подтвердить возврат'}).click();
    await demo.getByRole('button', {name: 'Свернуть сценарии'}).click();
    await stale.getByText('Возврат ещё выполняется', {exact: true}).waitFor();
    await page.getByRole('link', {name:'Открыть подарок'}).waitFor();
    assert.equal(await stale.getByRole('button', {name:'Активировать', exact: true}).count(), 0);
    await screenshot('15-refund-pending-chat');
    await heading('Подарок недоступен');
    assert.equal(await page.getByRole('link', {name:'Открыть подарок'}).count(), 0);
    await stale.getByRole('heading', {name: 'Подарок недоступен', exact: true}).waitFor();
    assert.equal(await stale.getByRole('button', {name:'Активировать', exact: true}).count(), 0);
    await stale.close();
    await screenshot('12-refunded-message');
    await toggle();
    await demo.getByText('250 Блинкоинов', {exact:true}).waitFor();
    await demo.getByRole('button', {name:'Открыть старую ссылку'}).click();
    await heading('Подарок недоступен');
    await page.reload();
    await heading('Подарок недоступен');
    assert.equal(await exactBtn('Активировать').count(), 0);
    await screenshot('13-refunded-link');

    await chooseScenario('coins');
    await pick(/Тим Вьюгин/, /1 месяц/);
    await checkout();
    await screenshot('14-coins-checkout');
    for (const scenario of ['coins', 'rub']) {
      if (scenario === 'rub') {
        await chooseScenario(scenario);
        await pick(/Тим Вьюгин/, /1 месяц/);
        await checkout();
      }
      const unpaidCheckout = page.url();
      const secondCheckout = await context.newPage();
      await secondCheckout.goto(unpaidCheckout);
      await secondCheckout.getByRole('button', {name: /^(Подтвердить оплату|Оплатить)/}).waitFor();
      await toggle();
      await demo.getByRole('button', {name: 'Завершить продажи'}).click();
      await demo.getByRole('button', {name: 'Свернуть сценарии'}).click();
      await heading('Продажи завершены');
      await secondCheckout.getByRole('heading', {name:'Продажи завершены', exact:true}).waitFor();
      assert.equal(await secondCheckout.getByRole('button', {name: /^(Подтвердить оплату|Оплатить)/}).count(), 0);
      await secondCheckout.close();
      await page.reload();
      await heading('Продажи завершены');
      await screenshot('16-closed-checkout-' + scenario);
      await toggle();
      await demo.getByText('Списаний', {exact:true}).waitFor();
      assert.equal(await demo.getByText('Списаний', {exact:true}).locator('..').locator('dd').innerText(), '0');
      await demo.getByRole('button', {name: 'Свернуть сценарии'}).click();
      await exactBtn('На карту').click();
      await page.getByLabel(/Карта, перетащите/).waitFor();
      assert.equal(await exactBtn('Подарить Blink VIP').count(), 0);
    }
    await page.goto(baseUrl + '?view=product&platform=android#/landing');
    await page.locator('.webview--android').waitFor();
    const androidBounds = await exactBtn('Закрыть WebView').boundingBox();
    await screenshot('26-android-webview');
    await page.getByRole('link', {name: 'Условия дарения'}).click();
    await heading('Условия дарения');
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
