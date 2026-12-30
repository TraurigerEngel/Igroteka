function hasResettableState(){
  return Boolean(gameMode!=="all"||search.value.trim()||quickFilter||sort.value!=="game-asc"||currentPage!==1);
}
function hasResetAnimation(){
  const resetButton=$("reset");
  return Boolean(resetButton&&(resetButton.classList.contains("reset-press")||resetButton.classList.contains("reset-fade-out")));
}
function updateResetButtonState(){
  const resetButton=$("reset");
  if(!resetButton)return;
  const active=hasResettableState();
  const animating=resetAnimationRunning || hasResetAnimation();
  const enabled=active || animating;
  resetButton.disabled=!enabled;
  resetButton.setAttribute("aria-disabled",String(!enabled));
  
}
let resetAnimationRunning=false;
let resetAnimationTimer=null;
const RESET_BUTTON_FADE_MS=780;
function finishResetButtonAnimation(){
  const resetButton=$("reset");
  if(resetAnimationTimer){window.clearTimeout(resetAnimationTimer);resetAnimationTimer=null;}
  if(!resetButton){resetAnimationRunning=false;return;}
  resetButton.classList.remove("reset-press","reset-fade-out");
  resetAnimationRunning=false;
  updateResetButtonState();
}
function startResetButtonFade(){
  const resetButton=$("reset");
  if(!resetButton || !resetAnimationRunning || !resetButton.classList.contains("reset-press"))return;
  if(resetAnimationTimer){window.clearTimeout(resetAnimationTimer);resetAnimationTimer=null;}

  // Mirror the proven Trash deactivation handoff: release the press state,
  // commit the active resting frame, then transition to the exact disabled frame.
  resetButton.classList.remove("reset-press","reset-fade-out");
  void resetButton.offsetWidth;
  resetButton.classList.add("reset-fade-out");

  const onEnd=(e)=>{
    if(e.target!==resetButton)return;
    if(e.propertyName!=="opacity" || e.pseudoElement || e.elapsedTime<0.70)return;
    resetButton.removeEventListener("transitionend",onEnd);
    finishResetButtonAnimation();
  };
  resetButton.addEventListener("transitionend",onEnd);
  resetAnimationTimer=window.setTimeout(()=>{
    resetButton.removeEventListener("transitionend",onEnd);
    if(resetAnimationRunning&&resetButton.classList.contains("reset-fade-out"))finishResetButtonAnimation();
  },RESET_BUTTON_FADE_MS+180);
}
function playResetButtonAnimation(){
  const resetButton=$("reset");
  if(!resetButton || resetAnimationRunning || !hasResettableState())return false;
  resetAnimationRunning=true;
  resetButton.disabled=false;
  resetButton.setAttribute("aria-disabled","false");
  resetButton.classList.remove("reset-press");
  void resetButton.offsetWidth;
  resetButton.classList.add("reset-press");
  // No animationend is dispatched when CSS motion is suppressed or cancelled.
  resetAnimationTimer=window.setTimeout(()=>{
    if(resetAnimationRunning && resetButton.classList.contains("reset-press")){
      startResetButtonFade();
    }
  },1000);
  return true;
}
const resetButton=$("reset");
if(resetButton){
  resetButton.addEventListener("animationend",e=>{
    if(resetAnimationRunning&&resetButton.classList.contains("reset-press")&&e.target===resetButton&&e.animationName==="resetFilterButtonV832"){
      startResetButtonFade();
    }
  });
}

resetButton.onclick=()=>{
  if(resetAnimationRunning)return;
  if(!playResetButtonAnimation())return;
  search.value="";
  quickFilter="";
  gameMode="all";
  currentPage=1;
  sort.value="game-asc";
  sort.dispatchEvent(new Event("change",{bubbles:true}));
  saveUI();
  render();
};

document.addEventListener("keydown",e=>{
  const target=e.target;
  const editing=target&&(target.tagName==="INPUT"||target.tagName==="TEXTAREA"||target.tagName==="SELECT"||target.isContentEditable);
  if(e.ctrlKey&&!e.altKey&&!e.metaKey&&e.code==="KeyZ"){
    if(editing||e.repeat||e.shiftKey||e.defaultPrevented)return;
    const resetButton=$("reset");
    if(resetButton&&!resetButton.disabled){e.preventDefault();e.stopPropagation();resetButton.click();}
    return;
  }
if(e.key==="Escape"){if($("trashModal").classList.contains("show"))closeTrash();else if($("modal").classList.contains("show"))closeModal();else if(search.value){search.value="";currentPage=1;saveUI();render();search.focus();}if(!(e.target===search&&search.value)){const active=document.activeElement;if(active&&active!==document.body&&typeof active.blur==="function")active.blur();}requestAnimationFrame(()=>document.activeElement?.blur?.());return;}if((e.code==="Slash"||e.key==="/")&&!editing&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();e.stopPropagation();search.focus();search.select();}});

async function load(){
  loadUI();
  sort.dispatchEvent(new Event('sort-restored'));
  updateResetButtonState();
  let restoredFromDb=null;
  try{
    const raw=db.getGamesSync();
    persistedGamesJSON=raw||"[]";
    const parsedGames=JSON.parse(raw||"[]");
    if(Array.isArray(parsedGames))restoredFromDb=migrateGameStatuses(parsedGames.map(x=>({...x})));
    const trashRaw=db.getTrashSync();
    try{const parsedTrash=JSON.parse(trashRaw||"[]");trashCache=Array.isArray(parsedTrash)?parsedTrash:[];persistedTrashJSON=trashRaw||"[]"}catch(e){trashCache=[];persistedTrashJSON="[]"}
    const uiRaw=db.getUISync();
    if(uiRaw!==null)persistedUIJSON=uiRaw;
  }catch(e){
    console.error("Не удалось прочитать локальную базу Игротеки:",e);
    throw e;
  }
  games=restoredFromDb||[];
  gamesDirty=false;
  refreshDuplicateSet();
  currentPage=1;
  render();
}
window.initializeIgroteka = async () => {
  await load();
  updateTrashIndicator();
  trashIndicatorHydrating=false;
};

/* Igroteka — interaction focus recovery */
(()=>{
  const editable='input:not([disabled]):not([readonly]),textarea:not([disabled]):not([readonly]),select:not([disabled]),[contenteditable="true"]';
  document.addEventListener('pointerdown',e=>{
    const el=e.target.closest?.(editable);
    if(!el)return;
    requestAnimationFrame(()=>{
      if(document.activeElement!==el && !el.disabled && !el.readOnly) el.focus({preventScroll:true});
    });
  },true);
})();
