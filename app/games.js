const ADD_ROW_DEFAULT_RATING="Запланировано";
let addRowUid=0;
function modeChoices(){return modes.map(m=>`<label><input type="checkbox" value="${m}"><span>${modeNames[m]}</span></label>`).join("")}
function addRowTemplate(index){
  const row=document.createElement("div");
  row.dataset.rowUid=String(++addRowUid);
  row.className="game-entry-row entry-panel";
  row.innerHTML=`<label class="wide">Название<input class="game-entry-name" type="text" autocomplete="off" placeholder="Название игры"></label>

<section class="status-row"><label>Статус<select data-igroteka-native-select="1" class="game-entry-rating status-field">${ratingOptionList()}</select></label>
<label>Оценка<select data-igroteka-native-select="1" class="score-field"><option value="">Без оценки</option>${Array.from({length:10},(_,i)=>'<option>'+(i+1)+'</option>').join('')}</select></label>
<label class="entry-star"><input type="checkbox" class="game-entry-favorite-input" aria-label="В избранном"><span></span></label></section>
<div class="wide mode-line">Режимы игры<div class="mode-pills">${modeChoices()}</div></div>
${index>1?'<button type="button" class="game-entry-remove" aria-label="Удалить строку">×</button>':''}
<div class="game-entry-error" aria-live="polite"></div>`;
  const title=row.querySelector(".game-entry-name"),rating=row.querySelector(".status-field");
  const score=row.querySelector(".score-field"),star=row.querySelector(".entry-star input");
  rating.value=ADD_ROW_DEFAULT_RATING;
  title.oninput=()=>validateAddRows(false);
  for(const input of row.querySelectorAll(".mode-pills input"))input.checked=input.value===gameMode;
  function focusRow(){
    row.parentElement?.querySelectorAll(".accent-row").forEach(el=>el.classList.remove("accent-row"));
    row.classList.add("accent-row");
    
  }
  row.addEventListener("focusin",focusRow);
  row.addEventListener("pointerdown",focusRow);
  function sync(){
    star.disabled=rating.value!=="Понравилось";
    if(star.disabled)star.checked=false;
    syncEntryRatingClass(rating);
    row.classList.toggle("is-favorite",star.checked);
    focusRow();
  }
  score.onchange=()=>{
    if(score.value)rating.value=pointStatus(+score.value);
    sync();
  };
  rating.onchange=()=>{
    if(score.value&&!["Запланировано","Прохожу",pointStatus(+score.value)].includes(rating.value))score.value="";
    sync();
  };
  star.onchange=sync;
  row.querySelector(".game-entry-remove")?.addEventListener("click",()=>{
    const fallback=row.previousElementSibling||row.nextElementSibling;
    row.remove();renumberAddRows();validateAddRows(false);
    fallback?.querySelector(".game-entry-name")?.focus();
  });
  sync();
  return row;
}
function syncEntryRatingClass(select){
  select.classList.remove('rating-liked','rating-normal','rating-disliked','rating-in-progress','rating-planned','rating-favorite');
  const cls=clsForRating(select.value);
  if(cls)select.classList.add(cls);
  syncRatingMarker(select);
}

function syncRatingMarker(select){
  const wrap=select?.closest('.rating-center,.game-entry-rating-wrap');
  if(!wrap)return;
  wrap.classList.remove('rating-dot-liked','rating-dot-normal','rating-dot-disliked','rating-dot-in-progress','rating-dot-planned','rating-dot-favorite');
  const cls=clsForRating(select.value);
  if(cls)wrap.classList.add(`rating-dot-${cls.replace('rating-','')}`);
}


function renumberAddRows(){
  const rows=[...document.querySelectorAll('#gameEntries .game-entry-row')];
  $("saveAdd").textContent=rows.length===1?"Добавить игру":"Добавить игры";
  rows.forEach((row,i)=>{
    row.classList.toggle("accent-row",i===rows.length-1);
    row.querySelector(".score-field").setAttribute("aria-label","Оценка "+(i+1));
    const n=i+1;
    const input=row.querySelector('.game-entry-name');
    const rating=row.querySelector('.game-entry-rating');
    const favorite=row.querySelector('.game-entry-favorite-input');
    if(input){input.setAttribute('aria-label',`Название игры ${n}`);}
    if(rating){rating.setAttribute('aria-label','Статус '+n);}
    if(favorite){favorite.setAttribute('aria-label',`Добавить в избранное для игры ${n}`);}
    const remove=row.querySelector('.game-entry-remove');
    if(remove&&i===0)remove.remove();
    if(remove)remove.setAttribute('aria-label',`Удалить строку ${n}`);
  });
}

function getAddRows(){
  return [...document.querySelectorAll('#gameEntries .game-entry-row')].map(row=>({
    row,
    score10:Number(row.querySelector(".score-field").value)||null,
    modes:[...row.querySelectorAll(".mode-pills input:checked")].map(b=>b.value),
    name:row.querySelector('.game-entry-name')?.value.trim()||"",
    rating:row.querySelector('.game-entry-rating')?.value||ADD_ROW_DEFAULT_RATING,
    favorite:Boolean(row.querySelector('.game-entry-favorite-input')?.checked),
    error:row.querySelector('.game-entry-error')
  }));
}

function duplicateKey(item){
  return norm(item.game);
}

function formConflict(key,existing,deleted,seen){
  if(existing.has(key))return {message:"Эта игра уже есть в коллекции."};
  if(seen?.has(key))return {message:"Эта игра уже указана в строке "+seen.get(key)+"."};
  const item=deleted.get(key);
  if(item)return {message:"Эта игра в корзине.",item};
  return null;
}

function showConflict(field,error,conflict,row=null){
  error.replaceChildren();
  error.classList.toggle("show",!!conflict);
  error.classList.toggle("duplicate-warning",!!conflict);
  row?.classList.toggle("has-error",!!conflict);
  if(!conflict){field.removeAttribute("aria-invalid");return;}
  field.setAttribute("aria-invalid","true");
  error.textContent=conflict.message;
  const item=conflict.item;
  if(!item)return;
  const restore=document.createElement("button");
  restore.type="button";
  restore.className="restore-duplicate";
  restore.textContent="Восстановить";
  error.append(document.createTextNode(row?" Сохранятся прежние данные.":" Правки не сохранятся. Исходная запись останется без изменений."),restore);
  restore.onclick=async()=>{
    if(trashBusy||!restore.isConnected)return;
    const container=row?$("modal"):field.closest("form");
    const actual=findTrashItemById(item.id);
    if(!actual||duplicateKey(actual)!==duplicateKey(item)){
      error.textContent="Содержимое корзины изменилось. Повторите проверку.";
      return;
    }
    container.inert=true;
    if(!row)editingMeta=true;
    let ok=false;
    try{
      ok=await restoreFromTrash(item.id,{inline:true});
    }finally{
      if(!row)editingMeta=false;
      container.inert=false;
    }
    if(!ok){
      restore.textContent="Повторить";
      error.firstChild.textContent="Не удалось восстановить. ";
      field.focus();
      return;
    }
    if(!row){cancelGameEditor();return;}
    if(!row.isConnected)return;
    if(getAddRows().length===1){closeModal();return;}
    const next=row.nextElementSibling||row.previousElementSibling;
    row.remove();
    renumberAddRows();
    validateAddRows(false);
    next?.querySelector(".game-entry-name")?.focus();
  };
}

function checkEditedTitle(field,error,previous,next){
  const key=duplicateKey(next);
  let conflict=null;
  if(!key)conflict={message:"Введите название."};
  else if(key!==duplicateKey(previous)){
    const existing=new Set(games.filter(g=>g!==previous).map(duplicateKey));
    const deleted=new Map(readTrash().map(item=>[duplicateKey(item),item]));
    conflict=formConflict(key,existing,deleted);
  }
  showConflict(field,error,conflict);
  if(conflict)field.focus();
  return !conflict;
}

function validateAddRows(showMessages=true){
  const rows=getAddRows();
  const existing=new Set(games.map(g=>gameNorm(g)).filter(Boolean));
  const deleted=new Map(readTrash().map(item=>[duplicateKey(item),item]));
  const seen=new Map();
  let first=null;
  rows.forEach((item,index)=>{
    const field=item.row.querySelector(".game-entry-name");
    const key=norm(item.name);
    const conflict=key?formConflict(key,existing,deleted,seen):
      (showMessages?{message:"Введите название."}:null);
    if(key&&!seen.has(key))seen.set(key,index+1);
    showConflict(field,item.error,conflict,item.row);
    if(conflict&&!first)first=field;
  });
  if(showMessages&&first)first.focus();
  return !first&&rows.length>0;
}

function closeBackdropAnimated(id,afterClose=null){
  const modal=$(id);if(!modal)return;
  clearTimeout(modal._closeTimer);
  modal.classList.remove('closing','show');
  if(typeof afterClose==='function')afterClose();
}

function openModal(){
  const list=$("gameEntries");
  list.innerHTML="";
  list.appendChild(addRowTemplate(1));
  renumberAddRows();
  $("dupBox").className="dup-box";
  $("dupBox").textContent="";
  addGameModalController?.open(document.querySelector("#gameEntries .game-entry-name"));
}

function addEntryRow(){
  const list=$("gameEntries");
  const row=addRowTemplate(list.children.length+1);
  list.appendChild(row);
  renumberAddRows();
  row.querySelector('.game-entry-name')?.focus();
}

function closeModal(){
  if($("modal").inert)return;
  addGameModalController?.close();
}

async function addGame(){
  const rows=getAddRows();
  if(!validateAddRows(true))return;
  const addedItems=rows.map((item,index)=>({
    id:nextProvisionalGameId(index),
    game:item.name,
    extra_json:JSON.stringify({igModes:item.modes,igScore10:item.score10,igAddedAt:new Date().toISOString()}),
    rating:item.favorite?"Избранное":item.rating,
    favorite:item.favorite,
    lastModified:new Date().toISOString(),
    lastModifiedReason:"Добавлена"
  }));
  games.push(...addedItems);
  gamesDirty=true;
  if(!(await save())){
    games.splice(games.length-addedItems.length,addedItems.length);
    gamesDirty=true;
    return;
  }
  refreshDuplicateSet();filteredCache=sortedRowsCache=null; currentPage=1;closeModal();
  render();
  toastMsg(addedItems.length===1?`«${addedItems[0].game}» добавлена.`:`Добавлено игр: ${addedItems.length}.`);
}


function getSortedRows(){
  const sortKey=sort.value;
  if(sortedRowsCache && sortedRowsCache.games===games && sortedRowsCache.sort===sortKey)return sortedRowsCache.rows;
  const rows=games.map((g,i)=>({g,i,name:gameNorm(g)}));
  const byName=(a,b)=>a.name.localeCompare(b.name,'ru')||a.i-b.i;
  const desc=sortKey.endsWith('-desc');
  if(sortKey.startsWith('score-'))for(const row of rows)row.score=points(row.g);
  if(sortKey.startsWith('added-'))for(const row of rows){
    const stamp=Date.parse(gameMeta(row.g).igAddedAt);
    row.stamp=Number.isFinite(stamp)?stamp:0;
    row.sequence=Number(row.g.id)||row.i;
  }
  rows.sort((a,b)=>{
    switch(sortKey){
      case 'game-desc':return -byName(a,b);
      case 'added-desc':case 'added-asc':
        return (desc?-1:1)*(a.stamp-b.stamp||a.sequence-b.sequence||a.i-b.i);
      case 'score-desc':case 'score-asc':
        return Number(!a.score)-Number(!b.score)||(desc?-1:1)*(a.score-b.score)||byName(a,b);
      case 'score-missing':return Number(!!a.score)-Number(!!b.score)||byName(a,b);
      case 'favorite-first':return Number(!!b.g.favorite)-Number(!!a.g.favorite)||byName(a,b);
      case 'poster-missing':return Number(!!coverKey(a.g))-Number(!!coverKey(b.g))||byName(a,b);
      case 'status':return (a.g.favorite?0:ratingOrder[a.g.rating]??99)-(b.g.favorite?0:ratingOrder[b.g.rating]??99)||byName(a,b);
      default:return byName(a,b);
    }
  });
  sortedRowsCache={games,sort:sortKey,rows};
  return rows;
}
sort.addEventListener('change',()=>{
  currentPage=1;filteredCache=null;sortedRowsCache=null;
  saveUI();render();
});
function filtered(){
  const rawSearch=search.value;
  let q,searchWords;
  if(searchQueryCache.raw===rawSearch){
    q=searchQueryCache.q; searchWords=searchQueryCache.words;
  }else{
    q=norm(rawSearch);
    searchWords=q?q.split(/\s+/).filter(Boolean):[];
    searchQueryCache={raw:rawSearch,q,words:searchWords};
  }
  const key=`${q}\u0000${sort.value}\u0000${quickFilter}|${gameMode}`;
  if(filteredCache && filteredCache.games===games && filteredCache.key===key){
    return filteredCache.rows;
  }
  const source=getSortedRows();
  const rows=[];
  for(const row of source){
    const g=row.g;
    const quickOk=!quickFilter || (quickFilter==="favorite" ? Boolean(g.favorite) : g.rating===quickFilter);
    const searchOk=!searchWords.length||searchWords.every(word=>row.name.includes(word));
    if(quickOk && searchOk && inMode(g))rows.push(row);
  }
  filteredCache={games,key,rows};
  return rows;
}
let tableRenderCacheKey="";
let viewAnchor = null;
function firstVisibleIndex(oldSize){
  const rows=filtered();
  const start=(currentPage-1)*oldSize;
  const id=selectedLibraryId();
  if(id!=null){
    const index=rows.findIndex(({g})=>String(g.id)===id);
    if(index>=0)viewAnchor={index,record:rows[index].g};
  }
  if(!viewAnchor || viewAnchor.index<start || viewAnchor.index>=start+oldSize ||
     rows[viewAnchor.index]?.g!==viewAnchor.record){
    viewAnchor={index:start,record:rows[start]?.g};
  }
  return viewAnchor.index;
}
function editPageNumber(button){
  const total=Number(button.dataset.total);
  const input=document.createElement('input');
  input.type='text';
  input.inputMode='numeric';
  input.className='pageJump';
  input.autocomplete='off';
  input.value=String(currentPage);
  input.setAttribute('aria-label','Номер страницы от 1 до '+total);
  const closeEditor=()=>{
    input.removeEventListener('blur',closeEditor);
    if(input.isConnected)input.replaceWith(button);
  };
  input.addEventListener('blur',closeEditor);
  input.addEventListener('input',()=>{
    input.setCustomValidity('');
    input.removeAttribute('aria-invalid');
  });
  input.addEventListener('keydown',e=>{
    if(e.key!=='Enter' && e.key!=='Escape')return;
    e.stopPropagation();
    e.preventDefault();
    if(e.repeat)return;
    if(e.key==='Escape')return closeEditor();
    const value=input.value.trim(), page=Number(value);
    if(!/^\d+$/.test(value)||page<1||page>total){
      input.setAttribute('aria-invalid','true');
      input.setCustomValidity('Введите номер от 1 до '+total);
      input.reportValidity();
      input.select();
      return;
    }
    // Restore the counter without focusing an Enter-activated button.
    closeEditor();
    if(page!==currentPage)goToPage(page);
  });
  button.replaceWith(input);
  input.focus({preventScroll:true});
  input.select();
}

function renderPagination(totalPages){
  if(!pagination)return;
  if(totalPages<=1){
    pagination.innerHTML="";
    return;
  }
  pagination.innerHTML=`<button type="button" class="pageBtn pageFirst" data-page="1" ${currentPage===1?'disabled':''} aria-label="Первая страница" ><span class="pageIcon" aria-hidden="true">${lucideSvg('chevrons-left',{size:18})}</span></button><button type="button" class="pageBtn pagePrev" data-page="${currentPage-1}" ${currentPage===1?'disabled':''} aria-label="Предыдущая страница" ><span class="pageIcon" aria-hidden="true">${lucideSvg('chevron-left',{size:18})}</span></button><button type="button" class="pageIndicator" data-total="${totalPages}" aria-label="Страница ${currentPage} из ${totalPages}. Перейти на страницу" title="Перейти на страницу"><span class="pageCurrent">${currentPage}</span><span class="pageSeparator">/</span><span class="pageTotal">${totalPages}</span></button><button type="button" class="pageBtn pageNext" data-page="${currentPage+1}" ${currentPage===totalPages?'disabled':''} aria-label="Следующая страница" ><span class="pageIcon" aria-hidden="true">${lucideSvg('chevron-right',{size:18})}</span></button><button type="button" class="pageBtn pageLast" data-page="${totalPages}" ${currentPage===totalPages?'disabled':''} aria-label="Последняя страница" ><span class="pageIcon" aria-hidden="true">${lucideSvg('chevrons-right',{size:18})}</span></button>`;
}

// HF5: time-based pagination motion, interrupted by manual navigation.
let pageScrollFrame=null;
function stopPageScroll(event){
  if(event?.key==='Enter' && event.repeat)return;
  if(pageScrollFrame!==null)cancelAnimationFrame(pageScrollFrame);
  pageScrollFrame=null;
}
function scrollPageTo(target){
  stopPageScroll();
  const from=window.scrollY, distance=target-from;
  if(Math.abs(distance)<1)return;
  const start=performance.now();
  function step(now){
    const t=Math.max(0,Math.min(1,(now-start)/260));
    window.scrollTo({top:from+distance*(1-(1-t)**3),behavior:'instant'});
    pageScrollFrame=t<1?requestAnimationFrame(step):null;
  }
  pageScrollFrame=requestAnimationFrame(step);
}
for(const type of ['wheel','touchstart','pointerdown','keydown','resize','blur']){
  window.addEventListener(type,stopPageScroll,{passive:true,capture:true});
}

pagination.addEventListener("click",e=>{
  const counter=e.target.closest(".pageIndicator");
  if(counter)return editPageNumber(counter);
  const btn=e.target.closest(".pageBtn:not([disabled])");
  if(!btn || !pagination.contains(btn))return;
  goToPage(Number(btn.dataset.page));
});
function goToPage(page){
  viewAnchor=null;
  currentPage=page;
  render();
  const searchEl=document.getElementById('search');
  if(searchEl){
    // After pagination, align the search field to the top of the content area,
    // Keep the search field aligned below the fixed title bar after pagination.
    const topInset=Math.max(0,parseFloat(getComputedStyle(document.body).paddingTop)||0);
    const target=Math.max(0,window.scrollY+searchEl.getBoundingClientRect().top-topInset-6);
    scrollPageTo(target);
  }
}

function emptyCollectionMessage(){
  if(!games.length)return "Коллекция пока пуста. Нажми «+», чтобы добавить игру.";
  if(quickFilter){
    const label=quickFilter==="favorite"?"Избранное":quickFilter;
    return search.value.trim()||gameMode!=="all"
      ? `Нет игр в разделе «${label}» с выбранными условиями поиска. Сбрось фильтры, чтобы увидеть коллекцию.`
      : `В разделе «${label}» пока нет игр. Нажми на первый счётчик, чтобы увидеть коллекцию.`;
  }
  return "По выбранным условиям ничего не найдено. Сбрось фильтры, чтобы увидеть коллекцию.";
}

function render(){
  const previousSelection=selectedLibraryId();
  closeCardContextMenu();
  const allRows=filtered();
  const filteredTotal=allRows.length;
  const pageSize=gameView==="cards"?CARD_PAGE_SIZE:PAGE_SIZE;
  const totalPages=Math.max(1,Math.ceil(filteredTotal/pageSize));
  if(currentPage>totalPages)currentPage=totalPages;
  const pageRows=allRows.slice((currentPage-1)*pageSize,currentPage*pageSize);
  if(tableWrap) tableWrap.hidden=gameView==="cards" || pageRows.length===0;
  renderView(pageRows);
  if(emptyResults){
    emptyResults.hidden=pageRows.length!==0;
    if(!pageRows.length){
      const message=emptyCollectionMessage();
      if(emptyResults.textContent!==message)emptyResults.textContent=message;
    }
  }

  const dupKeys=duplicateNameSet;
  let identityKey="",tableKey="";
  for(const {g,i,name} of pageRows){
    identityKey+=(identityKey?"\u0001":"")+`${i}|${name}`;
    tableKey+=(tableKey?"\u0001":"")+`${i}|${name}|${g.rating??""}|${g.favorite?1:0}|${modesOf(g).join(",")}|${points(g)}`;
  }

  const rowClassName=(g,name)=>{
    const rowClasses=[];
    if(dupKeys.has(name))rowClasses.push("dup-row");
    if(g.rating==="Понравилось")rowClasses.push("rating-liked");
    else if(g.rating==="Нормально")rowClasses.push("rating-normal");
    else if(g.rating==="Не понравилось")rowClasses.push("rating-disliked");
    else if(g.rating==="Запланировано")rowClasses.push("rating-planned");
    else if(g.rating==="Прохожу")rowClasses.push("rating-in-progress");
    else if(g.rating==="Избранное")rowClasses.push("rating-favorite");
    if(g.favorite)rowClasses.push("favorite-row");
    return rowClasses.join(" ");
  };

  if(tableKey!==tableRenderCacheKey){
    const previousRows=[...tbody.querySelectorAll("tr")];
    const previousIdentity=previousRows.map(tr=>{
      const input=tr.querySelector(".game-name");
      return input?`${input.dataset.i}|${input.value}`:"";
    }).join("\u0001");

    if(pageRows.length && previousIdentity===identityKey && previousRows.length===pageRows.length){
      pageRows.forEach(({g,i,name},index)=>{
        const tr=previousRows[index];
        tr.dataset.entryId=String(g.id);
        tr.className=rowClassName(g,name);
        const input=tr.querySelector(".game-name");
        if(input){
          input.value=g.game;
          input.removeAttribute("title");
        }
        tr.querySelector(".rating-center").outerHTML=gameStatus(g);
        tr.querySelector(".table-modes").outerHTML=modeControls(i,modesOf(g));
        const fav=tr.querySelector(".favorite-btn");
        if(fav){
          fav.classList.toggle("on",Boolean(g.favorite));
          fav.disabled=!g.favorite&&(g.rating!=="Понравилось"||(points(g)>0&&points(g)<7));
          fav.dataset.fav=String(i);
          fav.removeAttribute("title");
          fav.textContent=g.favorite?"★":"☆";
        }
      });
    }else{
      tbody.innerHTML="";
      if(!pageRows.length){
        tbody.innerHTML='<tr><td colspan="4" class="empty">Ничего не найдено</td></tr>';
      }else{
        const fragment=document.createDocumentFragment();
        for(const {g,i,name} of pageRows){
          const tr=document.createElement("tr");
          tr.dataset.entryId=String(g.id);
          tr.className=rowClassName(g,name);
          tr.innerHTML=`
        <td class="title"><input class="game-name" data-i="${i}" data-k="game" value="${esc(g.game)}" readonly></td>
        <td class="modes-cell">${modeControls(i,modesOf(g))}</td>
        <td class="rating-cell">${gameStatus(g)}</td>
        <td><button type="button" class="favorite-btn ${g.favorite?"on":""}" data-fav="${i}" ${!g.favorite&&(g.rating!=="Понравилось"||(points(g)>0&&points(g)<7))?"disabled":""} aria-label="${g.favorite?"Убрать из избранного":"Добавить в избранное"}">${g.favorite?"★":"☆"}</button></td>`;
          fragment.appendChild(tr);
        }
        tbody.appendChild(fragment);

      }
    }
    tableRenderCacheKey=tableKey;
  }

  const currentSearch=norm(search.value);
  let statCounts=null;
  let statTotal=games.length;
  {
    const words=currentSearch?currentSearch.split(/\s+/).filter(Boolean):[];
    const counts={"Понравилось":0,"Нормально":0,"Не понравилось":0,"Прохожу":0,"Запланировано":0,"Избранное":0,favorite:0};
    statTotal=0;
    for(const g of games){
      if(!inMode(g))continue;
      const name=gameNorm(g);
      if(words.length && !words.every(word=>name.includes(word)))continue;
      const rating=String(g.rating??"").trim();
      if(Object.prototype.hasOwnProperty.call(counts,rating))counts[rating]++;
      if(Boolean(g.favorite))counts.favorite++;
      statTotal++;
    }
    statCounts=counts;
  }
  const nextStatValues={
    total:statTotal,
    liked:statCounts["Понравилось"],
    normal:statCounts["Нормально"],
    disliked:statCounts["Не понравилось"],
    inProgress:statCounts["Прохожу"],
    planned:statCounts["Запланировано"],
    favorite:statCounts.favorite
  };
  for(const key of Object.keys(nextStatValues)){
    const value=nextStatValues[key];
    if(statValuesRenderCache[key]!==value){
      statValues[key].textContent=value;
      statValuesRenderCache[key]=value;
    }
  }

  syncEditLock();
  syncLibrarySelection(previousSelection);
  renderPagination(totalPages);
  if(typeof updateResetButtonState==="function")updateResetButtonState();
  const activeStatKey=quickFilter;
  if(activeStatKey!==statActiveCache){
    const activeFilterColor={
      "":"var(--total)",
      "Прохожу":"var(--progress)",
      "Понравилось":"var(--like)",
      "Нормально":"var(--normal)",
      "Не понравилось":"var(--dislike)",
      "Запланировано":"var(--planned)",
      favorite:"var(--favorite)"
    }[activeStatKey]||"var(--total)";
    document.documentElement.style.setProperty('--active-filter-color',activeFilterColor);
    statCards.forEach(card=>{
      const target=card.dataset.filterAll ? "" : (card.dataset.filterFavorite ? "favorite" : (card.dataset.filterRating || ""));
      card.classList.toggle("active", activeStatKey===target);
    });
    statActiveCache=activeStatKey;
  }
  if(quickStats.classList.contains("stat-init")){
    requestAnimationFrame(()=>quickStats.classList.remove("stat-init"));
  }
}

function triggerRowShine(row){
  if(!row || !tbody.contains(row) || !tableWrap)return;
  tableWrap.querySelectorAll(".row-shine-js-layer").forEach(node=>node.remove());
  const rowRect=row.getBoundingClientRect();
  const wrapRect=tableWrap.getBoundingClientRect();
  const layer=document.createElement("div");
  layer.className="row-shine-js-layer";
  let shineColor="#d7ccdf";
  const ratingSelect=row.querySelector(".game-status");
  if(ratingSelect){
    const computedColor=getComputedStyle(ratingSelect).color;
    if(computedColor)shineColor=computedColor;
  }else if(row.classList.contains("favorite-row")){
    shineColor=getComputedStyle(row).getPropertyValue("--favorite").trim() || "#FFC94D";
  }
  // CSS zoom scales getBoundingClientRect() values, but absolute-positioned
  // children still receive coordinates in the zoomed element's CSS pixels.
  // Convert viewport deltas back to CSS pixels so the shine layer stays
  // exactly inside the clicked row at 50%/other page zoom levels.
  const zoomRaw=getComputedStyle(document.body).zoom;
  const zoom=Number.parseFloat(zoomRaw)>0?Number.parseFloat(zoomRaw):1;
  const left=(rowRect.left-wrapRect.left+tableWrap.scrollLeft)/zoom;
  const top=(rowRect.top-wrapRect.top+tableWrap.scrollTop)/zoom;
  const width=rowRect.width/zoom;
  const height=rowRect.height/zoom;
  const match=shineColor.match(/rgba?\(([^)]+)\)/);
  const rgb=match ? match[1].split(',').slice(0,3).map(x=>x.trim()).join(',') : null;
  const shineGradient=rgb
    ? `linear-gradient(105deg,transparent 0%,transparent 31%,rgba(${rgb},0) 43%,rgba(${rgb},0.82) 50%,rgba(${rgb},0) 57%,transparent 69%,transparent 100%)`
    : `linear-gradient(105deg,transparent 0%,transparent 31%,${shineColor}00 43%,${shineColor}D1 50%,${shineColor}00 57%,transparent 69%,transparent 100%)`;
  // Keep the clipping layer fixed to the exact row bounds. Only the inner beam moves,
  // so the animated light can never paint outside the table row even with body zoom.
  const beam=document.createElement("div");
  beam.className="row-shine-js-beam";
  Object.assign(layer.style,{left:`${left}px`,top:`${top}px`,width:`${width}px`,height:`${height}px`,position:"absolute",pointerEvents:"none",zIndex:"10000",overflow:"hidden",clipPath:"inset(0)",background:"transparent",opacity:"0"});
  Object.assign(beam.style,{position:"absolute",left:"0",top:"0",width:"42%",height:"100%",pointerEvents:"none",background:shineGradient,transform:"translateX(-125%) skewX(-10deg)"});
  layer.appendChild(beam);
  tableWrap.appendChild(layer);
  const opacityAnimation=layer.animate(
    [{opacity:0},{opacity:.18,offset:.12},{opacity:1,offset:.5},{opacity:.45,offset:.78},{opacity:0}],
    {duration:1450,easing:"cubic-bezier(.22,.61,.36,1)",fill:"forwards"}
  );
  const beamAnimation=beam.animate(
    [{transform:"translateX(-125%) skewX(-10deg)"},{transform:"translateX(315%) skewX(-10deg)"}],
    {duration:1450,easing:"cubic-bezier(.22,.61,.36,1)",fill:"forwards"}
  );
  Promise.allSettled([opacityAnimation.finished,beamAnimation.finished]).finally(()=>{if(layer.isConnected)layer.remove()});
}

function points(g){const n=g&&gameMeta(g).igScore10;return Number.isInteger(n)&&n>=1&&n<=10?n:0}
function pointStatus(n){return n>=7?"Понравилось":n>=5?"Нормально":"Не понравилось"}
function gameStatus(g){
  const rating=g.favorite?"Избранное":g.rating||"Запланировано";
  return `<div class="rating-center ${clsForRating(rating).replace("rating-","rating-dot-")}"><span class="rating-dot rating-dot-left" aria-hidden="true"></span><span class="game-status ${clsForRating(rating)}">${esc(rating)}</span><span class="rating-dot rating-dot-right">${points(g)||''}</span></div>`;
}

tbody.addEventListener("mousedown",e=>{
  if(e.button!==0 && e.button!==2)return;
  const row=e.target.closest("tr");
  const nameInput=e.target.closest(".game-name");
  if(row && tbody.contains(row) && nameInput && tbody.contains(nameInput)){
    e.preventDefault();
    nameInput.blur();
    const selection=window.getSelection();
    if(selection)selection.removeAllRanges();
  }
});

function selectGameRow(row){
  tbody.querySelectorAll('tr[data-selected="1"]').forEach(r=>{if(r!==row)r.removeAttribute("data-selected")});
  if(row)row.dataset.selected="1";
}

async function copyLibraryTitle(text){
  try{
    if(!text)throw new Error("Missing title");
    const copied=await window.igrotekaRuntime.copyText(text);
    if(copied!==true)throw new Error("Clipboard unavailable");
  }catch{
    toastMsg("Не удалось скопировать в буфер обмена","error");
    return false;
  }
  toastMsg(`«${text}» скопировано`,"success");
  return true;
}

async function copyGameNameFromRow(row){
  if(!row || !tbody.contains(row))return false;
  const nameInput=row.querySelector(".game-name");
  if(!nameInput)return false;
  const text=String(nameInput.value||"").trim();
  nameInput.blur();
  if(!await copyLibraryTitle(text))return false;
  if(tbody.contains(row)){
    selectGameRow(row);
    triggerRowShine(row);
  }
  return true;
}

tbody.addEventListener("click",async e=>{
  const row=e.target.closest("tr");
  if(!row || !tbody.contains(row))return;
  if(!e.target.closest("td.title") || e.target.closest("button,select,textarea,a"))return;
  e.preventDefault();
  e.stopPropagation();
  // A read-only title prevents the usual mousedown focus transfer.
  if(document.activeElement===search)search.blur();
  await copyGameNameFromRow(row);
});

function animateContextDelete(row,index){
  if(!row || row.dataset.deleting === "1" || !tbody.contains(row) || !row.querySelector(".game-name"))return;
  const target=games[index];
  if(!target||Number(target.id)!==Number(row.dataset.entryId))return;
  row.dataset.deleting="1";
  const rows=[...tbody.querySelectorAll("tr")];
  const positions=new Map();
  for(const r of rows){
    if(r===row)continue;
    const key=r.querySelector(".game-name")?.value;
    if(key)positions.set(key,r.getBoundingClientRect().top);
  }

  row.classList.add("row-context-delete");
  const cells=[...row.children];
  const duration=680;
  const animations=cells.map((cell)=>cell.animate(
    [
      {opacity:1,transform:"scaleY(1)",filter:"none"},
      {opacity:.82,transform:"scaleY(.985)",filter:"brightness(1.02)",offset:0.16},
      {opacity:0,transform:"scaleY(.12)",filter:"blur(.4px)"}
    ],
    {duration,easing:"cubic-bezier(.22,.61,.36,1)",fill:"both"}
  ));

  Promise.all(animations.map(a=>a.finished.catch(()=>null))).then(async()=>{
    if(!row.isConnected)return;
    index=games.indexOf(target);
    if(index<0){animations.forEach(a=>a.cancel());row.classList.remove("row-context-delete");delete row.dataset.deleting;return;}
    const ok=typeof deleteGameAtIndex==="function" ? await deleteGameAtIndex(index) : false;
    if(!ok){
      animations.forEach(a=>a.cancel());
      row.classList.remove("row-context-delete");
      delete row.dataset.deleting;
      return;
    }
    requestAnimationFrame(()=>{
      const newRows=[...tbody.querySelectorAll("tr")];
      const flipAnimations=[];
      for(const r of newRows){
        const key=r.querySelector(".game-name")?.value;
        const before=key?positions.get(key):null;
        if(before==null)continue;
        const after=r.getBoundingClientRect().top;
        const delta=before-after;
        if(Math.abs(delta)<.5)continue;
        const anim=r.animate(
          [{transform:`translateY(${delta}px)`},{transform:"translateY(0)"}],
          {duration:560,easing:"cubic-bezier(.22,.61,.36,1)",fill:"both"}
        );
        flipAnimations.push(anim);
      }
      Promise.all(flipAnimations.map(a=>a.finished.catch(()=>null))).finally(()=>{
        newRows.forEach(r=>r.style.removeProperty("transform"));
      });
    });
  });
}

let cardContextMenu=null,cardContextBusy=false;
function cardEntryById(id){return Number.isSafeInteger(id)&&id>0?games.find(g=>Number(g.id)===id):null;}
function cardCopyLabel(entry){return entry.game;}
async function moveCardToTrash(entryId){
  if(cardContextBusy)return false;
  const item=cardEntryById(entryId);
  if(!item)return false;
  const label=cardCopyLabel(item);
  cardContextBusy=true;
  try{
    const accepted=await openConfirmDialog({
      title:'Переместить в корзину?', subtitle:'Из корзины можно будет восстановить', message:'«'+label+'»',
      confirmLabel:'В корзину',danger:true
    });
    if(!accepted)return false;
    const currentIndex=games.findIndex(g=>Number(g.id)===entryId);
    if(currentIndex<0)return false;
    return await deleteGameAtIndex(currentIndex);
  }finally{cardContextBusy=false;}
}
function closeCardContextMenu(){
  cardContextMenu?.remove();
  cardContextMenu=null;
}
function openCardContextMenu(card,x,y){
  const origin=card;
  if(!origin?.isConnected||cardContextBusy||origin.dataset.deleting)return;
  const entryId=Number(origin.dataset.entryId);
  const entry=cardEntryById(entryId);
  if(!entry)return;
  closeCardContextMenu();closeGameMenu();
  selectCard(card);
  const menu=document.createElement('div');
  menu.className='library-context-menu';
  menu.setAttribute('role','menu');
  menu.setAttribute('aria-label','Действия с записью');
  menu.innerHTML='<button type="button" role="menuitem" data-card-context-action="copy">Скопировать название</button><div class="library-context-line" aria-hidden="true"></div><button type="button" role="menuitem" class="danger" data-card-context-action="trash">Переместить в корзину</button>';
  document.body.appendChild(menu);
  cardContextMenu=menu;
  const box=menu.getBoundingClientRect();
  menu.style.left=Math.max(8,Math.min(x,window.innerWidth-box.width-8))+'px';
  menu.style.top=Math.max(48,Math.min(y,window.innerHeight-box.height-8))+'px';
  menu.handleMenuKey=event=>{
    const key=event.key;
    if(key==='Escape'||key==='Tab'){
      event.stopPropagation();
      event.preventDefault();
      closeCardContextMenu();
      origin.focus({preventScroll:true});
      return;
    }
    if(!['ArrowDown','ArrowUp','Home','End'].includes(key))return;
    event.preventDefault();event.stopPropagation();
    const items=[...menu.querySelectorAll('button')];
    const index=items.indexOf(document.activeElement);
    const next=key==='Home'?0:key==='End'?items.length-1:(index+(key==='ArrowDown'?1:-1)+items.length)%items.length;
    items[next].focus({preventScroll:true});
  };
  menu.addEventListener('click',async event=>{
    const action=event.target.closest('[data-card-context-action]')?.dataset.cardContextAction;
    if(!action||cardContextBusy||menu!==cardContextMenu)return;
    closeCardContextMenu();
    if(!origin.isConnected||cardEntryById(entryId)!==entry)return;
    origin.focus({preventScroll:true});
    if(action==='copy')await copyCardTitle(entry);
    else if(action==='trash')await moveCardToTrash(entryId);
  });
  menu.querySelector('button')?.focus({preventScroll:true});
}
document.addEventListener("contextmenu",e=>{
  const row=e.target.closest("#tbody tr");
  if(!row || !tbody.contains(row) || !row.querySelector(".game-name"))return;
  e.preventDefault();
  e.stopPropagation();
  const active=document.activeElement;
  if(active && active instanceof HTMLElement && active.closest("#tbody tr"))active.blur();
  const selection=window.getSelection();
  if(selection)selection.removeAllRanges();
  const input=row.querySelector(".game-name");
  const index=Number(input?.dataset.i);
  if(Number.isInteger(index))animateContextDelete(row,index);
});
window.addEventListener('keydown',event=>{
  if(cardContextMenu){
    cardContextMenu.handleMenuKey(event);
    return;
  }
  if(event.defaultPrevented||event.repeat||!(event.key==='ContextMenu'||(event.shiftKey&&event.key==='F10')))return;
  const target=event.target===document.body
    ? [...document.querySelectorAll('.ig-card.is-selected')].find(el=>el.getClientRects().length) : event.target;
  if(target?.closest('#tbody tr')){event.preventDefault();return;}
  const card=target?.closest('.ig-card');
  if(!card)return;
  event.preventDefault();event.stopPropagation();
  const r=card.getBoundingClientRect();
  openCardContextMenu(card,r.left+20,r.top+42);
},true);
window.addEventListener('blur',closeCardContextMenu);
window.addEventListener('scroll',closeCardContextMenu,true);
window.addEventListener('resize',closeCardContextMenu);



statCards.forEach(card=>{
  card.addEventListener("click",()=>{
    const r=card.dataset.filterRating;
    const f=card.dataset.filterFavorite;
    const all=card.dataset.filterAll;
    const target=all ? "" : (f ? "favorite" : r || "");

    if(f){
      quickFilter="favorite";
        }else if(all){
      quickFilter="";
        }else{
      quickFilter=target;
        }
    currentPage=1;
      saveUI();
    render();
  });
});





// Categories and local art use the existing optional SQLite metadata field.
const modes=["solo","coop","multiplayer"];
const modeNames={solo:"Соло",coop:"Кооп",multiplayer:"Мультиплеер"};
const grid=$("gameGrid");
const metaCache=new WeakMap();
function gameMeta(g){
  const cached=metaCache.get(g);
  if(cached && cached.raw===g.extra_json)return cached.value;
  let value;
  try { value=JSON.parse(g.extra_json||"{}"); } catch {}
  if(!value||typeof value!=="object"||Array.isArray(value))value={igLegacy:g.extra_json};
  metaCache.set(g,{raw:g.extra_json,value});
  return value;
}
function modesOf(g){
  const list=gameMeta(g).igModes;
  return Array.isArray(list)?modes.filter(m=>list.includes(m)):[];
}
function modeSuffix(g){return modesOf(g).map(m=>" · "+modeNames[m]).join("");}
function inMode(g){return gameMode==="all"||modesOf(g).includes(gameMode);}
// This permission belongs to the current window only. New games stay editable.
const modeEdit=$("modeEdit");
let modesEditable=false;
function syncEditLock(){
  for(const el of document.querySelectorAll("#tbody .favorite-btn,#gameGrid .ig-star"))el.inert=!modesEditable;
  for(const el of grid.querySelectorAll(".ig-cover-action,.edit-game"))el.hidden=!modesEditable;
}
modeEdit.addEventListener("click",()=>{
  closeGameMenu();
  modesEditable=!modesEditable;
  syncEditLock();
  modeEdit.setAttribute("aria-pressed",String(modesEditable));
  modeEdit.querySelector("span").textContent=modesEditable?"Готово":"Правка";
  modeEdit.title=modesEditable?"Завершить редактирование игр":"Включить редактирование игр";
  for(const button of tbody.querySelectorAll(".edit-game"))button.hidden=!modesEditable;
});
function gamePencil(i,table=false){
  const locked=!modesEditable;
  return `<button type="button" class="edit-game" aria-haspopup="dialog" data-index="${i}" ${locked?"hidden":""} title="Редактировать" aria-label="Редактировать — ${esc(games[i].game)}">
    ${table?`<svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" aria-hidden="true"><path d="m4 16 13-13 4 4-13 13-5 1zM14 6l4 4"/></svg>`:`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5 4 4M4 16 17 3a2.83 2.83 0 0 1 4 4L8 20l-5 1Z"/></svg>`}</button>`;
}
function modeControls(i,selected,card=false){
  const labels=modes.filter(m=>selected.includes(m));
  const tags=labels.map(m=>`<span data-tag="${m}">${modeNames[m]}</span>`).join("");
  if(card)return labels.length?`<span class="ig-modes" role="group" aria-label="Режимы игры">${tags}</span>`:"";
  return `<span class="table-modes" role="group" aria-label="Режимы игры">${tags}${gamePencil(i,true)}</span>`;
}
const picker=document.createElement("dialog");
picker.id="modePicker";
picker.setAttribute("aria-label","Режимы игры");
picker.innerHTML=`<form method="dialog"><strong></strong>
  <div class="game-fields">
    <label>Название<input type="text" autocomplete="off" id="editName" required></label>
    <section><label>Статус<select class="status-field" id="editRating" data-igroteka-native-select="1">${ratingOptionList()}</select></label>
    <label>Оценка<select id="gameScore" data-igroteka-native-select="1"><option value="">Без оценки</option>${Array.from({length:10},(_,i)=>'<option>'+(i+1)+'</option>').join('')}</select></label><label class="movie-star entry-star"><input id="editFavorite" type="checkbox" aria-label="В избранном"><span></span></label></section>
    <div class="mode-line">Режимы игры<div class="mode-pills">${modeChoices()}</div></div>
  </div>`+'<div role="alert"></div><footer><button type="button">Отмена</button><button type="submit" value="apply">Применить</button></footer></form>';
document.body.append(picker);
function cancelGameEditor(){
  if(!editingMeta)window.IgrotekaModal.closeEditor(picker,"cancel");
}
picker.oncancel=e=>{e.preventDefault();cancelGameEditor();};
picker.querySelector("button").onclick=cancelGameEditor;
picker.addEventListener("click",e=>{if(e.target===picker)cancelGameEditor()});
window.addEventListener("keydown",e=>{
  if(!picker.open)return;
  if(e.key==="Escape"){e.preventDefault();cancelGameEditor();}
  if(e.key==="Escape"||e.key==="Tab"||e.key==="/"||e.ctrlKey)e.stopImmediatePropagation();
},true);
function openModes(button){
  if(picker.open||button.disabled||editingMeta)return;
  const group=button.closest(".table-modes,.ig-card");
  const i=Number(button.dataset.index);
  const g=games[i];
  if(!modesEditable||!g)return;
  syncLibrarySelection(g.id);
  const selected=modesOf(g);
  picker.setAttribute("aria-label","Изменить игру");
  picker.classList.add("editing");
  const title=$("editName"),rating=$("editRating"),favorite=$("editFavorite");
  picker.querySelector("strong").textContent="Изменить игру";
  const error=picker.querySelector('[role=alert]');
  showConflict(title,error,null);
  title.oninput=()=>showConflict(title,error,null);
  title.disabled=false;
  title.value=g?.game||"";
  rating.value=g?.favorite?"Понравилось":g?.rating||"Запланировано";
  const score=$("gameScore");
  score.value=points(g)||"";
  picker.querySelector("button[type=submit]").textContent="Сохранить";
  favorite.checked=!!g?.favorite;
  function syncFavorite(){
    favorite.disabled=rating.value!=="Понравилось"||(score.value!==""&&+score.value<7&&!(g?.favorite&&favorite.checked&&+score.value===points(g)));
    if(favorite.disabled)favorite.checked=false;
    const colors=["like","normal","dislike","progress","planned"];
    picker.style.setProperty("--pick","var(--"+(favorite.checked?"favorite":colors[selectableRatings.indexOf(rating.value)]||"total")+")");
  }
  score.onchange=()=>{if(score.value)rating.value=pointStatus(+score.value);syncFavorite()};
  rating.onchange=()=>{if(score.value&&!["Прохожу","Запланировано",pointStatus(+score.value)].includes(rating.value))score.value="";syncFavorite()};
  favorite.onchange=syncFavorite;
  const inputs=[...picker.querySelectorAll(".mode-pills input")];
  for(const input of inputs)input.checked=selected.includes(input.value);
  picker.style.setProperty("--pick",getComputedStyle(group).getPropertyValue("--entry-accent").trim()||"var(--total)");
  syncFavorite();

  picker.returnValue="cancel";
  picker.showModal();
  const form=picker.querySelector("form");
  form.onsubmit=async event=>{
    event.preventDefault();
    if(picker.inert||!group.isConnected||editingMeta)return;
    const next=inputs.filter(el=>el.checked).map(el=>el.value);
    if(!modesEditable||!games.includes(g))return;
    const name=title.value.trim();
    if(!checkEditedTitle(title,error,g,{game:name}))return;
    const value=favorite.checked?"Избранное":rating.value;
    const changedModes=next.join()!==selected.join();
    if(name===g.game&&value===g.rating&&!changedModes&&+score.value===points(g)){window.IgrotekaModal.closeEditor(picker);return;}
    const before={...g};
    const at=new Date().toISOString();
    Object.assign(g,{game:name,rating:value,favorite:favorite.checked,lastModified:at,lastModifiedReason:"Редактирование игры"});
    if("last_modified" in g)g.last_modified=at;
    if("last_modified_reason" in g)g.last_modified_reason=g.lastModifiedReason;
    if(changedModes||+score.value!==points(g))g.extra_json=JSON.stringify({...gameMeta(g),igModes:next,igScore10:+score.value||null});
    editingMeta=gamesDirty=true;
    form.inert=true;
    try{
      if(!await save()){
        games[games.indexOf(g)]=before;
        gamesDirty=true;
        error.textContent="Ошибка сохранения. Повторите попытку.";
        return;
      }
      window.IgrotekaModal.closeEditor(picker);
    }finally{
      editingMeta=false;
      form.inert=false;
      tableRenderCacheKey="";
      gameNameNormCache.delete(g);
      sortedRowsCache=filteredCache=null;
      refreshDuplicateSet();
      if(games.includes(g))renderAfterEdit(g);
      else render();
    }
  };
  picker.onclose=()=>{form.onsubmit=null;score.onchange=rating.onchange=favorite.onchange=null};
}
let editingMeta=false;
async function changeMeta(g,changes){
  if(editingMeta||!games.includes(g))return false;
  editingMeta=true;
  const previous=g.extra_json;
  try{
    g.extra_json=JSON.stringify({...gameMeta(g),...changes});
    gamesDirty=true;
    if(!await save()){
      g.extra_json=previous;
      filteredCache=sortedRowsCache=null;
      gamesDirty=true;
      return false;
    }
    return true;
  }finally{editingMeta=false;render();}
}
document.addEventListener("click",e=>{
  const button=e.target.closest(".edit-game");
  if(button)openModes(button);
});
$("modeTabs").onclick=e=>{
  const button=e.target.closest("[data-mode]");
  if(!button||gameMode===button.dataset.mode)return;
  gameMode=button.dataset.mode;
  currentPage=1; saveUI();render();
};
$("viewTabs").onclick=e=>{
  const button=e.target.closest("[data-view]");
  if(!button||gameView===button.dataset.view)return;
  const firstVisible=firstVisibleIndex(gameView==="cards"?CARD_PAGE_SIZE:PAGE_SIZE);
  const newPageSize=button.dataset.view==="cards"?CARD_PAGE_SIZE:PAGE_SIZE;
  currentPage=Math.floor(firstVisible/newPageSize)+1;
  gameView=button.dataset.view;
  saveUI();render();revealLibrarySelection();
};
function coverKey(g){
  const key=gameMeta(g).igCover;
  return typeof key==="string" && /^local:game:[a-f0-9-]{36}$/.test(key)?key:null;
}
const artInvoke=(command,args)=>window.__TAURI__.core.invoke(command,args);
async function loadCover(button){
  const key=button.dataset.art;
  if(!key)return;
  try{
    const result=await artInvoke("poster_get",{key});
    if(!button.isConnected||!result.exists)return;
    const image=new Image();
    image.alt="";
    image.onload=()=>button.classList.add("loaded");
    image.onerror=()=>image.remove();
    image.src=result.dataUrl;
    button.append(image);
  }catch{button.title="Не удалось прочитать обложку. Для замены включите правку";}
}
const artObserver=typeof IntersectionObserver==="function"?new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
    artObserver.unobserve(entry.target);
    void loadCover(entry.target);
  }
},{rootMargin:"200px"}):null;
// Keep a short first row centered without widening the individual covers.
let gridWidth=0;
function alignCards(){
  if(!gridWidth||grid.hidden||!grid.childElementCount)return;
  const capacity=Math.max(1,Math.floor((gridWidth+16)/(186+16)));
  const count=Math.min(capacity,grid.childElementCount);
  grid.style.gridTemplateColumns=count===capacity?"":`repeat(${count},minmax(0,calc((100% + 16px) / ${capacity} - 16px)))`;
}
new ResizeObserver(([entry])=>{
  gridWidth=entry.contentRect.width;
  alignCards();
}).observe(grid);
let gridKey="";
function renderView(rows){
  for(const b of $("modeTabs").children)b.setAttribute("aria-pressed",String(b.dataset.mode===gameMode));
  for(const b of $("viewTabs").children)b.setAttribute("aria-pressed",String(b.dataset.view===gameView));
  grid.hidden=gameView!=="cards"||!rows.length;
  const key=grid.hidden?"":JSON.stringify(rows.map(({i,g})=>[i,g.game,g.rating,g.favorite,g.extra_json]));
  if(key===gridKey)return;
  closeGameMenu();
  gridKey=key;
  artObserver?.disconnect();
  grid.replaceChildren();
  if(grid.hidden)return;
  grid.innerHTML=rows.map(({i,g})=>{
    const title=esc(g.game),cover=coverKey(g);
    const hue=Array.from(g.game).reduce((a,c)=>(a*31+c.codePointAt(0))%6,0);
    return `<article class="ig-card tone-${hue} ${g.favorite?"favorite-row":""}" data-index="${i}" data-entry-id="${Number(g.id)}" tabindex="0" aria-label="${title}">
      <div class="ig-art-wrap">
        <div class="ig-art" data-art="${cover||""}">
          <strong aria-hidden="true">${esc(Array.from(g.game)[0]?.toUpperCase())}</strong>
        </div>
        ${gamePencil(i)}
        ${points(g)?`<span class="ig-score" aria-label="Оценка ${points(g)} из 10">${points(g)}</span>`:""}
        <button type="button" class="ig-cover-action" aria-haspopup="true" aria-expanded="false" ${modesEditable?"":"hidden"}>${cover?"Изменить":"Обложка"}</button>
        <button type="button" class="ig-star" data-fav="${i}" aria-pressed="${!!g.favorite}" aria-label="Избранное" ${!g.favorite&&(g.rating!=="Понравилось"||(points(g)>0&&points(g)<7))?"disabled":""}>${g.favorite?"★":"☆"}</button>
      </div>
      <button class="ig-card-name" type="button" aria-label="Скопировать название ${title}">${title}</button>
      ${modeControls(i,modesOf(g),true)}
      <div class="ig-card-rating ${clsForRating(g.rating)}">${esc(g.favorite?"Избранное":g.rating||"Запланировано")}</div>
    </article>`;
  }).join("");
  alignCards();
  for(const button of grid.querySelectorAll("[data-art]"))if(button.dataset.art){
    if(artObserver)artObserver.observe(button);else void loadCover(button);
  }
}
let artBusy=false;
const coverAllowedTypes=new Set(['image/png','image/jpeg','image/webp']);
let coverPasteDialog=null;
function closeCoverPasteDialog(){
  const state=coverPasteDialog;
  if(!state)return;
  coverPasteDialog=null;
  document.removeEventListener('paste',state.onPaste,true);
  window.removeEventListener('keydown',state.onKey,true);
  window.IgrotekaModal.removeLayer(state.layer);
}
function openCoverPasteDialog(card,g,reason=''){
  closeCoverPasteDialog();
  const layer=document.createElement('div');layer.className='igroteka-paste-backdrop';
  const dialog=document.createElement('section');dialog.className='igroteka-paste-dialog';
  dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
  dialog.setAttribute('aria-label','Вставить обложку из буфера обмена');
  const heading=document.createElement('h3');heading.textContent='Вставить обложку';
  const hint=document.createElement('p');hint.textContent='Скопируй изображение и нажми Ctrl+V. Поддерживаются JPG, PNG и WebP до 5 МБ.';
  const status=document.createElement('p');status.className='igroteka-paste-status';status.setAttribute('aria-live','polite');
  if(reason)status.textContent=reason;
  const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Отмена';
  cancel.addEventListener('click',closeCoverPasteDialog);
  dialog.append(heading,hint,status,cancel);layer.append(dialog);document.body.append(layer);
  async function onPaste(event){
    if(cancel.disabled){event.preventDefault();return;}
    const item=[...(event.clipboardData?.items||[])].find(item=>item.kind==='file'&&coverAllowedTypes.has(item.type));
    if(!item){status.textContent='В буфере нет изображения JPG, PNG или WebP. Скопируй саму картинку, а не адрес ссылки.';return;}
    event.preventDefault();event.stopPropagation();
    const blob=item.getAsFile();
    cancel.disabled=true;
    try{await setCover(card,g,blob,true);if(coverPasteDialog?.layer===layer)closeCoverPasteDialog();}
    catch(error){cancel.disabled=false;status.textContent=String(error?.message||error);}
  }
  const onKey=event=>{
    if(event.key==='Tab'){event.preventDefault();cancel.focus();return;}
    if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();if(!cancel.disabled)closeCoverPasteDialog();}
  };
  layer.addEventListener('click',event=>{if(!cancel.disabled&&event.target===layer)closeCoverPasteDialog();});
  document.addEventListener('paste',onPaste,true);
  window.addEventListener('keydown',onKey,true);
  coverPasteDialog={layer,onPaste,onKey};
  cancel.focus();
}

async function setCover(card,g,file=null,approved=false){
  const valid=()=>modesEditable&&card.isConnected&&!grid.hidden&&games[+card.dataset.index]===g&&card.classList.contains('is-selected');
  if(artBusy||!valid())return;
  if(file&&(!coverAllowedTypes.has(file.type)||file.size<16||file.size>5242880)){
    const msg='Нужна картинка JPG, PNG или WebP размером не более 5 МБ.';
    if(approved)throw Error(msg);
    toastMsg(msg,'error');return;
  }
  artBusy=true;
  const previous=coverKey(g);
  try{
    if(previous&&!approved){
      const agreed=await confirmLibraryAction({title:'Заменить обложку?',message:'Текущая обложка будет заменена. Это действие нельзя отменить.',confirmLabel:'Заменить'});
      if(!agreed||!valid()||coverKey(g)!==previous)return;
    }
    const key=previous||'local:game:'+crypto.randomUUID();
    let result;
    if(file){
      const bitmap=await createImageBitmap(file);
      try{
        if(!valid()||previous!==coverKey(g))return;
        const scale=Math.min(1,900/bitmap.width,1350/bitmap.height);
        const canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(bitmap.width*scale));
        canvas.height=Math.max(1,Math.round(bitmap.height*scale));
        canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
        result=await artInvoke('poster_set',{key,dataUrl:canvas.toDataURL('image/webp',0.9)});
      }finally{bitmap.close();}
    }else{
      try{result=await artInvoke('poster_clipboard_set',{key});}
      catch(error){
        const msg=String(error?.message||error);
        if(msg.includes('В буфере нет изображения'))toastMsg('В буфере нет изображения. Скопируй картинку и повтори вставку.','info');
        else if(valid())openCoverPasteDialog(card,g,'Не удалось прочитать изображение напрямую. Нажми Ctrl+V для вставки.');
        return;
      }
    }
    if(!result?.ok)throw Error('Сохранение не подтверждено.');
    if(!previous){
      if(!games.includes(g)||coverKey(g)||!await changeMeta(g,{igCover:key})){
        await artInvoke('poster_remove',{key});
        throw Error('Не удалось привязать обложку к игре.');
      }
    }else{gridKey='';render();}
    toastMsg(file?'Обложка сохранена локально.':'Обложка вставлена из буфера и сохранена.','success');
  }catch(error){
    if(approved)throw error;
    toastMsg('Не удалось сохранить обложку: '+String(error?.message||error),'error');
  }finally{artBusy=false;}
}

// Selection is local to the visible page. Never store it with the collection.
let gameMenu=null,coverTrigger=null;
function closeGameMenu(){
  gameMenu?.remove();
  coverTrigger?.setAttribute("aria-expanded","false");
  gameMenu=coverTrigger=null;
}
function selectCard(card){
  const old=grid.querySelector(".ig-card.is-selected");
  if(old!==card)old?.classList.remove("is-selected");
  card?.classList.add("is-selected");
}
async function copyCardTitle(g){
  return copyLibraryTitle(String(g?.game||"").trim());
}
window.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&gameMenu){
    event.preventDefault();event.stopImmediatePropagation();
    const trigger=coverTrigger;
    closeGameMenu();
    trigger?.focus({preventScroll:true});
  }
},true);
function openGameMenu(card,x,y,trigger){
  closeGameMenu();
  const g=games[+card.dataset.index];
  if(!g||(trigger&&!modesEditable))return;
  selectCard(card);
  const menu=document.createElement("div");
  gameMenu=menu;
  coverTrigger=trigger;
  trigger?.setAttribute("aria-expanded","true");
  menu.className="ig-game-menu";
  menu.setAttribute("role","group");
  menu.setAttribute("aria-label",trigger?"Обложка":"Действия с игрой");
  function action(label,fn,danger=false){
    const button=document.createElement("button");
    button.type="button";button.textContent=label;
    if(danger)button.dataset.posterAction="remove";
    button.onclick=async()=>{
      closeGameMenu();
      if(!card.isConnected||games[+card.dataset.index]!==g||(trigger&&!modesEditable))return;
      await fn();
    };
    menu.append(button);
  }
  if(trigger){
    action("Выбрать с ПК",()=>{
      const input=document.createElement("input");
      input.type="file";input.accept="image/png,image/jpeg,image/webp";
      input.onchange=()=>{if(input.files[0])void setCover(card,g,input.files[0]);};input.click();
    });
    action("Вставить из буфера",()=>setCover(card,g));
    if(coverKey(g))action("Удалить обложку",async()=>{
      const key=coverKey(g);
      if(!key||artBusy)return;
      artBusy=true;
      try{
        const confirmed=await confirmLibraryAction({title:'Удалить обложку?',message:'Локальная обложка будет удалена. Это действие нельзя отменить.',confirmLabel:'Удалить',danger:true});
        if(!confirmed||!modesEditable||!games.includes(g)||key!==coverKey(g))return;
        if(!await changeMeta(g,{igCover:null}))return;
        await artInvoke("poster_remove",{key});
        toastMsg("Обложка удалена.","success");
      }catch{toastMsg("Файл остался в папке обложек","error");}
      finally{artBusy=false;}
    },true);
  }
  card.querySelector('.ig-art-wrap').append(menu);
  menu.firstElementChild.focus({preventScroll:true});
}
grid.addEventListener("click",e=>{
  if(e.target.closest(".ig-game-menu"))return;
  const card=e.target.closest(".ig-card");
  selectCard(card);
  if(!card)return;
  const trigger=e.target.closest(".ig-cover-action");
  if(trigger){
    if(coverTrigger===trigger)closeGameMenu();
    else openGameMenu(card,0,0,trigger);
  }else if(e.target.closest(".ig-card-name"))void copyCardTitle(games[+card.dataset.index]);
});
grid.addEventListener("contextmenu",e=>{
  const card=e.target.closest(".ig-card");
  if(!card)return;
  e.preventDefault();e.stopPropagation();
  openCardContextMenu(card,e.clientX,e.clientY);
});
document.addEventListener("pointerdown",e=>{
  if(cardContextMenu?.contains(e.target))return;
  closeCardContextMenu();
  if(grid.hidden||gameMenu?.contains(e.target))return;
  if(!coverTrigger?.contains(e.target))closeGameMenu();
  if(!e.target.closest(".ig-card,dialog,.modal-backdrop,.igroteka-paste-backdrop,[data-view],#modeEdit"))selectCard(null);
},true);
for(const event of ["resize","scroll","blur"])window.addEventListener(event,closeGameMenu);
document.addEventListener("keydown",e=>{
  if(coverPasteDialog||cardContextMenu||grid.hidden||e.defaultPrevented||e.repeat||e.target.closest("input,textarea,select,[contenteditable]")||document.querySelector("dialog[open],.modal-backdrop.show,.igroteka-native-dialog-layer.open"))return;
  if(gameMenu)return;
  if(e.target.matches(".ig-card")&&["Enter"," "].includes(e.key)){e.preventDefault();selectCard(e.target);return;}
  const card=grid.querySelector(".ig-card.is-selected");
  if(!card||!e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
  const g=games[+card.dataset.index];
  if(e.code==="KeyV"&&modesEditable){e.preventDefault();void setCover(card,g);}
});

$('searchClear').addEventListener('click',()=>{
  search.value='';
  search.dispatchEvent(new Event('input',{bubbles:true}));
  search.focus({preventScroll:true});
});


function handleLibrarySelectionKey(event){
  const copy=event.ctrlKey&&event.code==="KeyC";
  const clear=!event.ctrlKey&&event.key==="Escape";
  if((!copy&&!clear)||event.defaultPrevented||event.repeat||event.shiftKey||event.metaKey||event.altKey)return;
  if(event.target.isContentEditable||event.target.closest?.('input,textarea,select,[contenteditable],[role="textbox"]'))return;
  if(cardContextMenu||gameMenu||coverPasteDialog||document.querySelector('dialog[open],.modal-backdrop.show,.igroteka-native-dialog-layer,[role="menu"]:not([hidden])'))return;
  const cards=gameView==="cards";
  const selected=cards?grid?.querySelector(".ig-card.is-selected"):tbody.querySelector('tr[data-selected="1"]');
  if(!selected||!selected.getClientRects().length)return;
  event.preventDefault();
  event.stopPropagation();
  if(clear){
    if(cards)selected.classList.remove("is-selected");
    else selectGameRow(null);
    if(selected.contains(document.activeElement))document.activeElement.blur();
  }else if(cards)void copyCardTitle(games[+selected.dataset.index]);
  else void copyGameNameFromRow(selected);
}
document.addEventListener("keydown",handleLibrarySelectionKey,true);

// Fix17 — one floating title for the card grid and read-only table.
function libraryTitleClipped(title){
  return title.scrollWidth>title.clientWidth+1 || (title.tagName!=='INPUT' && title.scrollHeight>title.clientHeight+1);
}
(function bindLibraryTitles(){
  const titles='.ig-card-name,#tbody input.game-name';
  const tip=document.createElement('div');
  tip.id='libraryTitleTip';
  tip.setAttribute('role','tooltip');
  tip.setAttribute('aria-hidden','true');
  document.body.appendChild(tip);
  let current=null,frame=0;
  const observer=new ResizeObserver(schedule);
  function hide(){
    cancelAnimationFrame(frame);
    observer.disconnect();
    current=null;
    tip.classList.remove('visible');
    tip.setAttribute('aria-hidden','true');
  }
  function schedule(){
    if(!current)return;
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(position);
  }
  function position(){
    if(!current?.isConnected||!current.getClientRects().length)return hide();
    if(!libraryTitleClipped(current)){
      tip.classList.remove('visible');
      tip.setAttribute('aria-hidden','true');
      return;
    }
    const box=current.getBoundingClientRect();
    const width=document.documentElement.clientWidth;
    const height=document.documentElement.clientHeight;
    const pad=10,top=48;
    if(box.bottom<=top||box.top>=height||box.right<=0||box.left>=width)return hide();
    tip.textContent=current.tagName==='INPUT'?current.value:current.textContent;
    tip.style.width=Math.min(width-2*pad,Math.max(240,Math.min(box.width,420)))+'px';
    if(tip.scrollHeight>tip.clientHeight+1)tip.style.width=(width-2*pad)+'px';
    const h=tip.offsetHeight;
    const x=box.left+(box.width-tip.offsetWidth)/2;
    const y=box.top-7-h>=top?box.top-7-h:box.bottom+7;
    tip.style.left=Math.max(pad,Math.min(x,width-tip.offsetWidth-pad))+'px';
    tip.style.top=Math.max(top,Math.min(y,height-h-pad))+'px';
    tip.setAttribute('aria-hidden','false');
    tip.classList.add('visible');
  }
  function show(title){
    if(!title||title===current)return;
    hide();
    current=title;
    observer.observe(title);
    schedule();
  }
  document.addEventListener('pointerover',e=>{
    if(e.pointerType!=='touch')show(e.target.closest?.(titles));
  });
  document.addEventListener('pointerout',e=>{
    if(current===e.target)hide();
  });
  document.addEventListener('focusin',e=>{
    if(e.target.matches(':focus-visible'))show(e.target.closest(titles)||e.target.matches('.ig-card')&&e.target.querySelector('.ig-card-name'));
  });
  document.addEventListener('focusout',hide);
  document.addEventListener('pointerdown',hide,true);
  document.addEventListener('keydown',hide,true);
  window.addEventListener('scroll',schedule,true);
  window.addEventListener('blur',hide);
  window.addEventListener('resize',schedule);
  document.fonts?.ready.then(schedule);
})();

// Fix19 — only the visible surface owns the selection.
function selectedLibraryId(){
  return document.querySelector('#tbody tr[data-selected="1"],#gameGrid .ig-card.is-selected')?.dataset.entryId;
}
function syncLibrarySelection(id){
  const cards=gameView==="cards";
  const selected=id==null?null:Array.from((cards?grid:tbody).children)
    .find(el=>el.dataset.entryId===String(id));
  selectGameRow(cards?null:selected);
  grid.querySelectorAll(".ig-card.is-selected").forEach(card=>{
    if(card!==selected)card.classList.remove("is-selected");
  });
  if(cards&&selected)selected.classList.add("is-selected");
  return selected;
}
function revealLibrarySelection(){
  const target=document.querySelector('#tbody tr[data-selected="1"],#gameGrid .ig-card.is-selected');
  if(!target)return;
  stopPageScroll();
  const box=target.getBoundingClientRect();
  const top=(parseFloat(getComputedStyle(document.body).paddingTop)||0)+10;
  const bottom=document.documentElement.clientHeight-10;
  const delta=box.top<top||box.height>bottom-top?box.top-top:Math.max(0,box.bottom-bottom);
  if(Math.abs(delta)>1)window.scrollBy({top:delta,behavior:"instant"});
}
function renderAfterEdit(record){
  const rows=filtered();
  const index=rows.findIndex(({g})=>g===record);
  viewAnchor=null;
  if(index>=0){
    const size=gameView==="cards"?CARD_PAGE_SIZE:PAGE_SIZE;
    currentPage=Math.floor(index/size)+1;
  }
  render();
  syncLibrarySelection(index<0?null:record.id);
  if(index>=0)revealLibrarySelection();
  saveUI();
}
document.addEventListener("pointerdown",event=>{
  if(event.target.closest('tr[data-entry-id],.ig-card,[data-view],#modeEdit,dialog,.modal-backdrop,[role="dialog"],[role="menu"],.library-context-menu'))return;
  selectGameRow(null);
},true);
