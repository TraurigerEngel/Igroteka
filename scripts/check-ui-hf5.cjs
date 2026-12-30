const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve('app/index.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try {
 for(const mode of ['reduce','no-preference']){
  const page=await browser.newPage({reducedMotion:mode,viewport:{width:1040,height:820}});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  page.setDefaultTimeout(7500);
  await page.addInitScript(()=>{
    window.__TAURI__={core:{invoke:async(cmd,p)=>{
      if(cmd==='library_state')return JSON.parse(localStorage.state||'null')||{games:JSON.stringify([{id:1,game:'Test',rating:'Понравилось',favorite:true}]),trash:'[]',ui:null};
      if(cmd==='prepare_viewport')return 1920;
      if(cmd==='persist_games_state'){
        if(window.fail)return {ok:false,error:'Synthetic failure'};
        localStorage.state=JSON.stringify(p);
        return {ok:true};
      }
      return {ok:true};
    }}};
  });
  await page.goto(url);
  await page.setViewportSize({width:1920,height:1080});
  await page.waitForSelector('#tbody tr');
  assert.equal(await page.textContent('#totalCount'),'1');
  await page.click('[data-view=cards]');
  const card=page.locator('#gameGrid article').first();
  await card.locator('.ig-art').click();
  assert.equal(await page.locator('#gameGrid .is-selected').count(),1);
  assert.equal(await card.locator('.edit-game').isVisible(),false);
  assert.equal(await card.locator('.ig-star').evaluate(el=>el.inert),true);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#gameGrid .is-selected').count(),0);
  await page.click('#modeEdit');
  await card.locator('.ig-card-rating').click();
  assert.equal(await page.locator('#gameGrid select,#tbody select,dialog[open]').count(),0);
  await card.locator('.ig-cover-action').click();
  await page.waitForSelector('.ig-game-menu');
  await page.keyboard.press('Escape');
  await card.locator('.edit-game').click();
  await page.waitForSelector('#modePicker[open]');
  assert.equal(await page.inputValue('#editScore'),'');
  assert(await page.isChecked('#editFavorite'));
  await page.selectOption('#editScore','6');
  assert.equal(await page.inputValue('#editRating'),'Нормально');
  assert.equal(await page.isVisible('#editFavorite'),false);
  await page.selectOption('#editScore','7');
  assert.equal(await page.inputValue('#editRating'),'Понравилось');
  assert(await page.isVisible('#editFavorite'));
  await page.keyboard.press('Escape');
  await page.waitForSelector('#modePicker',{state:'hidden'});
  assert.equal(await card.locator('.ig-score').count(),0);
  await card.locator('.edit-game').click();
  await page.selectOption('#editScore','10');
  await page.check('#modePicker input[value=solo]');
  await page.check('#modePicker input[value=coop]');
  await page.click('#modePicker [type=submit]');
  await page.waitForSelector('#modePicker',{state:'hidden'});
  assert.equal(await card.locator('.ig-score').textContent(),'10');
  assert.equal(await card.locator('button[data-tag]').count(),0);
  assert.equal(await card.locator('.ig-tag').count(),2);
  assert.equal((await card.locator('.ig-score').boundingBox()).width,29);
  await page.click('#modeEdit');
  await page.click('[data-view=table]');
  await page.fill('#search','test');
  await page.click('#reset');
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('#reset span')).animationName.includes('resetFilterIcon'));
  await page.waitForSelector('#reset:disabled');
  assert.equal(await page.inputValue('#search'),'');
  assert(await page.evaluate(()=>deleteGameAtIndex(0)));
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.trash-button-icon'),'::after').animationName==='trashDotAppearV849');
  await page.reload();
  await page.click('#trashData');
  await page.click('[data-restore-trash]');
  await page.waitForSelector('#trashData:disabled');
  assert(await page.evaluate(()=>games[0].favorite && scoreOf(games[0])===10 && modesOf(games[0]).length===2 && !readTrash().length));
  await page.reload();
  await page.waitForSelector('#tbody tr');
  assert.equal(await page.evaluate(()=>{window.fail=true;return deleteGameAtIndex(0)}),false);
  assert(await page.evaluate(()=>games.length===1 && !readTrash().length));
  await page.evaluate(()=>{window.fail=false;return deleteGameAtIndex(0)});
  await page.click('#trashData');
  await page.click('#emptyTrash');
  await page.click('#cancelConfirm');
  await page.waitForFunction(()=>!trashBusy);
  assert.equal(await page.evaluate(()=>readTrash().length),1);
  await page.click('#emptyTrash');
  await page.click('#confirmAction');
  await page.waitForSelector('#trashData:disabled');
  assert.equal(await page.evaluate(()=>readTrash().length),0);
  assert.deepEqual(errors,[]);
  console.log('Edge HF5 PASS',mode);
  await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
