const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'msedge'});
 try{
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  page.setDefaultTimeout(5800);
  page.on('pageerror',err=>console.log('Page error',err.message));
  await page.addInitScript(()=>{
    const game={id:1,game:'Example',rating:'Понравилось',favorite:false,extra_json:'{}'};
    const movie={name:'Example',category:'Фильмы',year:2024,rating:'Понравилось'};
    const trash=[{...game,id:2,game:'Trash'}];
    window.__TAURI__={core:{invoke:async cmd=>cmd==='library_state'?
      {games:JSON.stringify(Array.from({length:17},(_,i)=>({...game,id:i+1,game:'Example '+String(i).padStart(2,'0'),extra_json:JSON.stringify({igModes:i===7?['solo','coop','multiplayer']:i===16?[]:['solo','coop']})}))),trash:JSON.stringify(trash),state:JSON.stringify({items:[movie],favorites:[],trash}),revision:0,ui:null}:
      cmd==='prepare_viewport'?1920:{ok:true}}};
  });
 await page.goto(require('node:url').pathToFileURL(require('node:path').resolve('app/index.html')).href);
 await page.waitForTimeout(650);
 await page.click('[data-view=cards]',{force:true});
 await page.waitForSelector('.ig-card');
 async function measure(old=false){
 const rows=await page.evaluate(async old=>{
 const grid=document.querySelector('#gameGrid');
 grid.style.gridAutoRows=old?'1fr':'';
 await document.fonts.ready;
 const result={};
 for(const c of grid.children){
 let {y,height}=c.getBoundingClientRect();
 const box=s=>c.querySelector(s).getBoundingClientRect();
 (result[y]??=[]).push([height,box('.ig-card-rating').y,box('.ig-art-wrap').height,box('.ig-card-name').y-y])
 }
 return Object.values(result);
 },old);
 console.log(rows.map(r=>[r.length,...r[0]]));
 for(const row of rows)for(const card of row)assert.equal(card[1],row[0][1]);
 return rows;
 }
 await page.click('[data-mode=coop]');
 const prev=await measure(true),cur=await measure();
 assert.equal(prev[0][0][0]-cur[0][0][0],34);
 assert.deepEqual(prev[1][0].slice(2),cur[1][0].slice(2));
 assert.equal(cur[1][0][0],prev[1][0][0]);
 for(const width of [1440,1040,850,1920]){
 await page.setViewportSize({width,height:1080});
 await page.waitForTimeout(150);
 await measure();
 }
 await page.click('[data-mode=solo]');
 await page.click('#modeEdit');
 await measure();
 await page.click('[data-mode=all]');
 await measure();
 }finally{await browser.close()}
})();
