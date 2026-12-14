(() => {
  'use strict';
  const KEY = 'linknest_bookmarks_v1';
  const $ = id => document.getElementById(id);
  const categories = ['Work','Learning','Entertainment','Tools','Personal','Other'];
  const icons = {'Work':'▤','Learning':'⌘','Entertainment':'▷','Tools':'⚒','Personal':'♡','Other':'✦'};
  let bookmarks = load();
  let activeCategory = 'all';
  let toastTimer;

  function load(){
    try {
      const data = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(data) ? data.filter(x => x && x.id && x.title && x.url) : [];
    } catch { return []; }
  }
  function save(){ localStorage.setItem(KEY, JSON.stringify(bookmarks)); }
  function esc(value){ return String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function domain(url){ try { return new URL(url).hostname.replace(/^www\./,''); } catch { return url; } }
  function siteLetter(item){ try { return new URL(item.url).hostname.replace(/^www\./,'').charAt(0).toUpperCase() || '↗'; } catch { return '↗'; } }
  function dateValue(item){ return Number(item.createdAt) || 0; }
  function notify(msg){
    $('toast').textContent=msg; $('toast').classList.add('show');
    clearTimeout(toastTimer); toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2300);
  }
  function selectedItems(){
    const query=$('search').value.trim().toLowerCase();
    const sort=$('sort').value;
    let items=bookmarks.filter(b=>{
      const categoryMatch=activeCategory==='all' || (activeCategory==='favorites'?b.favorite: b.category===activeCategory);
      const text=`${b.title} ${b.url} ${b.category} ${b.tag||''} ${b.notes||''}`.toLowerCase();
      return categoryMatch && text.includes(query);
    });
    if(sort==='oldest') items.sort((a,b)=>dateValue(a)-dateValue(b));
    else if(sort==='az') items.sort((a,b)=>a.title.localeCompare(b.title));
    else items.sort((a,b)=>dateValue(b)-dateValue(a));
    return items;
  }
  function card(b){
    const category=b.category||'Other';
    return `<article class="bookmark-card">
      <div class="card-top"><div class="site-icon">${esc(siteLetter(b))}</div><div class="card-actions">
        <button class="tiny-btn fav ${b.favorite?'active':''}" data-action="favorite" data-id="${esc(b.id)}" title="${b.favorite?'Remove from favorites':'Add to favorites'}" aria-label="Toggle favorite">${b.favorite?'♥':'♡'}</button>
        <button class="tiny-btn" data-action="edit" data-id="${esc(b.id)}" title="Edit bookmark" aria-label="Edit ${esc(b.title)}">✎</button>
        <button class="tiny-btn" data-action="delete" data-id="${esc(b.id)}" title="Delete bookmark" aria-label="Delete ${esc(b.title)}">×</button>
      </div></div>
      <h3 class="bookmark-title" title="${esc(b.title)}">${esc(b.title)}</h3>
      <div class="bookmark-domain">${esc(domain(b.url))}</div>
      <p class="bookmark-notes">${esc(b.notes||'No notes added. Open this link whenever you need it.')}</p>
      <div class="card-bottom"><div class="card-meta"><span class="category-chip">${esc(category)}</span>${b.tag?`<span class="tag-chip">#${esc(b.tag)}</span>`:''}</div><a class="open-link" href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">Open link ↗</a></div>
    </article>`;
  }
  function render(){
    const items=selectedItems();
    $('bookmark-grid').innerHTML=items.map(card).join('');
    $('bookmark-grid').style.display=items.length?'grid':'none';
    $('empty-state').classList.toggle('visible',items.length===0);
    $('empty-state').querySelector('h3').textContent=bookmarks.length===0?'No bookmarks saved yet':'No links found';
    $('empty-state').querySelector('p').textContent=bookmarks.length===0?'Save a website you love, and it will show up here.':'Try another search or category, or save a new link.';
    $('result-count').textContent=`${items.length} ${items.length===1?'link':'links'} ${activeCategory==='all'?'saved':'found'}`;
    $('count-all').textContent=bookmarks.length;
    $('count-favorites').textContent=bookmarks.filter(b=>b.favorite).length;
    const title=activeCategory==='all'?'All bookmarks':activeCategory==='favorites'?'Favorites':activeCategory;
    $('page-title').textContent=title;
    $('section-title').textContent=activeCategory==='favorites'?'Your favorites':activeCategory==='all'?'Your bookmarks':`${title} bookmarks`;
    document.querySelectorAll('.nav-link').forEach(btn=>btn.classList.toggle('active',btn.dataset.category===activeCategory));
  }
  function openForm(item=null){
    $('bookmark-form').reset();
    $('bookmark-id').value=item?.id||'';
    $('title').value=item?.title||'';
    $('url').value=item?.url||'';
    $('category').value=item?.category||'Work';
    $('tag').value=item?.tag||'';
    $('notes').value=item?.notes||'';
    $('favorite').checked=!!item?.favorite;
    $('modal-title').textContent=item?'Edit bookmark':'Save a bookmark';
    $('bookmark-dialog').showModal();
    $('title').focus();
  }
  function normalizeUrl(raw){
    const value=raw.trim();
    const url=new URL(value);
    if(!['http:','https:'].includes(url.protocol)) throw new Error('Please use an http or https website address.');
    return url.href;
  }
  $('bookmark-form').addEventListener('submit',event=>{
    event.preventDefault();
    let url;
    try{url=normalizeUrl($('url').value);}catch(e){notify(e.message||'Enter a valid website URL.');$('url').focus();return;}
    const id=$('bookmark-id').value;
    const existing=bookmarks.find(b=>b.id===id);
    const item={
      id:id||`${Date.now()}_${Math.random().toString(36).slice(2,8)}`,
      title:$('title').value.trim(),
      url,
      category:$('category').value,
      tag:$('tag').value.trim().replace(/^#+/,''),
      notes:$('notes').value.trim(),
      favorite:$('favorite').checked,
      createdAt:existing?.createdAt||Date.now(),
      updatedAt:Date.now()
    };
    if(!item.title){notify('Please enter a title for this bookmark.');return;}
    if(existing) bookmarks=bookmarks.map(b=>b.id===id?item:b);
    else bookmarks.push(item);
    save(); $('bookmark-dialog').close(); render(); notify(existing?'Bookmark updated.':'Bookmark saved.');
  });
  $('category-nav').addEventListener('click',event=>{
    const button=event.target.closest('[data-category]');
    if(!button)return;
    activeCategory=button.dataset.category;render();
  });
  $('bookmark-grid').addEventListener('click',event=>{
    const button=event.target.closest('button[data-action]');
    if(!button)return;
    const item=bookmarks.find(b=>b.id===button.dataset.id);
    if(!item)return;
    if(button.dataset.action==='edit') openForm(item);
    if(button.dataset.action==='favorite'){
      item.favorite=!item.favorite;save();render();notify(item.favorite?'Added to favorites.':'Removed from favorites.');
    }
    if(button.dataset.action==='delete' && confirm(`Delete "${item.title}" from your bookmarks?`)){
      bookmarks=bookmarks.filter(b=>b.id!==item.id);save();render();notify('Bookmark deleted.');
    }
  });
  $('add-bookmark').addEventListener('click',()=>openForm());
  $('welcome-add').addEventListener('click',()=>openForm());
  $('empty-add').addEventListener('click',()=>openForm());
  $('close-dialog').addEventListener('click',()=>$('bookmark-dialog').close());
  $('cancel-dialog').addEventListener('click',()=>$('bookmark-dialog').close());
  $('search').addEventListener('input',render);
  $('sort').addEventListener('change',render);
  document.addEventListener('keydown',event=>{
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){
      event.preventDefault();$('search').focus();
    }
  });
  $('export-btn').addEventListener('click',()=>{
    const blob=new Blob([JSON.stringify(bookmarks,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download='linknest-bookmarks.json';a.click();
    URL.revokeObjectURL(url);notify('Bookmarks exported.');
  });
  $('import-btn').addEventListener('click',()=>$('import-file').click());
  $('import-file').addEventListener('change',async event=>{
    const file=event.target.files?.[0];if(!file)return;
    try{
      const data=JSON.parse(await file.text());
      if(!Array.isArray(data))throw new Error('The file must contain a list of bookmarks.');
      const imported=data.filter(b=>b&&typeof b.title==='string'&&typeof b.url==='string').map(b=>{
        let url;try{url=normalizeUrl(b.url);}catch{return null;}
        return {id:`${Date.now()}_${Math.random().toString(36).slice(2,8)}`,title:b.title.trim(),url,category:categories.includes(b.category)?b.category:'Other',tag:String(b.tag||''),notes:String(b.notes||''),favorite:!!b.favorite,createdAt:Number(b.createdAt)||Date.now(),updatedAt:Date.now()};
      }).filter(b=>b&&b.title);
      bookmarks=[...bookmarks,...imported];save();render();notify(`Imported ${imported.length} bookmark${imported.length===1?'':'s'}.`);
    }catch(error){notify(error.message||'Could not import this file.');}
    event.target.value='';
  });
  $('year').textContent=new Date().getFullYear();
  render();
})();