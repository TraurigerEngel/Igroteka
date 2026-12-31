const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge'});
 const page=await browser.newPage({viewport:{width:1040,height:820}});
 page.setDefaultTimeout(5000);
 page.on('pageerror',e=>console.log('Page error',e.message));
 try{
 await page.addInitScript(()=>{window.__TAURI__={core:{invoke:async cmd=>cmd==='library_state'?{games:'[]',entries:'[]',trash:'[]',state:JSON.stringify({items:[],favorites:[],trash:[]}),revision:0,ui:JSON.stringify({sort:'game-asc',search:'',mediaCategory:'Все'})}:cmd==='prepare_viewport'?1920:{ok:true}}}});
 await page.goto(require('node:url').pathToFileURL(require('node:path').resolve('app/index.html')).href);
 await page.waitForTimeout(650);
 await page.waitForFunction(()=>typeof refreshDuplicateSet==="function");
 const message=page.locator('#emptyResults');
 const check=async expected=>{
   await message.waitFor({state:'visible'});
   await page.waitForFunction(value=>document.getElementById('emptyResults').textContent.includes(value),expected);
   assert.equal(await page.locator('#tableWrap:visible,#gameGrid:visible,#pagination button:visible').count(),0);
   assert.equal(await message.evaluate(el=>el.scrollWidth<=el.clientWidth),true);
 };
 const sample=async size=>page.evaluate(size=>{
   games=Array.from({length:size},(_,i)=>({id:i+1,game:'Игра '+i,rating:'Понравилось',favorite:false,extra_json:JSON.stringify({igModes:['solo']})}));
   filteredCache=sortedRowsCache=null;refreshDuplicateSet();render();
 },size);
 for(const view of ['table','cards']){
   await page.click('[data-view="'+view+'"]');
   await sample(0);
   await check('Нажми «+», чтобы добавить игру');
   await page.screenshot({path:'forms/empty-'+view+'.png'});
   await sample(30);
   const visible=view==='table'?'#tableWrap':'#gameGrid';
   await page.waitForSelector(visible);
   await page.click('[data-filter-favorite]');
   await check('В разделе «Избранное» пока нет игр');
   await page.click('[data-filter-all]');
   await page.waitForSelector(visible);
   await page.click('[data-filter-rating="Прохожу"]');
   await check('В разделе «Прохожу» пока нет игр');
   await page.fill('#search','Игра');
   await check('Нет игр в разделе «Прохожу» с выбранными условиями');
   await page.fill('#search','');
   await check('В разделе «Прохожу» пока нет игр');
   await page.click('[data-filter-all]');
   await page.click('[data-mode="coop"]');
   await check('По выбранным условиям ничего не найдено');
   await page.click('[data-filter-rating="Понравилось"]');
   await check('Нет игр в разделе «Понравилось» с выбранными условиями');
   await page.setViewportSize({width:780,height:740});
   await check('Сбрось фильтры');
   await page.screenshot({path:'forms/filtered-'+view+'.png'});
   await page.setViewportSize({width:1040,height:820});
   await page.click('#reset');
   await page.waitForSelector(visible);
   await page.fill('#search','Нет такой игры');
   await check('По выбранным условиям ничего не найдено');
   await page.click('#searchClear');
   await page.waitForSelector(visible);
   assert.equal(await message.isVisible(),false);
   assert.equal(await page.locator('.pageCurrent').innerText(),'1');
   await page.waitForTimeout(700);
 }
 console.log('Empty collection and filtered results passed');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
