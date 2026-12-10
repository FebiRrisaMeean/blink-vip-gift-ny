import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';

const url = process.env.BLINK_TEST_URL ?? 'http://127.0.0.1:4187/blink-vip-gift-ny/';
const output = process.env.BLINK_SCREEN_DIR;
const paste = process.platform === 'darwin' ? 'Meta+V' : 'Control+V';
const letter = 'Пусть новый год принесёт тебе больше встреч с друзьями и красивых поездок! 🙂';
const cases = [
  {platform:'ios', size:'390x844', theme:'vip', payment:'rub', person:'Миша Север', term:'3 месяца', extend:true, renewal:true},
  {platform:'ios', size:'360x640', theme:'ny', payment:'rub', person:'Тим Вьюгин', term:'1 месяц', anonymous:true},
  {platform:'android', size:'390x844', theme:'ny', payment:'coins', person:'Лера Мирная', term:'6 месяцев', extend:true, anonymous:true},
  {platform:'android', size:'360x780', theme:'vip', payment:'coins', person:'Тим Вьюгин', term:'1 месяц', empty:true},
  {platform:'ios', size:'360x780', theme:'vip', payment:'coins', person:'Миша Север', term:'3 месяца', extend:true, anonymous:true, refund:true},
];

if (output) await mkdir(output, {recursive:true});
const browser = await chromium.launch();

async function run({platform, size, theme, payment, person, term, extend, renewal, anonymous, empty, refund}) {
  const context = await browser.newContext({
    viewport:{width:1440,height:940},
    hasTouch:platform === 'android',
    permissions:['clipboard-read','clipboard-write'],
  });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
  const phone = page.locator('.phone');
  const reveal = phone.locator('.gift-reveal');
  const demo = page.getByRole('complementary', {name:'Сценарии демо'});
  const btn = (name, root = phone) => root.getByRole('button',{name, exact:true});
  const choose = btn('выбрать друга');
  const activate = btn('активировать');
  const close = btn('Закрыть WebView');
  const entry = btn('Подарить Blink VIP');
  const prefix = [platform,size,theme,payment, ...(refund ? ['refund'] : [])].join('-');
  const version = await (await context.request.get(new URL('version.json',url).href)).json();

  async function shot(name) {
    const viewport = await phone.boundingBox();
    assert.deepEqual([viewport.width,viewport.height],size.split('x').map(Number));
    assert.equal(await phone.evaluate(node => node.scrollWidth > node.clientWidth + 1),false);
    await page.evaluate(() => document.fonts.ready);
    if (output) await phone.screenshot({path:join(output,`${prefix}-${name}.png`)});
  }

  async function checkReveal(name, hidden, variant) {
    await reveal.waitFor();
    assert.equal(await hidden.count(),0);
    assert.equal(await phone.locator('.screen-footer,.screen-heading').count(),0);
    assert.equal(await reveal.locator('.artwork').getAttribute('data-box'),variant);
    await reveal.locator('.gift-box-image').evaluate(image => image.decode());
    if (output) {
      // Capture actual CSS phases at matching instants across both themes.
      const started = await reveal.evaluate(node => {
        const items = [node,node.querySelector('.gift-box'),node.querySelector('.gift-lid'),node.querySelector('.gift-opening-light')];
        for (const item of items) for (const animation of item.getAnimations()) animation.pause();
        window.giftReviewAnimations = items.flatMap(item => item.getAnimations());
        return window.giftReviewAnimations.length;
      });
      assert.equal(started,4);
      for (const [phase,time] of [['closed',70],['opening',760],['fade',1240]]) {
        await page.evaluate(time => {
          for (const animation of window.giftReviewAnimations) animation.currentTime = time;
        },time);
        await shot(`${name}-${phase}`);
      }
    }
    await hidden.waitFor();
    assert.equal(await reveal.count(),0);
    await shot(`${name}-content`);
  }

  async function checkSender(root) {
    const sender = root.locator('.gift-sender');
    await sender.waitFor();
    if (anonymous) {
      assert.equal(await sender.getAttribute('data-anonymous'),'true');
      assert.equal(await root.getByText('соня лис',{exact:true}).count(),0);
      assert.equal(await sender.locator('img').count(),0);
    } else {
      await sender.getByText('соня лис',{exact:true}).waitFor();
      assert.match(await sender.locator('img').getAttribute('src'), /\/sonya\.jpg$/);
    }
    const message = root.locator('.gift-letter p');
    if (empty) assert.equal(await message.count(),0);
    else assert.equal(await message.textContent(),letter);
  }

  async function checkVipRow(row) {
    if (platform === 'android') {
      assert.equal(await row.locator('.vip-particles i').count(),20);
      return;
    }
    assert.equal(await row.locator('.vip-avatar-sparkles').getAttribute('data-tracks'),'82');
    const typography = await row.locator('.vip-nickname svg').evaluate(async node => {
      await document.fonts.ready;
      const style = getComputedStyle(node);
      return [style.fontFamily.split(',')[0].replaceAll('"',''),style.fontSize,style.fontWeight,
        document.fonts.check('600 16px "Montserrat iOS"','соня лис')];
    });
    assert.deepEqual(typography,['Montserrat iOS','16px','600',true]);
  }

  try {
    await page.goto(url + '?platform=' + platform + '#/map');
    await demo.getByLabel('Размер экрана').selectOption(size);
    await demo.getByLabel('Оформление').selectOption(theme);
    await demo.getByLabel('Условия заказа').selectOption(payment);
    await entry.click();
    await checkReveal('landing',choose,'crystal');
    await close.click();
    await entry.click();
    await checkReveal('landing-reentry',choose,'crystal');
    const carousel = phone.locator('.benefits');
    await btn('выделяйся',carousel).click();
    assert.equal(await carousel.locator('[data-side="0"]').getAttribute('data-slide'),'nickname');
    await page.waitForFunction(() => {
      const card = document.querySelector('.benefit-card[data-side="0"]');
      return !card.getAnimations().length;
    });
    assert.equal(await phone.getByRole('button',{name:/приостановить|продолжить листание/i}).count(),0);
    await shot('benefits-nickname');
    await choose.click();
    const sonya = phone.locator('.picker-row').filter({hasText:/соня лис/i}).first();
    await sonya.waitFor();
    assert.equal(await sonya.locator('.friend-name[data-vip="true"]').count(),1);
    assert.equal(await sonya.locator('.vip-particles i').count(),20);
    assert.equal(await phone.locator('.sheet-handle').count(),0);
    await shot('picker');
    await phone.getByRole('button',{name:new RegExp(person,'i')}).first().click();
    await phone.getByRole('radio',{name:term,exact:true}).check();
    await shot('plan');
    const text = phone.locator('textarea[maxlength="80"]');
    const toggle = phone.getByRole('switch',{name:'анонимно',exact:true});
    assert.equal(await text.inputValue(),'');
    assert.equal(await toggle.getAttribute('aria-checked'),'false');
    if (anonymous) await toggle.click();
    await text.focus();
    await page.keyboard.insertText('а'.repeat(78));
    await page.keyboard.insertText('🙂');
    await page.keyboard.press('x');
    assert.equal(await text.inputValue(),'а'.repeat(78) + '🙂');
    await text.fill('');
    const family = '👨‍👩‍👧‍👦';
    assert.equal(family.length,11);
    await page.evaluate(value => navigator.clipboard.writeText(value),'я'.repeat(69) + family + 'лишнее');
    await page.keyboard.press(paste);
    assert.equal(await text.inputValue(),'я'.repeat(69) + family);

    await text.fill(empty ? '' : letter);
    await phone.getByRole('link',{name:'условия дарения'}).click();
    await btn('Назад').click();
    assert.equal(await text.inputValue(),empty ? '' : letter);
    assert.equal(await toggle.getAttribute('aria-checked'),String(Boolean(anonymous)));
    await shot('plan-message');
    if (payment === 'coins') {
      await phone.getByRole('button',{name:/^оплатить/}).click();
      await phone.getByRole('dialog').getByRole('button',{name:'подтвердить оплату'}).click();
    }
    else {
      await phone.getByRole('button',{name:/^к оплате/}).click();
      await phone.getByRole('button',{name:/^подтвердить оплату/}).click();
    }
    const ready = btn('готово');
    await checkReveal('order',ready,'crystal');
    assert.equal(await phone.locator('.gift-theme--'+theme).count(),1);
    await ready.click();
    assert.equal(await phone.locator('.tab-unread').textContent(),'1');
    await shot('map-unread');
    await phone.getByRole('button',{name:/чаты, есть непрочитанные/}).click();
    await phone.getByRole('heading',{name:'чаты',exact:true}).waitFor();
    const badges = phone.locator('.chat-row-unread');
    assert.equal(await badges.count(),3);
    if (platform === 'ios') {
      assert.deepEqual(await badges.evaluateAll(nodes => nodes.map(node => node.dataset.tilt)),['left','right','left']);
      assert.deepEqual(await badges.evaluateAll(nodes => nodes.map(node =>
        Math.round(Math.asin(new DOMMatrix(getComputedStyle(node).transform).b)*180/Math.PI))),[-12,12,-12]);
    }
    const row = phone.locator('.chat-list-row').filter({hasText:/соня лис/i});
    assert.equal(await row.locator('.chat-row-unread').count(),0);
    await checkVipRow(row);
    await shot('chats-unread-a');
    await page.waitForTimeout(240);
    await shot('chats-unread-b');
    await demo.getByRole('button',{name:'Заказ дарителя',exact:true}).click();
    await ready.waitFor();
    assert.equal(await reveal.count(),0);
    await demo.getByLabel('Оформление').selectOption(theme === 'vip' ? 'ny' : 'vip');
    assert.equal(await phone.locator('.gift-theme--'+(theme === 'vip' ? 'ny' : 'vip')).count(),1);
    await demo.getByLabel('Оформление').selectOption(theme);

    await demo.getByLabel('Подарок в чате').selectOption('full');
    await demo.getByRole('button',{name:'Чат получателя',exact:true}).click();
    const bubble = phone.locator('.chat-gift[data-selected="true"]');
    await checkSender(bubble);
    const open = bubble.getByRole('link',{name:'открыть подарок'});
    assert.equal(await open.evaluate(node => getComputedStyle(node).backgroundColor),'rgb(255, 255, 255)');
    assert.equal(await open.evaluate(node => getComputedStyle(node).minHeight),'36px');
    assert.equal(await open.evaluate(node => getComputedStyle(node).borderRadius),'12px');
    const typography = await open.evaluate(node => {
      const style = getComputedStyle(node);
      return [style.fontFamily.split(',')[0].replaceAll('"',''),style.fontSize,style.fontWeight,style.textTransform,style.paddingLeft];
    });
    assert.deepEqual(typography,['Montserrat iOS','12px','700','uppercase','10px']);
    const actionRect = await open.boundingBox();
    const bubbleRect = await bubble.locator('.chat-bubble').boundingBox();
    assert.deepEqual([actionRect.x,actionRect.width],[bubbleRect.x,bubbleRect.width]);
    assert.equal(actionRect.height,36);
    assert.equal(actionRect.y - (bubbleRect.y + bubbleRect.height),8);
    assert.equal(await bubble.locator('.chat-bubble').evaluate(node => getComputedStyle(node).borderRadius),'16px');
    await shot('system-chat');
    await open.click();
    await checkReveal('recipient',activate,theme === 'vip' ? 'crystal' : 'fuchsia');
    await checkSender(phone.locator('.outcome'));
    if (extend) await phone.getByText(/подарок добавится к действующей подписке Blink VIP/).waitFor();
    else await phone.getByText('подписка начнётся после активации',{exact:true}).waitFor();
    const expand = btn('раскрыть послание');
    if (await expand.count()) {
      await expand.click();
      assert.equal(await phone.locator('.gift-letter p').getAttribute('data-expanded'),'true');
      await shot('recipient-letter');
      await btn('свернуть послание').click();
    }
    if (size === '360x640' && !empty) assert.equal(await expand.count(),1);
    await close.click();
    await open.click();
    await activate.waitFor();
    assert.equal(await reveal.count(),0);
    if (refund) {
      await btn('Возврат через поддержку',demo).click();
      await btn('Подтвердить возврат',demo).click();
      await phone.getByText('возврат ещё выполняется',{exact:true}).waitFor();
      await checkSender(phone.locator('.outcome'));
      await shot('refund-pending');
      await phone.getByText('оплату за этот подарок вернули',{exact:true}).waitFor();
      await checkSender(phone.locator('.outcome'));
      await shot('refund-complete');
      assert.equal(await activate.count(),0);
      await close.click();
      await bubble.getByRole('heading',{name:'подарок недоступен',exact:true}).waitFor();
      await checkSender(bubble);
      assert.equal(await open.count(),0);
    } else {
      await activate.click();
      await btn('подтверждаем активацию…').waitFor();
      await checkSender(phone.locator('.outcome'));
      await ready.waitFor();
      await checkSender(phone.locator('.outcome'));
      if (renewal) {
        await phone.getByText('12 апреля 2027',{exact:true}).last().waitFor();
        await phone.getByText('199 ₽ за 30 дней',{exact:true}).waitFor();
      } else {
        assert.equal(await phone.getByText('следующее списание',{exact:true}).count(),0);
        if (extend) await phone.getByText('выключено',{exact:true}).waitFor();
      }
      await shot('recipient-activated');
      await ready.click();
      await open.click();
      await ready.waitFor();
    }
    assert.equal(await activate.count(),0);
    assert.equal(await reveal.count(),0);
    assert.deepEqual(errors,[]);
    return {prefix,commit:version.commit,platform,size,theme,payment,person,term,anonymous:Boolean(anonymous),
      message:empty ? 'empty' : 'present',limit:{typing:80,paste:80,smile:2,family:11},
      extend:Boolean(extend),renewal:Boolean(renewal),refund:Boolean(refund),reopening:'landing, order, recipient',errors};
  } finally {
    await context.close();
  }
}

try {
  const results = await Promise.allSettled(cases.map(run));
  const failures = results.filter(result => result.status === 'rejected');
  for (const result of results) {
    if (result.status === 'fulfilled') console.log(JSON.stringify(result.value));
    else console.error(result.reason);
  }
  if (output) await writeFile(join(output,'results.json'),JSON.stringify(results.map(result =>
    result.status === 'fulfilled' ? result.value : {error:result.reason.message}),null,2)+'\n');
  assert.equal(failures.length,0);
} finally {
  await browser.close();
}
