const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const axe = require('axe-core');

async function main() {
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN});
  const errors = [];
  const routes = ['/','/about','/guides','/faq','/coverage','/contact','/buyer-checklist',
    '/languages/ar','/markets/in','/markets/ss','/open-data','/business','/product-types','/account'];
  try {
    const page = await browser.newPage({baseURL:'http://127.0.0.1:3000'});
    page.on('pageerror', e=>errors.push(e.message));
    page.setDefaultTimeout(10000);
    for (const width of [320,390,768,1366]) {
      await page.setViewportSize({width,height:850});
      for (const route of routes) {
        const response = await page.goto(route);
        assert.equal(response.status(),200,route);
        const overflow = await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        if (overflow>1) errors.push(route+' overflows by '+overflow+'px at '+width);
        if (width===390) {
          await page.addScriptTag({content:axe.source});
          const failures = await page.evaluate(async()=>{
            const {violations}=await window.axe.run(document,{
              runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},
            });
            return violations.filter(v=>['serious','critical'].includes(v.impact))
              .map(v=>[v.id,v.nodes.slice(0,3).map(n=>n.target)]);
          });
          for(const failure of failures) errors.push(route+' '+JSON.stringify(failure));
        }
      }
    }
    await page.setViewportSize({width:390,height:850});
    await page.goto('/');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('href')),'#main');
    await page.keyboard.press('Enter');
    await page.waitForFunction(()=>document.activeElement.id==='main');
    const planning = page.locator('.ed-links input');
    assert.equal(await planning.count(),3);
    await planning.first().check();
    await page.reload();
    assert.equal(await planning.first().isChecked(),false);
    await page.goto('/buyer-checklist');
    await page.locator('select[name="country"]').selectOption('IN');
    await page.locator('select[name="type"]').selectOption({label:'Hindi oud oil'});
    await page.locator('.choices button').first().click();
    await page.locator('h2').filter({hasText:'Hindi oud oil · India'}).waitFor();
    const box=page.locator('.worksheet input').first();
    await box.focus();
    await page.keyboard.press('Space');
    await page.locator('.worksheet [role=status]').filter({hasText:'1 of'}).waitFor();
    await page.getByRole('button',{name:'Clear marks'}).click();
    assert.equal(await box.isChecked(),false);
    await page.emulateMedia({media:'print'});
    assert.equal(await page.locator('.choices').isVisible(),false);
    assert.equal(await page.locator('.worksheet').isVisible(),true);
    assert.deepEqual(errors,[]);
    console.log('Browser passed 56 layouts, 14 axe scans, keyboard and print checks');
  } finally {
    await browser.close();
  }
}
main().catch(e=>{console.error(e); process.exitCode=1;});
