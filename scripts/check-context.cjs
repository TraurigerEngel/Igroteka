const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge'});
 const page=await browser.newPage({viewport:{width:1040,height:820}});
 page.setDefaultTimeout(5000);
 page.on('pageerror',e=>console.log('Page error',e.message));
 try{
 await page.addInitScript(()=>{window.__TAURI__={core:{invoke:async cmd=>cmd==='library_state'?{games:'[]',entries:'[]',trash:'[]',state:JSON.stringify({items:[],favorites:[],trash:[]}),revision:0,ui:JSON.stringify({sort:'score-asc',search:'',mediaCategory:'Все'})}:cmd==='prepare_viewport'?1920:{ok:true}}}});
 await page.goto(require('node:url').pathToFileURL(require('node:path').resolve('app/index.html')).href);
 await page.waitForTimeout(650);
 await page.waitForFunction(()=>typeof refreshDuplicateSet==="function");
 const ig=await page.evaluate(()=>!!document.getElementById('gameEntries'));
 const cards=ig?'[data-view="cards"]':'[data-kinoteka-view="cards"]';
 const table=cards.replace('cards','table');
 await page.evaluate(ig=>{
   games=[{id:11,game:'Контекст',year:2020,category:'Фильмы',rating:'Понравилось',favorite:false,score10:10,extra_json:JSON.stringify({igScore10:10})}];
   window.removed=[];window.copied=[];
   const remove=async index=>{removed.push(games[index].id);return false};
   if(ig){copyGameNameFromRow=row=>copied.push(row.querySelector('.game-name').value);deleteGameAtIndex=remove;copyCardTitle=g=>copied.push(g.game)}
   else{copyEntryNameFromRow=row=>copied.push(row.querySelector('.entry-name').value);deleteEntryAtIndex=remove;copyCardNameYear=g=>copied.push(cardCopyLabel(g))}
   filteredCache=sortedRowsCache=null;refreshDuplicateSet();render();
 },ig);
 const menu='.library-context-menu';
 for(const view of [table,cards]){
   await page.click(view);
   const item=page.locator(view===table?'#tbody tr':ig?'.ig-card':'.kinoteka-film-card').first();
   if(view===table){
     if(ig){
       await page.setViewportSize({width:1920,height:1080});
       await page.evaluate(()=>{
         games[0].extra_json=JSON.stringify({igScore10:10,igModes:['solo','coop','multiplayer']});
         games.push(...[['solo'],['coop','multiplayer'],[]].map((igModes,j)=>({id:12+j,game:'Я '+j,rating:['Не понравилось','Нормально','Запланировано'][j],extra_json:JSON.stringify({igModes})})));
         filteredCache=sortedRowsCache=null;refreshDuplicateSet();render();
       });
       const subject=page.locator('#tbody tr[data-entry-id="11"]');
       const pencil=subject.locator('.edit-game');
       assert.equal(await pencil.isVisible(),false);
       const positions=()=>subject.evaluate(row=>['.game-name','[data-tag=solo]','.rating-dot-left','.favorite-btn'].map(sel=>row.querySelector(sel).getBoundingClientRect().x));
       const before=await positions();
       await page.click('#modeEdit');
       assert.deepEqual(await positions(),before);
       await page.screenshot({path:'forms/table-edit.png'});
       await subject.locator('[data-tag=coop]').click();
       assert.equal(await page.evaluate(()=>copied.length),0);
       await pencil.click();
       await page.waitForSelector('#modePicker[open]');
       await page.keyboard.press('Escape');
       await page.click('#modeEdit');
       assert.equal(await pencil.isVisible(),false);
       await page.evaluate(()=>{games=games.filter(g=>g.id===11);filteredCache=sortedRowsCache=null;refreshDuplicateSet();render()});
       await page.setViewportSize({width:1040,height:820});
     }
     await item.locator(ig?'.game-name':'.entry-name').click();
     assert.deepEqual(await page.evaluate(()=>copied.splice(0)),['Контекст']);
     assert.equal(await item.locator('.title-score').innerText(),'10');
     const checkScore=async value=>{
       await page.evaluate(value=>{
         games[0].score10=value;games[0].extra_json=JSON.stringify({igScore10:value});
         filteredCache=sortedRowsCache=null;render();
       },value);
       return item.evaluate(row=>{
         const cell=row.querySelector('td.title'),score=cell.querySelector('.title-score');
         return [score.textContent,getComputedStyle(cell,'::after').display==='none',
           row.querySelector('input').getBoundingClientRect().left,row.querySelector('.rating-dot-right').getBoundingClientRect().left];
       });
     };
     const ten=await checkScore(10);
     assert.deepEqual(ten.slice(0,2),['10',true]);
     assert.deepEqual(await checkScore(null),['',false,...ten.slice(2)]);
     assert.deepEqual(await checkScore(4),['4',true,...ten.slice(2)]);
     await checkScore(10);
     await page.screenshot({path:'forms/table-score.png'});
     await item.click({button:'right'});
     assert.equal(await page.locator(menu).count(),0);
     await page.waitForFunction(()=>removed.length>0);
     assert.deepEqual(await page.evaluate(()=>removed.splice(0)),[11]);
     continue;
   }
   await item.click({button:'right'});
   await page.waitForSelector(menu);
   await page.waitForTimeout(740);
   assert.deepEqual(await page.evaluate(()=>removed),[]);
   await page.screenshot({path:'forms/'+(view===table?'table-menu':'card-menu')+'.png'});
   await page.keyboard.press('ArrowDown');
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.cardContextAction),'trash');
   await page.keyboard.press('Escape');
   assert.equal(await page.locator(menu).count(),0);
   await item.focus();await page.keyboard.press('Shift+F10');
   await page.waitForSelector(menu);
   await page.keyboard.press('Enter');
   assert.equal(await page.evaluate(()=>copied.at(-1)),ig?'Контекст':'Контекст (2020)');
   await item.click({button:'right'});
   await page.click(menu+' .danger');
   await page.click('#cancelConfirm');await page.waitForTimeout(460);
   assert.deepEqual(await page.evaluate(()=>removed),[]);
   await item.click({button:'right'});await page.click(menu+' .danger');
   await page.click('#confirmAction');await page.waitForTimeout(1350);
   assert.deepEqual(await page.evaluate(()=>removed.splice(0)),[11]);
 }
 console.log('Context menu checks passed');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
