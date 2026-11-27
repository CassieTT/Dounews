import { updateBeijingClock } from './beijing-clock.js?v=20261127-name';
import { articles } from './data.js?v=20261127-name';
import { HeaderDesktop, ArticleCard, FooterDesktop, PageTitle, Filters, EmptyState, Icon, categories, categoryById, escapeHTML as esc, pad, assetSrc } from './components.js?v=20261127-name';

const app=document.querySelector('#app');
const menu=document.querySelector('#mobile-menu');
const savedKey='dounews-saved';
const knownIds=new Set(articles.map(a=>a.id));
let saved=[];
try { const value=JSON.parse(localStorage.getItem(savedKey)||'[]'); saved=Array.isArray(value)?[...new Set(value.filter(id=>knownIds.has(id)))]:[]; } catch {}
let manage=false, toastTimer, searchTimer;
const HOME_FEATURED=12;
const homeIds=articles.slice(0,HOME_FEATURED).map(a=>a.id);
const byIds=ids=>ids.map(id=>articles.find(a=>a.id===id)).filter(Boolean);
const isMobile=()=>window.innerWidth<=760;
const isSaved=id=>saved.includes(id);

function route() {
  const hash=location.hash.replace(/^#\/?/,'');
  const [path,query='']=hash.split('?');
  return {parts:path.split('/').filter(Boolean).map(p=>{try{return decodeURIComponent(p)}catch{return p}}),params:new URLSearchParams(query)};
}
function showToast(message) { const el=document.querySelector('#toast');el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),2400); }
function sorted(list,sort='selected') {
  if(sort==='newest')return [...list].sort((a,b)=>b.date.localeCompare(a.date)||articles.indexOf(a)-articles.indexOf(b));
  if(sort==='oldest')return [...list].sort((a,b)=>a.date.localeCompare(b.date)||articles.indexOf(a)-articles.indexOf(b));
  return list;
}
const GRID_PAGE=24;
const gridState=new WeakMap();
const gridObservers=new Set();
function grid(list,{large=false,home=false}={}) {
  return `<div class="masonry" data-masonry data-ids="${list.map(a=>a.id).join(',')}" data-large="${large}" data-home="${home}" aria-label="资讯卡片列表"></div>`;
}
function colsFor(large) { return isMobile()?2:window.innerWidth<=1100?3:large?3:4; }
function paintGrid(el) {
  const st=gridState.get(el);
  const columns=Array.from({length:st.cols},()=>[]);
  for(let i=0;i<st.rendered;i++){
    const a=articles.find(x=>x.id===st.ids[i]);
    if(a)columns[i%st.cols].push(ArticleCard({article:a,saved:isSaved(a.id),manage,eager:i<st.cols}));
  }
  el.innerHTML=columns.map(c=>`<div class="masonry-column">${c.join('')}</div>`).join('')
    +(st.rendered<st.ids.length?'<div class="masonry-sentinel" aria-hidden="true"></div>':'');
  bindSentinel(el);
}
function bindSentinel(el) {
  const st=gridState.get(el);
  if(st.io){st.io.disconnect();gridObservers.delete(st.io);}
  const sentinel=el.querySelector('.masonry-sentinel');
  if(!sentinel){st.io=null;return;}
  const io=new IntersectionObserver(entries=>{
    if(!entries.some(e=>e.isIntersecting))return;
    const s=gridState.get(el);
    if(!s)return;
    s.rendered=Math.min(s.rendered+GRID_PAGE,s.ids.length);
    paintGrid(el);
    if(s.rendered>=s.ids.length){s.io?.disconnect();gridObservers.delete(s.io);}
  },{rootMargin:'800px 0px'});
  st.io=io;gridObservers.add(io);io.observe(sentinel);
}
function renderGrids() {
  document.querySelectorAll('[data-masonry]').forEach(el=>{
    const large=el.dataset.large==='true';
    const cols=colsFor(large);
    const ids=el.dataset.ids.split(',');
    el.style.setProperty('--cols',cols);
    const prev=gridState.get(el);
    const rendered=prev?Math.min(prev.rendered,ids.length):Math.min(GRID_PAGE,ids.length);
    gridState.set(el,{ids,cols,rendered,io:prev?prev.io:null});
    paintGrid(el);
  });
}
const label=(left,right,extra='')=>`<div class="section-label ${extra}"><span>${left}</span><span class="mono">${right}</span></div>`;
const end=(message,more=true)=>`<div class="collection-end"><span>${esc(message)}</span>${more?'<a href="#/archive">继续探索全部资讯 ↗</a>':''}</div>`;
function homePage(params) {
  const sort=params.get('sort')||'selected';
  const list=sorted(byIds(homeIds),sort);
  return `<main id="main" class="home-page" tabindex="-1"><section class="home-intro" aria-labelledby="home-title"><div><p class="eyebrow desktop-eyebrow">A CLOSER LOOK AT DESIGN / DAILY EDIT</p><p class="eyebrow mobile-eyebrow">DOU / DAILY EDIT</p><h1 id="home-title"><span class="desktop-headline">Design News <time class="headline-date" data-beijing-date></time></span><span class="mobile-headline">设计，正在发生。</span></h1><div class="beijing-clock" role="group" aria-label="北京时间实时日期与时钟"><span class="clock-zone">北京时间 · UTC+8</span><time class="mobile-clock-date" data-beijing-date></time><time class="clock-digits" data-beijing-time></time></div></div><p class="intro-copy">AI、品牌、IP 与电商。<br>每一次浏览，都是一次发现。</p></section>${Filters({destination:'home',sort})}${label('最新收录','001 — '+pad(homeIds.length)+' / SELECTED STORIES')}${grid(list)}${end('已浏览全部 '+homeIds.length+' 篇精选资讯，前往全部资讯查看更多')}</main>`;
}
function archivePage(params) {
  const sort=params.get('sort')||'selected';
  const list=sorted(articles,sort);
  return `<main id="main" tabindex="-1">${PageTitle({kicker:'DOU / THE ARCHIVE',title:'全部资讯',description:'按主题自由浏览，收集那些值得反复回看的设计。',count:articles.length+' STORIES'})}${Filters({sort})}${label('THE FULL ARCHIVE',articles.length+' 篇资讯 · 2025.07 — 2026.11','archive-period')}${grid(list)}${end('已显示全部资讯 · 持续收录中',false)}</main>`;
}
function topicPage(id,params) {
  const c=categoryById[id];if(!c)return notFound();
  const list=sorted(articles.filter(a=>a.category===id),params.get('sort')||'selected');
  return `<main id="main" tabindex="-1">${PageTitle({kicker:pad(categories.indexOf(c)+1)+' / '+c.en,title:c.title,description:c.desc,count:pad(list.length)+' STORIES'})}${Filters({active:id,sort:params.get('sort')||'selected'})}<div style="height:24px"></div>${grid(list,{large:true})}<div class="topic-more"><p>继续浏览其他主题</p>${categories.filter(t=>t.id!==id).map(t=>`<a class="button" href="#/topic/${t.id}">${t.label} ↗</a>`).join('')}</div></main>`;
}
function searchResults(q) {
  const query=q.trim().normalize('NFKC').toLowerCase();
  const list=query?articles.filter(a=>`${a.title} ${a.dek} ${categoryById[a.category].label} ${categoryById[a.category].en}`.normalize('NFKC').toLowerCase().includes(query)):articles.slice(0,8);
  return `<div class="search-summary" aria-live="polite"><span>${query?'“'+esc(q.trim())+'” 的搜索结果':'从最新收录开始探索'}</span><span class="mono">${pad(list.length)} RESULTS</span></div><div class="search-suggestions"><span>也试试</span>${['AI','品牌','角色','包装'].map(s=>`<button type="button" class="button" data-action="suggest" data-query="${s}">${s}</button>`).join('')}</div>${list.length?grid(list,{large:!!query}):EmptyState({title:'没有找到相关资讯',description:'试试更简短的关键词，或浏览全部资讯。',link:'#/archive',label:'浏览全部资讯 ↗'})}`;
}
function searchPage(params) {
  const q=params.get('q')||'';
  return `<main id="main" class="search-page" tabindex="-1"><p class="eyebrow">DOU / SEARCH THE ARCHIVE</p><form class="search-field" role="search" id="search-form">${Icon({name:'largeSearch'})}<label class="sr-only" for="search-input">搜索资讯关键词</label><input id="search-input" name="q" type="search" autocomplete="off" maxlength="100" placeholder="搜索设计、品牌、AI…" value="${esc(q)}"><button type="button" class="icon-button" data-action="clear-search" aria-label="清空搜索">${Icon({name:'close'})}</button></form><div id="search-results">${searchResults(q)}</div></main>`;
}
function savedPage() {
  const list=byIds([...saved].reverse());
  const title=PageTitle({kicker:'DOU / PERSONAL COLLECTION',title:list.length?'留住灵感。':'我的收藏',description:list.length?'把值得回看的内容留在这里，慢慢整理你的设计线索。':'把值得回看的内容留在这里。',count:pad(list.length)+' SAVED'});
  if(!list.length)return `<main id="main" tabindex="-1">${title}${EmptyState({title:'第一条灵感，等你收藏。',description:'阅读文章时点击收藏，即可在这里找到。',bookmark:true})}<h2 class="recommend-heading">先从这些内容开始</h2>${grid(articles.slice(0,4))}</main>`;
  return `<main id="main" tabindex="-1">${title}<div class="saved-controls"><span>全部收藏 ${pad(list.length)}</span><button type="button" data-action="manage" aria-pressed="${manage}">按收藏时间 ↓　 ${manage?'完成编辑':'编辑收藏'}</button></div>${grid(list)}${end('已收藏 '+list.length+' 篇资讯')}</main>`;
}
function paragraph(block) {
  if(typeof block==='string')return `<p>${esc(block)}</p>`;
  if(block.type==='paragraph'||block.type==='text')return `<p>${esc(block.text)}</p>`;
  if(block.type==='heading')return `<h2>${esc(block.text)}</h2>`;
  if(block.type==='quote')return `<blockquote>${esc(block.text)}</blockquote>`;
  return '';
}
const playBadge='<span class="play-badge" aria-hidden="true"></span>';
function media(block) {
  if(block.type==='gallery')return `<figure class="reading-gallery"><div class="reading-gallery-images">${block.images.map(im=>{const image=typeof im==='string'?{src:im}:im;return `<img src="${assetSrc(image.src)}" alt="${esc(image.alt||'')}" loading="lazy">`;}).join('')}</div>${block.caption?`<figcaption>${esc(block.caption)}</figcaption>`:''}</figure>`;
  if(block.type==='image')return `<figure class="reading-media"><img src="${assetSrc(block.src)}" alt="${esc(block.alt||'')}" loading="lazy">${block.caption?`<figcaption>${esc(block.caption)}</figcaption>`:''}</figure>`;
  if(block.type==='video')return `<figure class="reading-media"><video controls playsinline preload="metadata" src="${esc(block.src)}" ${block.poster?`poster="${assetSrc(block.poster)}"`:''}></video>${block.caption?`<figcaption>${esc(block.caption)}</figcaption>`:''}</figure>`;
  if(block.type==='videoLink'){
    const name=esc(block.name||'视频');
    const inner=block.poster
      ? `<img src="${assetSrc(block.poster)}" alt="${name}" loading="lazy"><span class="video-overlay">${playBadge}<span class="video-name">${name}</span></span>`
      : `<span class="video-placeholder">${playBadge}<span class="video-name">${name}</span></span>`;
    return `<figure class="reading-media video-link"><a href="${esc(block.url)}" target="_blank" rel="noopener noreferrer">${inner}</a><figcaption>点击在飞书中观看视频</figcaption></figure>`;
  }
  if(block.type==='fileLinks')return `<div class="reading-filelinks">${block.items.map(f=>`<a class="file-link" href="${esc(f.url)}" target="_blank" rel="noopener noreferrer"><span class="file-tag">附件</span><span class="file-name">${esc(f.name)}</span><span class="file-go">在飞书打开 ↗</span></a>`).join('')}</div>`;
  if(block.type==='links')return `<div class="reading-links"><p class="links-title">延伸链接</p>${block.items.map(u=>`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u)}</a>`).join('')}</div>`;
  return '';
}
function storyPage(id) {
  const a=articles.find(a=>a.id===id);if(!a)return notFound();
  const c=categoryById[a.category],blocks=a.content||a.body||[];
  const prose=blocks.filter(b=>typeof b==='string'||['paragraph','text','heading','quote'].includes(b.type));
  const mediaBlocks=blocks.filter(b=>typeof b==='object'&&['gallery','image','video','videoLink','fileLinks','links'].includes(b.type));
  const hasGallery=mediaBlocks.length>0;
  const opening=hasGallery?prose.slice(0,2):prose;
  const conclusion=hasGallery?prose.slice(2):[];
  const related=[...articles.filter(t=>t.category===a.category&&t.id!==id),...articles.filter(t=>t.category!==a.category)].slice(0,4);
  const openingHTML=`<div class="reading-section">${opening.map(paragraph).join('')}</div>`;
  const conclusionHTML=conclusion.length?`<section class="reading-section">${conclusion.map(paragraph).join('')}</section>`:'';
  return `<main id="main" class="story-page reading-page" tabindex="-1"><nav class="story-breadcrumb" aria-label="文章位置"><span><a href="#/archive">全部资讯</a> / <a href="#/topic/${c.id}">${esc(c.label)}</a></span></nav><article class="reading-flow"><header class="reading-header"><p class="reading-meta">${esc(c.label)} / <time datetime="${a.date.replaceAll('.','-')}">${a.date}</time></p><h1>${esc(a.title)}</h1><p class="reading-byline">${esc(a.author)} · ${parseInt(a.readTime,10)} 分钟阅读</p><p class="reading-summary">${esc(a.dek)}</p></header><img class="reading-cover" src="${assetSrc(a.image)}" alt="${esc(a.title)}" width="800" height="533" fetchpriority="high">${openingHTML}${mediaBlocks.map(media).join('')}${conclusionHTML}<div class="reading-actions" aria-label="文章操作"><button type="button" class="reading-action" data-action="save" data-id="${a.id}" aria-pressed="${isSaved(a.id)}">${isSaved(a.id)?'已收藏':'收藏文章'}</button><button type="button" class="reading-action" data-action="share" data-id="${a.id}">分享文章</button></div></article><section class="story-related" aria-labelledby="related-title"><div class="related-heading"><h2 id="related-title">继续发现</h2><span class="mono">MORE TO EXPLORE</span></div>${grid(related)}</section></main>`;
}
function topicsPage() {
  return `<main id="main" tabindex="-1">${PageTitle({kicker:'DOU / THE INDEX',title:'每一种设计，都值得靠近。',description:'四个主题，不同视角。找到你感兴趣的设计线索。',count:'04 TOPICS'})}<div class="topic-index">${categories.map(c=>{const list=articles.filter(a=>a.category===c.id);return `<a class="topic-index-card" href="#/topic/${c.id}"><img src="${assetSrc(list[0].image)}" alt="" width="640" height="480"><div class="topic-index-copy"><div class="topic-index-heading"><h2>${esc(c.label)}</h2><span class="mono">${pad(list.length)} STORIES</span></div><p>${esc(c.desc)}</p></div></a>`;}).join('')}</div></main>`;
}
function notFound() { return `<main id="main" tabindex="-1">${PageTitle({kicker:'DOU / 404',title:'这条线索暂时找不到。',description:'页面可能已移动，回到发现页继续浏览。'})}${EmptyState({title:'还有更多设计，等你发现。',description:'从最新收录的内容开始。'})}</main>`; }
function render({scroll=true,focus=true}={}) {
  const {parts,params}=route(),kind=parts[0]||'home';
  let content,title='DOUNEWS';
  if(kind==='home')content=homePage(params);
  else if(kind==='archive'){content=archivePage(params);title='全部资讯 — DOUNEWS';}
  else if(kind==='topic'){content=topicPage(parts[1],params);title=(categoryById[parts[1]]?.label||'主题')+' — DOUNEWS';}
  else if(kind==='search'){content=searchPage(params);title='搜索资讯 — DOUNEWS';}
  else if(kind==='saved'){content=savedPage();title='我的收藏 — DOUNEWS';}
  else if(kind==='story'){content=storyPage(parts[1]);title=(articles.find(a=>a.id===parts[1])?.title||'资讯')+' — DOUNEWS';}
  else if(kind==='topics'){content=topicsPage();title='主题索引 — DOUNEWS';}
  else content=notFound();
  document.title=title;
  gridObservers.forEach(io=>io.disconnect());gridObservers.clear();
  app.innerHTML=HeaderDesktop({savedLabel:'收藏 '+pad(saved.length),active:kind})+content+FooterDesktop();
  renderGrids();
  updateBeijingClock();
  if(scroll)window.scrollTo({top:0,behavior:'instant'});
  if(kind==='search'&&focus)document.querySelector('#search-input')?.focus({preventScroll:true});
  else if(focus)document.querySelector('#main')?.focus({preventScroll:true});
}
function updateSearch(query) {
  const url=new URL(location.href);url.hash='/search'+(query?'?q='+encodeURIComponent(query):'');history.replaceState(null,'',url);
  document.querySelector('#search-results').innerHTML=searchResults(query);renderGrids();
}
function toggleSave(id) {
  if(!knownIds.has(id))return;
  const existing=isSaved(id);saved=existing?saved.filter(x=>x!==id):[...saved,id];
  let persistent=true;try{localStorage.setItem(savedKey,JSON.stringify(saved))}catch{persistent=false}
  const r=route();
  if(r.parts[0]==='saved')render({scroll:false,focus:false});
  else{
    document.querySelectorAll('[data-saved-label]').forEach(el=>el.textContent='收藏 '+pad(saved.length));
    document.querySelectorAll('[data-action="save"]').forEach(button=>{if(button.dataset.id!==id)return;button.setAttribute('aria-pressed',String(!existing));if(button.classList.contains('card-save')){button.classList.toggle('is-saved',!existing);button.setAttribute('aria-label',(!existing?'取消收藏':'收藏')+'：'+articles.find(a=>a.id===id).title)}else button.textContent=!existing?'已收藏':'收藏文章';});
  }
  showToast(persistent?(existing?'已取消收藏':'已加入收藏'):'已更新收藏，当前浏览器无法持久保存');
}
/* ---------- Image lightbox: full-size viewer with gallery navigation ---------- */
const lightbox={el:null,items:[],index:0,
  open(items,index){
    this.items=items;this.index=index;
    if(!this.el){
      this.el=document.createElement('div');
      this.el.className='lightbox';
      this.el.setAttribute('role','dialog');
      this.el.setAttribute('aria-modal','true');
      this.el.setAttribute('aria-label','图片查看器');
      this.el.hidden=true;
      this.el.innerHTML='<button type="button" class="lightbox-btn lightbox-close" data-lb="close" aria-label="关闭图片">×</button><button type="button" class="lightbox-btn lightbox-prev" data-lb="prev" aria-label="上一张">‹</button><figure class="lightbox-figure"><img data-lb="img" alt=""><figcaption data-lb="caption"></figcaption></figure><button type="button" class="lightbox-btn lightbox-next" data-lb="next" aria-label="下一张">›</button>';
      document.body.appendChild(this.el);
    }
    this.el.hidden=false;
    document.body.style.overflow='hidden';
    this.paint();
  },
  paint(){
    const item=this.items[this.index];
    const img=this.el.querySelector('[data-lb="img"]');
    img.src=item.src;img.alt=item.alt||'';
    const caption=this.el.querySelector('[data-lb="caption"]');
    caption.textContent=this.items.length>1?`${this.index+1} / ${this.items.length}${item.alt?' · '+item.alt:''}`:(item.alt||'');
    this.el.querySelector('[data-lb="prev"]').hidden=this.items.length<2;
    this.el.querySelector('[data-lb="next"]').hidden=this.items.length<2;
  },
  move(delta){if(this.items.length<2)return;this.index=(this.index+delta+this.items.length)%this.items.length;this.paint();},
  close(){if(!this.el||this.el.hidden)return;this.el.hidden=true;this.items=[];document.body.style.overflow='';}
};
document.addEventListener('click',event=>{
  if(lightbox.el&&!lightbox.el.hidden){
    const lbAction=event.target.closest('[data-lb]');
    if(lbAction){
      const act=lbAction.dataset.lb;
      if(act==='close')lightbox.close();
      if(act==='prev')lightbox.move(-1);
      if(act==='next')lightbox.move(1);
      return;
    }
    if(event.target===lightbox.el){lightbox.close();return;}
  }
  const target=event.target.closest('.reading-gallery-images img, .reading-media img, .reading-cover');
  if(!target||target.closest('.video-link'))return;
  const gallery=target.closest('.reading-gallery-images');
  const nodes=gallery?Array.from(gallery.querySelectorAll('img')):[target];
  const items=nodes.map(n=>({src:n.currentSrc||n.src,alt:n.alt||''}));
  lightbox.open(items,Math.max(0,nodes.indexOf(target)));
});
document.addEventListener('keydown',event=>{
  if(!lightbox.el||lightbox.el.hidden)return;
  if(event.key==='Escape')lightbox.close();
  if(event.key==='ArrowLeft')lightbox.move(-1);
  if(event.key==='ArrowRight')lightbox.move(1);
});
document.addEventListener('click',async event=>{
  if(event.target.closest('.skip-link')){event.preventDefault();document.querySelector('#main')?.focus();document.querySelector('#main')?.scrollIntoView();return;}
  const action=event.target.closest('[data-action]');
  if(action){
    const type=action.dataset.action;
    if(type==='save')toggleSave(action.dataset.id);
    if(type==='menu'){menu.showModal();document.body.style.overflow='hidden';}
    if(type==='close-menu')menu.close();
    if(type==='top'){event.preventDefault();window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
    if(type==='clear-search'){clearTimeout(searchTimer);const input=document.querySelector('#search-input');input.value='';updateSearch('');input.focus();}
    if(type==='suggest'){clearTimeout(searchTimer);const input=document.querySelector('#search-input');input.value=action.dataset.query;updateSearch(input.value);input.focus();}
    if(type==='manage'){manage=!manage;render({scroll:false,focus:false});}
    if(type==='share'){const url=new URL(location.href);url.hash='/story/'+encodeURIComponent(action.dataset.id);try{await navigator.clipboard.writeText(url.href);showToast('文章链接已复制')}catch{showToast('请复制浏览器地址栏中的文章链接')}}
  }
  if(event.target.closest('#mobile-menu a')){if(menu.open)menu.close();}
});
document.addEventListener('input',event=>{if(event.target.id==='search-input'){clearTimeout(searchTimer);searchTimer=setTimeout(()=>updateSearch(event.target.value),150);}});
document.addEventListener('submit',event=>{if(event.target.id==='search-form'){event.preventDefault();clearTimeout(searchTimer);updateSearch(document.querySelector('#search-input').value);}});
document.addEventListener('change',event=>{if(event.target.id==='sort-select'){const {parts,params}=route();params.set('sort',event.target.value);location.hash='/'+parts.join('/')+'?'+params;}});
document.addEventListener('keydown',event=>{if(event.key==='/'&&!event.metaKey&&!event.ctrlKey&&!['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName)&&!menu.open){event.preventDefault();location.hash='/search';if(route().parts[0]==='search')document.querySelector('#search-input')?.focus();}});
menu.addEventListener('close',()=>document.body.style.overflow='');
window.addEventListener('hashchange',()=>{clearTimeout(searchTimer);if(menu.open)menu.close();lightbox.close();render();});
window.addEventListener('storage',event=>{if(event.key===savedKey){try{const v=JSON.parse(event.newValue||'[]');saved=Array.isArray(v)?v.filter(id=>knownIds.has(id)):[]}catch{saved=[]}render({scroll:false,focus:false});}});
let width=window.innerWidth,resizeTimer;
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(width!==window.innerWidth){width=window.innerWidth;renderGrids();}},100);});
render({scroll:false,focus:false});
// Expose the site only through normal page controls; all content stays local to this static app.

// One clock for all routes; always read wall time so sleep and background tabs cannot cause drift.
setInterval(updateBeijingClock, 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) updateBeijingClock(); });
window.addEventListener('pageshow', updateBeijingClock);
