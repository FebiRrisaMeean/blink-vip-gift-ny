import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from 'playwright';

const url = process.env.BLINK_TEST_URL ?? 'http://127.0.0.1:4187/blink-vip-gift-ny/';
const output = process.env.BLINK_SCREEN_DIR;
if (output) await mkdir(output, {recursive: true});
const browser = await chromium.launch();
const results = {};

async function readyImages(phone) {
  await phone.evaluate(async node => {
    await document.fonts.ready;
    await Promise.all(Array.from(node.querySelectorAll('img'), image => image.decode()));
  });
}

async function widthAndHeight(locator) {
  const {width, height} = await locator.boundingBox();
  return [width, height];
}

try {
  for (const platform of ['ios', 'android']) {
    const context = await browser.newContext({
      viewport: {width: 1440, height: 940},
      hasTouch: platform === 'android',
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
    });
    page.setDefaultTimeout(4500);
    const phone = page.locator('.phone');
    const button = (name) => page.getByRole('button', {name, exact: true});
    const control = (name) => page.getByRole('complementary', {name:'Сценарии демо'}).getByLabel(name);
    const carousel = page.locator('.benefits');
    const main = page.locator('.screen-main');
    const openMap = () => page.goto(url + '?platform=' + platform + '#/map');
    async function frame(name) {
      await readyImages(phone);
      if (output) await phone.screenshot({path: resolve(output, platform + '-' + name + '.png')});
    }

    await openMap();
    const entry = button('Подарить Blink VIP');
    await entry.waitFor();
    await readyImages(phone);
    const rail = page.locator('[data-name="toolbar"] > *, .map-hex, .map-event');
    const railRects = await rail.evaluateAll(nodes => nodes.map(node => {
      const outer = node.closest('.map-screen').getBoundingClientRect();
      const rect = node.getBoundingClientRect();
      return [rect.x - outer.x, rect.y - outer.y, rect.width, rect.height];
    }));
    const expectedRail = platform === 'android'
      ? [[330,44,40,40],[330,100,40,40],[330,156,40,40],[328,212,44,48],[295,287,95,111]]
      : [[330,144,44,44],[330,198,44,44],[330,252,44,44],[330,306,44,45],[295,356,95,111]];
    assert.deepEqual(railRects, expectedRail);
    const iconImage = await entry.locator('img').getAttribute('src');
    if (platform === 'android') {
      const waitForIconScale = expected => page.waitForFunction(scale => {
        const matrix = new DOMMatrix(getComputedStyle(document.querySelector('.map-entry img')).transform);
        return Math.abs(Math.hypot(matrix.a, matrix.b) - scale) < .02;
      }, expected);
      const box = await entry.boundingBox();
      const at = {x: box.x + box.width / 2, y: box.y + box.height / 2};
      await page.mouse.move(at.x, at.y);
      await page.mouse.down();
      await waitForIconScale(.8);
      await page.mouse.move(at.x + 70, at.y - 25);
      await page.mouse.up();
      assert.equal(new URL(page.url()).hash, '#/map');
      await waitForIconScale(1);

      const touch = await context.newCDPSession(page);
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[at]});
      await waitForIconScale(.8);
      await frame('gift-entry-held-touch');
      await touch.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
      await waitForIconScale(1);
      assert.equal(new URL(page.url()).hash, '#/map');
      await frame('gift-entry-cancelled-touch');
      await page.touchscreen.tap(at.x, at.y);
      await button('выбрать друга').waitFor();
      await button('Закрыть WebView').click();
      await entry.waitFor();
      await waitForIconScale(1);
      await touch.detach();
    }
    const self = await page.locator('.tab-icon.avatar-icon img').getAttribute('src');
    const inactive = async () => phone.locator('.tab-item:not(.selected) .tab-icon:not(.avatar-icon) img')
      .evaluateAll(async nodes => {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        const result = [];
        for (const node of nodes) {
          await node.decode();
          canvas.width = node.naturalWidth;
          canvas.height = node.naturalHeight;
          context.filter = getComputedStyle(node).filter;
          context.drawImage(node, 0, 0);
          const {data} = context.getImageData(0, 0, canvas.width, canvas.height);
          const opaqueColors = new Set();
          for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] === 255) opaqueColors.add(data.slice(i, i + 3).join(','));
          }
          result.push([...opaqueColors]);
        }
        return result;
      });
    const mapGlyphs = await inactive();
    assert.deepEqual(mapGlyphs, [['149,149,149'],['149,149,149'],['149,149,149']]);
    assert.equal(await phone.locator('.map-pin-vip').count(), 2);
    const trail = phone.locator('.map-motion-trail [data-name="Trail"]');
    const transform = await trail.evaluate(node => getComputedStyle(node).transform);
    await frame('map-a');
    await page.waitForTimeout(550);
    assert.notEqual(await trail.evaluate(node => getComputedStyle(node).transform), transform);
    await frame('map-b');

    for (const name of ['Гексы','Новогодняя ситуативка']) {
      const {x,y,width,height} = await button(name).boundingBox();
      await page.mouse.click(x + width / 2, y + height / 2);
      assert.equal(new URL(page.url()).hash,'#/map');
    }
    await button('чаты').click();
    await page.locator('.chat-birthday').waitFor();
    assert.equal(await page.getByText('все чаты', {exact:true}).count(), 0);
    assert.equal(await phone.locator('.friend-avatar[data-online="true"]').count(), 3);
    assert.equal(await phone.locator('.chat-row-unread--muted').textContent(), '3');
    assert.equal(await phone.locator('.tab-icon.avatar-icon img').getAttribute('src'), self);
    assert.deepEqual(await inactive(), mapGlyphs);
    await frame('chats');
    await page.getByRole('button', {name: /^блинк/}).click();
    await page.locator('.dialog-header').waitFor();
    assert.equal(await phone.locator('.chat-settings').count(), 0);
    await frame('service');
    await button('Назад к чатам').click();
    await button('карта').click();
    await entry.waitFor();
    assert.equal(await page.locator('.tab-icon.avatar-icon img').getAttribute('src'), self);
    assert.equal(await entry.locator('img').getAttribute('src'), iconImage);

    const testedSizes = [];
    const openingClearance = {};
    for (const [preset, width, height] of [['390x844',390,844],['360x780',360,780],['360x640',360,640]]) {
      await control('Размер экрана').selectOption(preset);
      assert.deepEqual(await widthAndHeight(phone), [width,height]);
      await entry.click();
      await button('выбрать друга').waitFor();
      for (const theme of ['ny','vip']) {
        await control('Оформление').selectOption(theme);
        await phone.locator('.gift-theme--' + theme).waitFor();
        const lid = phone.locator('.gift-lid');
        const measurements = await lid.evaluate(node => {
          const box = node.closest('.gift-box');
          const animations = [...box.getAnimations(), ...node.getAnimations()];
          const originalTimes = animations.map(animation => animation.currentTime);
          for (const animation of animations) animation.pause();
          const scrollport = node.closest('.screen-main');
          const insets = [];
          for (let time = 50; time < 900; time += 25) {
            for (const animation of animations) animation.currentTime = time;
            insets.push(node.getBoundingClientRect().top - scrollport.getBoundingClientRect().top);
          }
          for (const animation of animations) animation.currentTime = 425;
          return {minimum: Math.min(...insets), originalTimes};
        });
        assert(measurements.minimum > 1, `Lid clearance at ${preset} and ${theme}: ${measurements.minimum}px`);
        openingClearance[preset + '-' + theme] = Number(measurements.minimum.toFixed(2));
        if (preset === '360x640') await frame(preset + '-' + theme + '-opening');
        await lid.evaluate((node, times) => {
          const box = node.closest('.gift-box');
          const animations = [...box.getAnimations(), ...node.getAnimations()];
          for (const [index, animation] of animations.entries()) {
            animation.currentTime = times[index];
            animation.play();
          }
        }, measurements.originalTimes);
        const intro = await phone.locator('.landing-intro').evaluate(node => {
          const range = document.createRange();
          range.selectNodeContents(node);
          return [node.textContent, new Set([...range.getClientRects()].filter(rect => rect.width > 1).map(rect => Math.round(rect.y))).size];
        });
        assert.match(intro[0], /после\u00a0праздников/);
        assert.equal(intro[1], 2);
        assert.equal(await main.evaluate(node => node.scrollWidth), width);
        const close = await button('Закрыть WebView').boundingBox();
        const choose = await button('выбрать друга').boundingBox();
        assert(choose.y + choose.height <= (await phone.boundingBox()).y + height);
        await carousel.locator('[data-side="0"]').waitFor();
        await page.waitForFunction(() => getComputedStyle(document.querySelector('.benefits')).opacity === '1');
        await frame(preset + '-' + theme + '-landing');
        await main.hover();
        await page.mouse.wheel(0, 550);
        await page.waitForFunction(() => {
          const node = document.querySelector('.screen-main');
          return node.scrollTop > 0 || node.scrollHeight === node.clientHeight;
        });
        if (preset === '360x640') assert(await main.evaluate(node => node.scrollTop > 0));
        assert.deepEqual(await button('Закрыть WebView').boundingBox(), close);
        await button('выбрать друга').click();
        await phone.getByRole('heading',{name:'кому подаришь?'}).waitFor();
        assert.equal(await phone.locator('.gift-theme--'+theme).count(),1);
        assert.equal(await phone.locator('.picker-group--top h2 > span').count(), 0);
        const allFriendsCount = phone.locator('.picker-group:not(.picker-group--top) h2 > span');
        if (platform === 'ios') assert.equal(await allFriendsCount.textContent(), '10');
        else assert.equal(await allFriendsCount.count(), 0);
        assert(await phone.getByText('онлайн', {exact:true}).count() > 0);
        assert.equal(await phone.locator('.picker-group--top .vip-star').count(),2);
        await frame(preset + '-' + theme + '-friends');
        await phone.locator('.picker-row').filter({hasText:/миша север/i}).first().click();
        await phone.getByRole('heading',{name:'выбери Blink VIP'}).waitFor();
        assert.equal(await phone.locator('.gift-theme--' + theme).count(),1);
        assert.equal(await phone.locator('.plan-recipient strong').textContent(),'@misha.sever');
        assert.equal(await phone.locator('.plan-discount').count(),3);
        assert.match(await phone.locator('.plan-month').first().textContent(), /125 ₽/);
        assert.deepEqual(await widthAndHeight(button('Назад')), [44,44]);
        assert.deepEqual(await widthAndHeight(button('Закрыть WebView')), [44,44]);
        await frame(preset + '-' + theme + '-plan');
        await button('Назад').click();
        await phone.getByRole('heading',{name:'кому подаришь?'}).waitFor();
        await button('Закрыть WebView').click();
        await button('выбрать друга').waitFor();
      }
      await button('Закрыть WebView').click();
      await entry.waitFor();
      testedSizes.push(preset);
    }

    await control('Размер экрана').selectOption('360x640');
    await control('Оформление').selectOption('vip');
    await control('Условия заказа').selectOption('coins');
    await entry.waitFor();
    await entry.click();
    await button('выбрать друга').click();
    await phone.locator('.picker-row').filter({hasText:/лера мирная/i}).first().click();
    await phone.getByRole('heading',{name:'выбери Blink VIP'}).waitFor();
    assert.equal(await phone.locator('.plan-month img[src$="blinkcoin.svg"]').count(),4);
    await page.getByRole('radio',{name:'6 месяцев',exact:true}).check();
    const payment = phone.locator('.price-button');
    assert.match(await payment.textContent(), /110/);
    await frame('compact-vip-coins');
    await button('Закрыть WebView').click();

    await control('Размер экрана').selectOption('390x844');
    await control('Текст плашки').selectOption('repeat');
    await phone.getByText('можно подарить несколько раз',{exact:true}).waitFor();
    await page.keyboard.press('Control');
    await phone.locator('.landing-note b').click();
    const modal = page.getByRole('dialog');
    await modal.getByText(/Плашка о подарке/).waitFor();
    await modal.getByRole('textbox').fill('проверка плашки');
    await modal.getByRole('button',{name:'Сохранить', exact:true}).click();
    await page.keyboard.press('Escape');
    await page.getByRole('button', {name: /^Замечания 1$/}).click();
    await button('Скопировать замечания').click();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    const packet = JSON.parse(copied);
    assert.equal(packet.annotations[0].element,'Плашка о подарке');
    await button('Закрыть список').click();

    await page.clock.install();
    await openMap();
    await entry.click();
    await button('выбрать друга').waitFor();
    await page.clock.runFor(720);
    assert.equal(await carousel.getAttribute('data-index'),'0');
    await page.clock.runFor(2800);
    assert.equal(await carousel.getAttribute('data-index'),'0');
    await page.clock.runFor(250);
    assert.equal(await carousel.getAttribute('data-index'),'1');
    const cards = carousel.locator('.benefits-window');
    await cards.scrollIntoViewIfNeeded();
    const rect = await cards.boundingBox();
    const at = {x: rect.x + 160, y: rect.y + 30};

    if (platform === 'android') {
      const touch = await context.newCDPSession(page);
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[at]});
      await page.waitForFunction(() => document.querySelector('.benefits').dataset.running === 'false');
      await page.clock.runFor(3400);
      assert.equal(await carousel.getAttribute('data-index'),'1');
      await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await page.waitForFunction(() => document.querySelector('.benefits').dataset.running === 'true');
      await page.clock.runFor(3010);
      assert.equal(await carousel.getAttribute('data-index'),'2');
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[at]});
      await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:at.x - 60,y:at.y}]});
      await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    } else {
      await page.mouse.move(at.x, at.y);
      await page.mouse.down();
      await page.waitForFunction(() => document.querySelector('.benefits').dataset.running === 'false');
      await page.clock.runFor(3400);
      assert.equal(await carousel.getAttribute('data-index'),'1');
      await page.mouse.up();
      await page.waitForFunction(() => document.querySelector('.benefits').dataset.running === 'true');
      await page.clock.runFor(3010);
      assert.equal(await carousel.getAttribute('data-index'),'2');
      await page.mouse.down();
      await page.mouse.move(at.x - 65, at.y, {steps:4});
      await page.mouse.up();
    }
    await page.waitForFunction(() => document.querySelector('.benefits').dataset.index === '3');
    await button('Приостановить листание').click();
    await page.clock.runFor(3400);
    assert.equal(await carousel.getAttribute('data-index'),'3');
    await button('Продолжить листание').click();
    await page.clock.runFor(3000);
    assert.equal(await carousel.getAttribute('data-index'),'4');
    await page.clock.runFor(3000);
    assert.equal(await carousel.getAttribute('data-index'),'0');
    assert.deepEqual(errors, []);
    results[platform] = {
      testedSizes, railRects,
      inactiveGlyphRgb: mapGlyphs[0][0],
      lidMinimumClearancePx: openingClearance,
      carousel: 'reveal, 3000ms, hold, resume, swipe, button, loop',
      annotation: packet.annotations[0].element,
    };
    console.log(platform, JSON.stringify(results[platform]));
    await context.close();
  }
  if (output) await writeFile(resolve(output,'review-results.json'), JSON.stringify(results,null,2)+'\n');
} finally {
  await browser.close();
}
