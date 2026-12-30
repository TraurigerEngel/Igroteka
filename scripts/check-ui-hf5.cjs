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
  const colors=await page.evaluate(()=>{
    const saved=games,view=gameView;
    try{
      gameView='cards';
      games=['Избранное','Понравилось','Нормально','Не понравилось','Прохожу','Запланировано','Избранное'].map((rating,i)=>({game:'Test '+i,rating,favorite:rating==='Избранное',extra_json:JSON.stringify({igScore10:[8,8,6,3,8,8,null][i]})}));
      renderView(games.map((g,i)=>({g,i})));
      return [...grid.children].map(card=>{
        const el=card.querySelector('.ig-score');
        if(!el)return null;
        const css=getComputedStyle(el),ref=document.createElement('span');
        ref.style.color=css.color;ref.style.borderColor='color-mix(in srgb,currentColor 58%,#49434b)';
        card.append(ref);
        return [css.color,css.borderTopColor===getComputedStyle(ref).borderTopColor];
      });
    }finally{games=saved;gameView=view;render()}
  });
  console.log('Score colors',colors);
  assert.deepEqual(colors,[...[ [255,201,77],[255,95,184],[175,169,189],[255,95,109],[169,112,255],[91,140,255] ].map(rgb=>['rgb('+rgb.join(', ')+')',true]),null]);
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
  assert(await page.evaluate(()=>games[0].favorite && !readTrash().length));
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
