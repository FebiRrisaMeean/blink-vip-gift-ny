import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {webkit} from 'playwright';

const url = process.env.BLINK_TEST_URL ?? 'http://127.0.0.1:4188/blink-vip-gift-ny/';
const out = process.env.BLINK_SCREEN_DIR;
if (out) await mkdir(out,{recursive:true});
const browser = await webkit.launch();
const checks = [];

async function run(width,height,shared) {
  const context = await browser.newContext({
    viewport:{width,height:height + (shared ? 0 : 38)},deviceScaleFactor:1,hasTouch:true,isMobile:true,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400) errors.push(response.status()+' '+response.url());});
  const phone = page.locator('.phone');
  const sheet = page.getByRole('dialog');
  const btn = (name,scope=page)=>scope.getByRole('button',{name,exact:true});
  const heading = (name,scope=page)=>scope.getByRole('heading',{name,exact:true});
  const entry = btn('Подарить Blink VIP');
  const demo = page.getByRole('complementary',{name:'Сценарии демо'});
  const map = url + (shared ? '?view=share&scenario=low' : '') + '#/map';
  const key = shared ? 'blink-vip-gift-ny-share-v1-low' : 'blink-vip-gift-ny-v1';
  const read = ()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const order = async () => { const state = await read(); return state.orders[state.activeId]; };
  const checkout = ()=>phone.locator('.price-button').click();
  const fallback = sheet.getByRole('link',{name:'пополнить',exact:true});
  const confirm = btn('подтвердить оплату',sheet);
  const close = btn('Закрыть подтверждение',sheet);
  const prefix = `${width}x${height}-${shared?'share':'demo'}`;

  async function shot(label) {
    const box = await phone.boundingBox();
    assert.deepEqual([Math.round(box.width),Math.round(box.height)],[width,height]);
    await page.evaluate(()=>document.fonts.ready);
    if (out) await phone.screenshot({path:join(out,prefix+'-'+label+'.png')});
  }
  async function showDemo() {
    const toggle = btn('Сценарии демо');
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
  }
  async function scenario(id) {
    await showDemo();
    await demo.getByLabel('Условия заказа').selectOption(id);
    await entry.waitFor();
  }
  async function pick(term) {
    await entry.click();
    await btn('выбрать друга').click();
    await page.locator('.picker-row').first().click();
    await page.getByRole('radio',{name:term,exact:true}).check();
  }
  async function demoBalance(balance) {
    await showDemo();
    await demo.getByLabel('Демо-баланс').selectOption(String(balance));
    await btn('Свернуть сценарии').click();
  }
  async function settled() {
    await heading('подарок отправлен').waitFor();
    assert.equal((await order()).charges,1);
  }

  await page.goto(map);
  await entry.waitFor();
  if (shared) {
    assert.equal(await demo.count(),0);
    assert.equal(await btn('Сценарии демо').count(),0);
  } else await scenario('low');

  await pick('3 месяца');
  await checkout();
  await heading('Не хватает блинкоинов',sheet).waitFor();
  assert.equal(await fallback.getAttribute('href'),'blink:///market/coins');
  assert.equal(await confirm.count(),0);
  const id = (await order()).id;
  assert.equal((await order()).charges,0);
  await shot('low');
  await close.click();
  assert.equal(await page.getByRole('radio',{name:'3 месяца',exact:true}).isChecked(),true);
  assert.match(await phone.locator('.plan-recipient').innerText(), /@sonya\.lis/);
  await checkout();
  await sheet.waitFor();
  await sheet.press('Escape');
  assert.equal(await page.getByRole('radio',{name:'3 месяца',exact:true}).isChecked(),true);
  await checkout();
  await sheet.waitFor();
  assert.equal((await order()).id,id);
  await sheet.getByRole('link',{name:'условия дарения'}).click();
  await heading('условия дарения').waitFor();
  await btn('Назад').click();
  await sheet.waitFor();
  assert.equal((await order()).id,id);
  await page.reload();
  await sheet.waitFor();
  assert.equal((await order()).id,id);

  // The browser test denies the external launch after recording the URL from the actual link click.
  await page.evaluate(() => {
    document.addEventListener('click',event => {
      const link = event.target.closest('a[href^="blink:"]');
      if (link) {
        window.outgoingBlinkURL = link.href;
        event.preventDefault();
      }
    });
  });
  await fallback.click();
  assert.equal(await page.evaluate(()=>window.outgoingBlinkURL),'blink:///market/coins');
  await sheet.getByText('Если Блинк не открылся', {exact:false}).waitFor();
  assert.equal((await order()).status,'unpaid');
  assert.equal((await read()).balance,10);
  await shot('launch-denied');
  await fallback.click();
  assert.equal((await order()).charges,0);

  // Reopen the gift from the map as a fresh WebView would. Simulate only an updated balance.
  await page.goto(map);
  if (shared) {
    await page.evaluate(key => {
      const state=JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key,JSON.stringify({...state,balance:65}));
    },key);
  } else await demoBalance(65);
  await entry.click();
  await heading('Подтверди оплату',sheet).waitFor();
  assert.equal((await order()).id,id);
  assert.equal((await order()).status,'unpaid');
  assert.equal((await order()).charges,0);
  assert.equal(await sheet.locator('.market-balance').innerText(),'65');
  assert.equal(await sheet.locator('.coin-sheet-order').getByText('Blink VIP · 3 месяца',{exact:true}).count(),1);
  await shot('exact-return');
  await confirm.evaluate(button=>{button.click();button.click();});
  await settled();
  assert.equal((await read()).balance,0);
  assert.equal((await order()).attempts,1);
  await shot('sent');
  checks.push(`${prefix}: недостаток, закрытие, повтор, условия, reload, URL и отказ, повторный вход, ровно цена, двойное подтверждение`);

  if (!shared) {
    await scenario('coins');
    await pick('3 месяца');
    await checkout();
    await heading('Подтверди оплату',sheet).waitFor();
    assert.equal(await sheet.locator('.market-balance').innerText(),'240');
    await shot('enough');
    await close.click();
    await checkout();
    await confirm.click();
    await settled();
    assert.equal((await read()).balance,175);
    await scenario('coinFailure');
    await pick('3 месяца');
    await checkout();
    await confirm.click();
    await sheet.getByRole('alert').waitFor();
    assert.equal((await read()).balance,240);
    assert.equal((await order()).charges,0);
    await shot('payment-failed');
    await page.reload();
    await sheet.getByRole('alert').waitFor();
    await btn('попробовать ещё раз',sheet).click();
    await settled();
    assert.equal((await order()).attempts,2);
    assert.equal((await read()).balance,175);
    await scenario('rub');
    await pick('12 месяцев');
    await checkout();
    await heading('оплата подарка').waitFor();
    assert.match(await phone.locator('.cloud-total').innerText(), /1\s*499\s*₽/);
    assert.equal(await sheet.count(),0);
    await shot('cloudpayments-12-months');
    await btn('Назад').click();
    assert.equal(await page.getByRole('radio',{name:'12 месяцев',exact:true}).isChecked(),true);
    checks.push(`${prefix}: достаток, ошибка и повтор после reload, 12 месяцев CloudPayments, возврат к сроку`);
  } else {
    await page.goto(url + '?view=share#/map');
    await pick('12 месяцев');
    assert.equal(await demo.count(),0);
    await checkout();
    await heading('оплата подарка').waitFor();
    assert.match(await phone.locator('.cloud-total').innerText(), /1\s*499\s*₽/);
    await shot('cloudpayments-default');
    checks.push(`${prefix}: ссылка для коллег по умолчанию, 12 месяцев CloudPayments`);
  }
  assert.deepEqual(errors,[]);
  await context.close();
}

try {
  const response=await fetch(new URL('version.json',url));
  assert.equal(response.ok,true);
  const version=await response.json();
  if (process.env.BLINK_TEST_COMMIT) assert.equal(version.commit,process.env.BLINK_TEST_COMMIT);
  for (const [width,height] of [[390,844],[360,780]]) {
    for (const shared of [false,true]) await run(width,height,shared);
  }
  if (out) await writeFile(join(out,'checks.json'),JSON.stringify({version,checks},null,2)+'\n');
  console.log(version.commit,checks.join('\n'));
} finally { await browser.close(); }
