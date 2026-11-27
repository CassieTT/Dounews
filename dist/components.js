import { articles } from './data.js?v=20261127-name';

export const categories = [
  { id:'ai', label:'AI', en:'ARTIFICIAL INTELLIGENCE', title:'AI，创意的下一步。', desc:'从生成图像到共同思考，观察人与技术之间的新关系。' },
  { id:'brand', label:'品牌', en:'BRANDING', title:'品牌，不止一张面孔。', desc:'从视觉语言到真实体验，发现品牌与人的连接。' },
  { id:'ip', label:'IP 设计', en:'IP & CHARACTER', title:'角色之外，还有世界。', desc:'从轮廓、情绪到世界观，寻找角色真正的生命力。' },
  { id:'commerce', label:'电商', en:'E-COMMERCE', title:'让好设计，连接好生意。', desc:'在商品、内容与体验之间，发现新的设计可能。' },
];
export const categoryById = Object.fromEntries(categories.map(c=>[c.id,c]));
export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const assetSrc = src => /^https?:\/\//.test(src) ? src : '.' + src;
export const pad = value => String(value).padStart(2,'0');

export function Icon({ name, context='home' }={}) {
  const files = {search:'home-icon-search.svg',bookmark:'home-icon-bookmark.svg',menu:'mobile-icon-menu.svg',close:'search-icon-close.svg',largeSearch:'search-icon-search1.svg',emptyBookmark:'empty-icon-bookmark1.svg'};
  if(name==='search' && context==='mobile') return '<img class="icon" src="./icons/mobile-icon-search.svg" alt="" aria-hidden="true">';
  return `<img class="icon" src="./icons/${files[name]}" alt="" aria-hidden="true">`;
}

export function HeaderDesktop({ savedLabel='收藏 00', active='' }={}) {
  return `<header class="site-header" data-node-id="15:54">
    <a class="wordmark" href="#/" aria-label="DOUNEWS 首页">DOUNEWS</a>
    <nav class="desktop-nav" aria-label="主要导航">
      <a href="#/" ${active==='home'?'aria-current="page"':''}>发现</a>
      <a href="#/archive" ${active==='archive'?'aria-current="page"':''}>全部资讯</a>
      <a href="#/topics" ${active==='topics'?'aria-current="page"':''}>主题索引</a>
    </nav>
    <div class="header-actions"><a href="#/search" class="header-action" aria-label="搜索资讯">${Icon({name:'search'})}<span>搜索</span></a><a href="#/saved" class="header-action saved-link">${Icon({name:'bookmark'})}<span data-saved-label>${escapeHTML(savedLabel)}</span></a><button class="menu-button icon-button" type="button" data-action="menu" aria-label="打开网站菜单">${Icon({name:'menu'})}</button></div>
  </header>`;
}

export function ArticleCard({ article, saved=false, manage=false, eager=false }={}) {
  const a=article, c=categoryById[a.category];
  return `<article class="article-card" data-article="${a.id}" data-component="ArticleCard" style="--ratio:${a.ratio}">
    <div class="card-cover"><a href="#/story/${encodeURIComponent(a.id)}" tabindex="-1" aria-hidden="true"><img src="${assetSrc(a.image)}" width="329" height="${Math.round(329/a.ratio)}" alt="" loading="${eager?'eager':'lazy'}" decoding="async"></a>
      <button class="card-save ${saved?'is-saved':''} ${manage?'is-managing':''}" type="button" data-action="save" data-id="${a.id}" aria-pressed="${saved}" aria-label="${saved?'取消收藏':'收藏'}：${escapeHTML(a.title)}">${Icon({name:'bookmark'})}</button>
    </div>
    <div class="card-meta"><span>${escapeHTML(c.label)}<span class="card-readtime"> / ${escapeHTML(a.readTime)}</span></span><time datetime="${a.date.replaceAll('.','-')}"><span class="date-year">${a.date.slice(0,5)}</span>${a.date.slice(5)}</time></div>
    <h2 class="card-title"><a href="#/story/${encodeURIComponent(a.id)}">${escapeHTML(a.title)}</a></h2>
  </article>`;
}

export function FooterDesktop() {
  return `<footer class="site-footer" data-node-id="15:62"><span class="mono">© 2026 DOUNEWS</span><span class="footer-tagline">设计，正在发生。</span><a href="#top" data-action="top" class="mono">BACK TO TOP ↑</a></footer>`;
}

export function PageTitle({ kicker, title, description, count='' }) {
  return `<div class="page-heading"><p class="eyebrow">${escapeHTML(kicker)}</p><div class="page-heading-row"><h1>${escapeHTML(title)}</h1><span class="page-count mono">${escapeHTML(count)}</span></div><p class="page-description">${escapeHTML(description)}</p></div>`;
}

export function Filters({ active='all', destination='archive', sort='selected', sortable=true }={}) {
  return `<div class="filter-bar"><nav class="filters" aria-label="筛选内容板块"><a href="#/${destination==='home'?'':destination}" class="filter ${active==='all'?'active':''}" ${active==='all'?'aria-current="page"':''}>全部 <span>${articles.length}</span></a>${categories.map(c=>`<a href="#/topic/${c.id}" class="filter ${active===c.id?'active':''}" ${active===c.id?'aria-current="page"':''}>${c.label}<span>${pad(articles.filter(a=>a.category===c.id).length)}</span></a>`).join('')}</nav>${sortable?`<label class="sort-label"><span class="sr-only">资讯排序</span><select id="sort-select" aria-label="资讯排序"><option value="selected" ${sort==='selected'?'selected':''}>精选排序 ↓</option><option value="newest" ${sort==='newest'?'selected':''}>按最新发布 ↓</option><option value="oldest" ${sort==='oldest'?'selected':''}>按最早发布 ↑</option></select></label>`:''}</div>`;
}

export function EmptyState({ title, description, link='#/', label='去发现好设计 ↗', bookmark=false }) {
  return `<div class="empty-state">${bookmark?Icon({name:'emptyBookmark'}):'<span class="empty-mark mono">00</span>'}<h2>${escapeHTML(title)}</h2><p>${escapeHTML(description)}</p><a class="button button-dark" href="${link}">${escapeHTML(label)}</a></div>`;
}
