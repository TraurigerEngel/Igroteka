if(search){
  search.addEventListener("input",()=>{
    currentPage=1;
    render();
    scheduleSaveUI();
  });
}
function readTrash(){
  if(trashCache!==null)return trashCache;
  try{
    const raw=db.getTrashSync();
    const arr=JSON.parse(raw);
    trashCache=Array.isArray(arr)?arr:[];
    persistedTrashJSON=raw||JSON.stringify(trashCache);
    return trashCache;
  }catch(e){
    trashCache=[];
    return trashCache;
  }
}
function applyDatabaseState(state){
  if(!state || typeof state!=='object')throw new Error('База данных вернула некорректное состояние.');
  const nextGames=JSON.parse(String(state.games??'[]'));
  const nextTrash=JSON.parse(String(state.trash??'[]'));
  if(!Array.isArray(nextGames)||!Array.isArray(nextTrash))throw new Error('База данных вернула некорректные данные.');
  games=migrateGameStatuses(nextGames.map(item=>({...item})));
  gamesDirty=false;
  persistedGamesJSON=String(state.games??'[]');
  trashCache=nextTrash;
  persistedTrashJSON=String(state.trash??'[]');
  filteredCache=null;sortedRowsCache=null;
}

let trashIndicatorHydrating=true;
let trashCount=null;
let trashTimer=null;
let trashEvents=null;
let trashBusy=false;
const TRASH_PHASE_MS=1040;
const TRASH_BUTTON_FADE_MS=980;

function resetTrashMotion(btn){
  clearTimeout(trashTimer);
  trashEvents?.abort();
  trashEvents=null;
  btn.classList.remove('trash-transition-in','trash-transition-out','trash-dot-enter','trash-dot-exit','trash-fade-out');
}
function animateTrashDeactivation(){
  const btn=$("trashData");
  resetTrashMotion(btn);
  btn.classList.add('has-items','trash-transition-out','trash-dot-exit');
  const controller=trashEvents=new AbortController();
  const options={signal:controller.signal};
  function finish(){
    if(controller.signal.aborted || readTrash().length)return;
    resetTrashMotion(btn);
    btn.classList.remove('has-items');
    btn.disabled=true;
  }
  function fade(){
    if(controller.signal.aborted || btn.classList.contains('trash-fade-out'))return;
    clearTimeout(trashTimer);
    btn.classList.remove('trash-dot-exit');
    btn.classList.add('trash-fade-out');
    btn.addEventListener('transitionend',e=>{
      if(e.target===btn && e.propertyName==='opacity' && !e.pseudoElement)finish();
    },options);
    trashTimer=setTimeout(finish,TRASH_BUTTON_FADE_MS+120);
  }
  btn.addEventListener('animationend',e=>{
    if(e.animationName==='trashDotAppearV849' && e.target===btn.querySelector('.trash-button-icon'))fade();
  },options);
  trashTimer=setTimeout(fade,TRASH_PHASE_MS+120);
}
function animateTrashActivation(){
  const btn=$("trashData");
  resetTrashMotion(btn);
  btn.classList.add('has-items','trash-transition-in');
  trashTimer=setTimeout(()=>{
    btn.classList.remove('trash-transition-in');
    btn.classList.add('trash-dot-enter');
    trashTimer=setTimeout(()=>resetTrashMotion(btn),TRASH_PHASE_MS);
  },TRASH_PHASE_MS);
}
function updateTrashIndicator(){
  const btn=$("trashData");if(!btn)return;
  const count=readTrash().length;
  const previous=trashCount;
  trashCount=count;
  btn.setAttribute('aria-label',count?`Корзина, игр: ${count}`:'Корзина пуста');
  btn.setAttribute('aria-disabled',String(!count));
  btn.removeAttribute('title');
  if(trashIndicatorHydrating || previous===null){
    resetTrashMotion(btn);
    btn.classList.toggle('has-items',count>0);
    btn.disabled=!count;
  }else if(count){
    btn.disabled=false;
    if(!previous)animateTrashActivation();
  }else if(previous){
    animateTrashDeactivation();
  }
}
function renderTrash(){
  const box=$("trashList");if(!box)return;
  const arr=readTrash();
  updateTrashIndicator();
  if(!arr.length){box.innerHTML='<div class="trash-empty">Корзина пуста.</div>';return}
  box.innerHTML=arr.map(item=>{
    const meta=item.favorite?"Избранное":(item.rating||"Запланировано");
    const id=Number(item.id);
    const metaClass=clsForRating(meta);
    return `<div class="trash-item ${metaClass}"><div class="trash-info"><div class="trash-name">${esc(item.game||"Без названия")}</div><div class="trash-meta ${metaClass}">${esc(meta)}${modeSuffix(item)}</div></div><div class="trash-actions"><button type="button" data-restore-trash="${Number.isInteger(id)?id:""}">Восстановить</button><button type="button" class="danger" data-delete-trash="${Number.isInteger(id)?id:""}">Удалить навсегда</button></div></div>`;
  }).join("");
}
$("trashData").onclick=openTrash;

$("trashList").addEventListener("click",e=>{
  const restore=e.target.closest("[data-restore-trash]");
  if(restore){
    e.preventDefault();
    restoreFromTrash(restore.dataset.restoreTrash);
    return;
  }
  const remove=e.target.closest("[data-delete-trash]");
  if(remove){
    e.preventDefault();
    permanentlyDeleteFromTrash(remove.dataset.deleteTrash);
  }
});
$("emptyTrash").onclick=emptyTrash;
$("closeTrash").onclick=closeTrash;
$("closeTrash2").onclick=closeTrash;

function openTrash(){
  if(trashBusy || !readTrash().length)return;
  renderTrash();
  trashModalController?.open();
}
function closeTrash(){
  trashModalController?.close();
}
async function confirmLibraryAction(options){
  const backdrop=$("confirmModal");
  backdrop?.classList.add("trash-action-smooth-close");
  // Escape cancels only the top dialog, including during its closing animation.
  const cancelOnEscape=event=>{
    if(event.key!=="Escape")return;
    event.preventDefault();
    event.stopImmediatePropagation();
    backdrop?._confirmFinish?.();
  };
  window.addEventListener("keydown",cancelOnEscape,true);
  try{
    const decision=openConfirmDialog(options);
    requestAnimationFrame(()=>{
      if(backdrop?._confirmFinish)$("cancelConfirm")?.focus({preventScroll:true});
    });
    return await decision;
  }finally{
    window.removeEventListener("keydown",cancelOnEscape,true);
    backdrop?.classList.remove("trash-action-smooth-close");
  }
}

function closeTrashAfterDestructiveAction(){
  const backdrop=$("trashModal");
  if(!backdrop||(!backdrop.classList.contains("open")&&!backdrop.classList.contains("closing")))return Promise.resolve();
  backdrop.classList.add("trash-action-smooth-close");
  trashModalController?.close();
  if(!backdrop.classList.contains("open")&&!backdrop.classList.contains("closing")){
    backdrop.classList.remove("trash-action-smooth-close");
    return Promise.resolve();
  }
  return new Promise(resolve=>{
    let completed=false;
    const complete=()=>{
      if(completed)return;
      if(backdrop.classList.contains("open")||backdrop.classList.contains("closing"))return;
      completed=true;
      observer.disconnect();
      clearTimeout(fallback);
      backdrop.classList.remove("trash-action-smooth-close");
      resolve();
    };
    const observer=new MutationObserver(complete);
    observer.observe(backdrop,{attributes:true,attributeFilter:["class"]});
    const fallback=setTimeout(()=>{
      if(completed)return;
      completed=true;
      observer.disconnect();
      backdrop.classList.remove("trash-action-smooth-close");
      resolve();
    },340);
  });
}

function findTrashItemById(id){
  const numericId=Number(id);
  return readTrash().find(item=>Number(item.id)===numericId)||null;
}

async function restoreFromTrash(id,{inline=false}={}){
  if(trashBusy)return false;
  trashBusy=true;
  try {
    const trashId=Number(id);
    const item=findTrashItemById(trashId);
    if(!item)return;
    try{
      if(games.some(g=>duplicateKey(g)===duplicateKey(item)))throw new Error("Эта игра уже есть в коллекции.");
      const result=await db.restoreTrash(trashId);
      if(!result?.ok)throw new Error(result?.error||"Не удалось восстановить игру.");
      applyDatabaseState({games:result.games,trash:result.trash});
      refreshDuplicateSet();currentPage=1;render();
      if(!inline&&!readTrash().length)await closeTrashAfterDestructiveAction();
      renderTrash();
      toastMsg(`«${item.game}» восстановлена`);
      return true;
    }catch(e){
      console.error("Не удалось восстановить игру:",e);
      if(!inline)toastMsg(String(e?.message||"Не удалось восстановить игру"),"error");
      return false;
    }
  }finally{trashBusy=false;}
}

async function permanentlyDeleteFromTrash(id){
  if(trashBusy)return false;
  trashBusy=true;
  try {
    const trashId=Number(id);
    const item=findTrashItemById(trashId);
    if(!item)return;
    if(!await confirmLibraryAction({title:"Удалить игру навсегда?",subtitle:"Восстановление будет невозможно",message:`«${item.game}» будет окончательно удалена из корзины. Это действие нельзя отменить.`,confirmLabel:"Удалить навсегда",danger:true}))return;
    try{
      const result=await db.permanentlyDeleteTrash(trashId);
      if(!result?.ok)throw new Error(result?.error||"Не удалось удалить игру из корзины.");
      applyDatabaseState({games:result.games,trash:result.trash});
      await closeTrashAfterDestructiveAction();
      renderTrash();
      toastMsg(`«${item.game}» окончательно удалена`,"success");
    }catch(e){
      console.error("Не удалось окончательно удалить игру:",e);
      toastMsg(String(e?.message||"Не удалось удалить игру из корзины"),"error");
    }
  }finally{trashBusy=false;}
}

async function emptyTrash(){
  if(trashBusy)return false;
  trashBusy=true;
  try {
    const arr=readTrash();if(!arr.length)return;
    if(!await confirmLibraryAction({title:"Очистить корзину?",subtitle:"Все игры будут удалены навсегда",message:`Будет окончательно удалено игр: ${arr.length}. Это действие нельзя отменить.`,confirmLabel:"Очистить",danger:true}))return;
    try{
      const result=await db.emptyTrash();
      if(!result?.ok)throw new Error(result?.error||"Не удалось очистить корзину.");
      applyDatabaseState({games:result.games,trash:result.trash});
      await closeTrashAfterDestructiveAction();
      renderTrash();
      toastMsg("Корзина очищена");
    }catch(e){
      console.error("Не удалось очистить корзину:",e);
      toastMsg(String(e?.message||"Не удалось очистить корзину"),"error");
    }
  }finally{trashBusy=false;}
}

async function deleteGameAtIndex(i){
  if(trashBusy)return false;
  trashBusy=true;
  try {
    if(!Number.isInteger(i)||!games[i])return false;
    const removed={...games[i]};
    const gameId=Number(removed.id);
    if(!Number.isInteger(gameId)||gameId<=0){
      toastMsg("Не удалось определить игру для удаления","error");
      return false;
    }
    try{
      const result=await db.moveGameToTrash(gameId);
      if(!result?.ok)throw new Error(result?.error||"Не удалось переместить игру в корзину.");
      applyDatabaseState({games:result.games,trash:result.trash});
      refreshDuplicateSet();currentPage=1;render();renderTrash();
      toastMsg(`«${removed.game}» удалена`);
      return true;
    }catch(e){
      console.error("Не удалось удалить игру:",e);
      toastMsg(String(e?.message||"Не удалось удалить игру. Игра не удалена"),"error");
      return false;
    }
  }finally{trashBusy=false;}
}

document.addEventListener("click",async e=>{
  if(e.target.dataset.fav!==undefined){
    if(!modesEditable||e.target.disabled)return;
    const i=+e.target.dataset.fav;
    if(games[i]){
      const next=!games[i].favorite;
      if(next && games[i].rating!=="Понравилось"){
        return;
      }else{
        const beforeFavorite=games[i].favorite;
        const beforeRating=games[i].rating;
        const beforeModified=games[i].lastModified;
        games[i].favorite=next;
        games[i].rating=next?"Избранное":"Понравилось";
        gamesDirty=true;
        games[i].lastModified=new Date().toISOString();
        games[i].lastModifiedReason=next?"Добавлено в избранное":"Убрано из избранного";
        if(!(await save())){games[i].favorite=beforeFavorite;games[i].rating=beforeRating;games[i].lastModified=beforeModified;gamesDirty=true;return;}
        render();
      }
    }
    return;
  }
});

$("add").onclick=openModal;
$("addGameRow").onclick=addEntryRow;
$("cancelAdd").onclick=closeModal;
$("closeAdd").onclick=closeModal;
$("saveAdd").onclick=addGame;
$("modal").addEventListener("click",e=>{
  if(e.target===$("modal"))closeModal();
});



