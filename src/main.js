import './app.css';
import './viewer-theme.css';

import MarkdownIt from 'markdown-it';
import anchor from 'markdown-it-anchor';
import footnote from 'markdown-it-footnote';
import mark from 'markdown-it-mark';
import taskLists from 'markdown-it-task-lists';
import texmath from 'markdown-it-texmath';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import DOMPurify from 'dompurify';
import mermaid from 'mermaid';
import { codeToHtml } from 'shiki';
import { transformerNotationDiff, transformerNotationHighlight, transformerNotationWordHighlight } from '@shikijs/transformers';

const $ = (selector) => document.querySelector(selector);
const savedTheme = (() => { try { return localStorage.getItem('morandi-reader-theme') === 'dark' ? 'dark' : 'light'; } catch { return 'light'; } })();
const isMobile = () => window.matchMedia('(max-width: 760px)').matches;
const state = { theme: savedTheme, file: null, files: [], objectUrls: new Map(), toc: [], sidebar: !isMobile(), renderVersion: 0 };
const iconPaths = {
  'folder-open':'<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v1H5a2 2 0 0 0-2 2z"/><path d="M3 12a2 2 0 0 1 2-2h16l-2 8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  moon:'<path d="M20.985 12.486A9 9 0 1 1 11.514 3.015a7 7 0 0 0 9.471 9.471"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
  printer:'<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/>',
  'file-text':'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8m-8 4h8"/>',
  'file-plus':'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h7"/><path d="M14 2v6h6M8 13h7m-7 4h5"/><path d="M19 15v6m-3-3h6"/>',
  'arrow-up':'<path d="m5 12 7-7 7 7M12 19V5"/>',
  'panel-left-close':'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18m8-12-3 3 3 3"/>',
  'panel-left-open':'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18m5-12 3 3-3 3"/>',
  'shield-check':'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11"/><path d="m9 12 2 2 4-4"/>',
  upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5m5-5v12"/>'
};
const icon = (name,size=18) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]||iconPaths['file-text']}</svg>`;
const createIcons = () => {};

$('#app').innerHTML = `
  <header class="topbar">
    <div class="topbar-leading"><button class="icon-btn compact header-sidebar-toggle" id="sidebar-toggle" title="显示/隐藏目录" aria-label="显示/隐藏目录">${icon('panel-left-close',18)}</button><a class="brand" href="./" aria-label="莫兰迪阅读器"><span class="brand-mark" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="4" y="4" width="56" height="56" rx="16" fill="#506956"/><path d="M18 17h19l10 10v20H18z" fill="#FBFDFB"/><path d="M37 17v11h10M25 36h15M25 42h15" fill="none" stroke="#7A5F52" stroke-width="3" stroke-linecap="round"/></svg></span><span class="brand-name" id="brand-name">莫兰迪阅读器</span></a></div>
    <div class="toolbar">
      <button class="icon-btn" id="open-file" title="打开 Markdown" aria-label="打开 Markdown">${icon('file-plus')}</button>
      <button class="icon-btn" id="theme-toggle" title="切换明暗模式" aria-label="切换明暗模式">${icon('moon')}</button>
      <span class="toolbar-divider"></span>
      <button class="icon-btn primary-icon" id="export-pdf" title="导出 PDF" aria-label="导出 PDF" disabled>${icon('printer')}</button>
    </div>
  </header>
  <input id="file-input" type="file" accept=".md,.markdown,.mdown,.mkd,text/markdown,text/plain" hidden />
  <input id="folder-input" type="file" webkitdirectory multiple hidden />
  <main class="workspace">
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-head"><span class="eyebrow">文档库</span><div class="sidebar-head-actions"><button class="subtle-btn" id="folder-open" title="打开文件夹" aria-label="打开文件夹">${icon('folder-open',16)}</button></div></div>
      <div class="library-list" id="library-list"><div class="library-empty">尚未添加文档</div></div>
      <div class="outline-head"><span class="eyebrow">文档目录</span><span class="outline-count" id="outline-count">0</span></div>
      <nav class="outline" id="outline"><div class="outline-empty">文档标题将显示在这里</div></nav>
      <div class="sidebar-foot"><span class="privacy-dot"></span><span>本地处理 · 不上传文件</span></div>
    </aside>
    <button class="sidebar-backdrop" id="sidebar-backdrop" type="button" aria-label="关闭目录"></button>
    <section class="reader-area">
      <div class="drop-overlay" id="drop-overlay"><div class="drop-card">${icon('upload',30)}<strong>放开以打开 Markdown</strong><span>文件在本地浏览器中读取</span></div></div>
      <div class="welcome" id="welcome">
        <div class="welcome-art"><div class="paper paper-back"></div><div class="paper paper-front"><span class="paper-line wide"></span><span class="paper-line"></span><span class="paper-line short"></span><span class="paper-heading"></span><span class="paper-line wide"></span><span class="paper-line"></span></div><span class="spark spark-one">✳</span><span class="spark spark-two">✦</span></div>
        <span class="eyebrow welcome-kicker">静心阅读 · 安放文字</span>
        <h1>让 Markdown，<em>安静地呈现。</em></h1>
        <p>打开本地文档，专注阅读。需要时，一键导出 PDF。</p>
        <button class="open-cta" id="welcome-open">${icon('folder-open',17)}<span>打开 Markdown 文件</span></button>
        <div class="welcome-note">${icon('shield-check',14)}<span>所有内容仅在当前浏览器中处理</span></div>
      </div>
      <article class="document markdown-body" id="document" hidden></article>
      <div class="reader-bottom" id="reader-bottom" hidden><span id="word-count"></span><span>莫兰迪花园</span></div>
    </section>
  </main>
  <button class="back-to-top" id="back-to-top" type="button" title="返回顶部" aria-label="返回顶部" hidden>${icon('arrow-up',19)}</button>
  <div class="toast" id="toast" role="status"></div>
`;

if (!state.sidebar) { $('#sidebar').classList.add('collapsed'); $('#sidebar-toggle').innerHTML = icon('panel-left-open', 17); }
const DB_NAME = 'morandi-markdown-viewer', DB_STORE = 'sessions', LIBRARY_KEY = 'document-library', LEGACY_KEY = 'last-session';
function openSessionDb() { return new Promise((resolve, reject) => { const req = indexedDB.open(DB_NAME, 1); req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(DB_STORE)) req.result.createObjectStore(DB_STORE); }; req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); }); }
const isMarkdownFile = file => /\.(md|markdown|mdown|mkd)$/i.test(file.name);
const filePath = file => file.webkitRelativePath || file.name;
const fileKey = file => filePath(file);
function readLibraryRecord(db) {
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(DB_STORE,'readonly'), store=tx.objectStore(DB_STORE);
    const req=store.get(LIBRARY_KEY);
    req.onsuccess=()=>{
      if(req.result) { resolve(req.result); return; }
      const legacy=store.get(LEGACY_KEY);
      legacy.onsuccess=()=>resolve(legacy.result ? {...legacy.result, migrated:true} : null);
      legacy.onerror=()=>reject(legacy.error);
    };
    req.onerror=()=>reject(req.error);
  });
}
let libraryWriteQueue=Promise.resolve();
function persistLibrary() {
  libraryWriteQueue=libraryWriteQueue.then(writeLibrarySnapshot,writeLibrarySnapshot);
  return libraryWriteQueue;
}
async function writeLibrarySnapshot() {
  let db;
  try {
    db=await openSessionDb();
    const files=await Promise.all(state.files.map(async file=>({
      name:file.name, relativePath:filePath(file), type:file.type||'',
      lastModified:file.lastModified||Date.now(), data:await file.arrayBuffer()
    })));
    const selectedPath=state.file?filePath(state.file):'';
    await new Promise((resolve,reject)=>{
      const tx=db.transaction(DB_STORE,'readwrite'), store=tx.objectStore(DB_STORE);
      if(files.length) store.put({files,selectedPath,savedAt:Date.now()},LIBRARY_KEY);
      else store.delete(LIBRARY_KEY);
      store.delete(LEGACY_KEY);
      tx.oncomplete=resolve; tx.onerror=()=>reject(tx.error); tx.onabort=()=>reject(tx.error);
    });
  } catch(error) {
    console.warn('IndexedDB library save failed',error);
    toast('文档已添加，但浏览器暂存失败：'+(error.name==='QuotaExceededError'?'存储空间不足':'请检查浏览器存储权限'));
  } finally { db?.close(); }
}
async function removeFromLibrary(file) {
  const key=fileKey(file);
  state.files=state.files.filter(item=>!isMarkdownFile(item)||fileKey(item)!==key);
  const url=state.objectUrls.get(file);
  if(url) { URL.revokeObjectURL(url); state.objectUrls.delete(file); }
  const remaining=state.files.filter(isMarkdownFile);
  if(!remaining.length) state.files=[];
  if(state.file===file) {
    state.file=remaining[0]||null;
    if(state.file) await renderDocument();
    else {
      state.renderVersion++;
      $('#document').hidden=true; $('#welcome').hidden=false; $('#reader-bottom').hidden=true;
      $('#export-pdf').disabled=true; $('#outline-count').textContent='0';
      $('#outline').innerHTML='<div class="outline-empty">文档标题将显示在这里</div>';
      $('#word-count').textContent=''; $('#brand-name').textContent='莫兰迪阅读器';
    }
  }
  renderLibrary();
  await persistLibrary();
}
function renderLibrary() {
  const list=$('#library-list');
  const docs=state.files.filter(isMarkdownFile);
  if(!docs.length) { list.innerHTML='<div class="library-empty">尚未添加文档</div>'; return; }
  list.innerHTML=docs.map((file,index)=>{
    const key=fileKey(file), active=file===state.file;
    const label=key.includes('/')?key:key;
    return '<div class="library-item'+(active?' active':'')+'" data-file-index="'+index+'">'+
      '<button class="library-file" type="button" data-library-open="'+index+'" title="'+escapeHtml(label)+'">'+
      '<span class="library-file-icon">'+icon('file-text',16)+'</span><span class="library-file-name">'+escapeHtml(label)+'</span></button>'+
      '<button class="library-remove" type="button" data-library-remove="'+index+'" title="从文档库移除" aria-label="从文档库移除 '+escapeHtml(file.name)+'">×</button></div>';
  }).join('');
  list.querySelectorAll('[data-library-open]').forEach(button=>button.addEventListener('click',()=>{
    const file=docs[Number(button.dataset.libraryOpen)];
    if(!file||file===state.file) return;
    state.file=file; renderLibrary(); renderDocument(); persistLibrary();
    if(isMobile()) setSidebarOpen(false);
  }));
  list.querySelectorAll('[data-library-remove]').forEach(button=>button.addEventListener('click',async()=>{
    const file=docs[Number(button.dataset.libraryRemove)];
    if(file) await removeFromLibrary(file);
  }));
}
async function restoreSession() {
  let db;
  try {
    db=await openSessionDb();
    const record=await readLibraryRecord(db);
    if(!record?.files?.length) return;
    state.files=record.files.map(item=>{
      const file=new File([item.data],item.name,{type:item.type,lastModified:item.lastModified});
      Object.defineProperty(file,'webkitRelativePath',{configurable:true,value:item.relativePath||item.name});
      return file;
    });
    const docs=state.files.filter(isMarkdownFile);
    state.file=docs.find(file=>filePath(file)===record.selectedPath)||docs[0]||null;
    if(record.migrated) await new Promise((resolve,reject)=>{
      const tx=db.transaction(DB_STORE,'readwrite'),store=tx.objectStore(DB_STORE);
      store.put({files:record.files,selectedPath:state.file?filePath(state.file):'',savedAt:record.savedAt||Date.now()},LIBRARY_KEY);
      store.delete(LEGACY_KEY); tx.oncomplete=resolve; tx.onerror=()=>reject(tx.error);
    });
    renderLibrary();
    if(state.file) await renderDocument();
  } catch(error) { console.warn('IndexedDB library restore failed',error); toast('文档库无法恢复，请重新打开文档'); }
  finally { db?.close(); }
}

function toast(message) { const el=$('#toast'); el.textContent=message; el.classList.add('show'); clearTimeout(el._timer); el._timer=setTimeout(()=>el.classList.remove('show'),2800); }
function setTheme(theme) {
  state.theme=theme;
  try { localStorage.setItem('morandi-reader-theme', theme); } catch (error) { console.warn('Theme preference could not be saved:', error); }
  document.body.classList.toggle('vscode-dark',theme==='dark');
  document.body.classList.toggle('vscode-light',theme==='light');
  document.documentElement.dataset.theme=theme;
  $('#theme-toggle').innerHTML=icon(theme==='light'?'moon':'sun');
  $('#theme-toggle').title=theme==='light'?'切换到暗色':'切换到浅色';
  document.querySelector('meta[name="theme-color"]').content=theme==='light'?'#FBFDFB':'#171717';
  const link=document.getElementById('markdown-theme');
  if(link) link.href=import.meta.env.BASE_URL+(theme==='light'?'themes/morandi-vscode.css':'themes/morandi-dark-vscode.css');
  if(state.file) renderDocument();
}
const themeLink=document.createElement('link'); themeLink.id='markdown-theme'; themeLink.rel='stylesheet'; themeLink.href='/themes/morandi-vscode.css'; document.head.append(themeLink);

function parseFrontmatter(source) {
  const match=source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if(!match) return { markdown:source, html:'' };
  const rows=match[1].split(/\r?\n/).map(line=>line.match(/^([\w-]+):\s*(.*)$/)).filter(Boolean)
    .map(([,key,value])=>`<tr><th>${escapeHtml(key)}</th><td>${escapeHtml(value.replace(/^["']|["']$/g,''))}</td></tr>`).join('');
  return { markdown:source.slice(match[0].length), html:rows?`<table class="frontmatter"><tbody>${rows}</tbody></table>`:'' };
}
function escapeHtml(s='') { return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function makeMarkdown() {
  const md=new MarkdownIt({html:true,linkify:true,breaks:false,typographer:false});
  md.use(anchor,{permalink:false})
    .use(footnote)
    .use(mark)
    .use(taskLists,{enabled:true,label:true})
    .use(texmath,{engine:katex,delimiters:'dollars',katexOptions:{throwOnError:false,strict:'ignore'}});
  return md;
}
const aliases={summary:'abstract',tldr:'abstract',hint:'tip',important:'tip',check:'success',done:'success',help:'question',faq:'question',caution:'warning',attention:'warning',fail:'failure',missing:'failure',error:'danger',cite:'quote'};
const calloutTitles={note:'说明',abstract:'摘要',info:'信息',todo:'待办',tip:'提示',success:'成功',question:'问题',warning:'警告',failure:'失败',danger:'危险',bug:'缺陷',example:'示例',quote:'引用',highlight:'重点'};
function transformCallouts(tokens, md) {
  for(let i=tokens.length-1;i>=0;i--) {
    if(tokens[i].type!=='blockquote_open') continue;
    let depth=1, close=-1;
    for(let j=i+1;j<tokens.length;j++) {
      if(tokens[j].type==='blockquote_open') depth++;
      if(tokens[j].type==='blockquote_close'&&--depth===0) { close=j; break; }
    }
    if(close<0) continue;
    let pOpen=-1, inlineIndex=-1, pClose=-1;
    for(let j=i+1;j<close;j++) {
      if(pOpen<0&&tokens[j].type==='paragraph_open') pOpen=j;
      else if(pOpen>=0&&inlineIndex<0&&tokens[j].type==='inline') inlineIndex=j;
      else if(inlineIndex>=0&&pClose<0&&tokens[j].type==='paragraph_close') { pClose=j; break; }
    }
    if(inlineIndex<0||pOpen<0||pClose<0) continue;
    const inline=tokens[inlineIndex], first=inline.content.split('\n')[0];
    const match=first.match(/^\s*\[!([\w-]+)\]([+-])?(?:\s+(.*))?\s*$/i);
    if(!match) continue;
    const raw=match[1].toLowerCase(), type=aliases[raw]||raw;
    const canonical=calloutTitles[type]?type:'note';
    const title=match[3]?.trim()||calloutTitles[type]||raw.toUpperCase();
    const iconMap={note:'✎',abstract:'▤',info:'ⓘ',todo:'□',tip:'✦',success:'✓',question:'?',warning:'⚠',failure:'✕',danger:'⚡',bug:'⌘',example:'◇',quote:'❝',highlight:'✧'};
    const glyph=iconMap[canonical]||'ⓘ';
    tokens[i].attrJoin('class',`mg-callout mg-callout-${canonical}`);
    tokens[i].attrSet('data-callout-title',title);
    tokens[i].attrSet('data-callout-icon',glyph);
    tokens[i].attrSet('data-callout-type',raw);
    const rest=inline.content.slice(first.length).replace(/^\s*\n?/,'');
    if(rest) {
      inline.content=rest;
      const parsed=md.parseInline(rest,{}).find(t=>t.type==='inline');
      inline.children=parsed?.children||[];
    } else {
      const count=pClose-pOpen+1;
      tokens.splice(pOpen,count);
      close-=count;
    }
    const fold=match[2];
    if(fold) {
      const detailsClass=`mg-callout-details mg-callout-details-${canonical}`;
      const open=fold==='+';
      const html=(content)=>({type:'html_block',tag:'',attrs:null,map:null,nesting:0,level:tokens[i].level||0,children:null,content,markup:'',info:'',meta:null,block:true,hidden:false});
      tokens.splice(close+1,0,html('</details>\n'));
      tokens.splice(i+1,0,html(`<summary><span class="mg-callout-icon" aria-hidden="true">${glyph}</span><span class="mg-callout-summary-title">${escapeHtml(title)}</span></summary>\n`));
      tokens.splice(i,0,html(`<details class="${detailsClass}" data-callout-type="${escapeHtml(raw)}"${open?' open':''}>\n`));
    }
  }
}
function removeDuplicateTocHeading(root) {
  const toc=root.querySelector('.md-toc');
  if(!toc) return;
  const normalize=value=>String(value||'').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g,'').replace(/[\s\u00a0]+/g,'').toLowerCase();
  const isTocLabel=element=>{
    if(!element||!element.matches('h1,h2,h3,h4,h5,h6,p,div')) return false;
    const label=normalize(element.textContent);
    return /^(?:目录)+$/.test(label)||label==='目录content'||label==='tableofcontents';
  };
  let cursor=toc.previousElementSibling;
  while(cursor) {
    if(isTocLabel(cursor)) {const previous=cursor.previousElementSibling;cursor.remove();cursor=previous;continue;}
    const text=normalize(cursor.textContent);
    const nestedHeading=[...cursor.querySelectorAll('h1,h2,h3,h4,h5,h6')].find(isTocLabel);
    const headingOnlyWrapper=nestedHeading&&text===normalize(nestedHeading.textContent);
    const emptyWrapper=!text&&!cursor.querySelector('img,svg,video,table,pre,code');
    const anchorOnly=cursor.matches('p,div')&&!text&&cursor.querySelector('a');
    if(headingOnlyWrapper||emptyWrapper||anchorOnly) {const previous=cursor.previousElementSibling;cursor.remove();cursor=previous;continue;}
    break;
  }
  // The visible TOC title is generated by .md-toc::before, not a DOM child.
  toc.querySelectorAll('.md-toc-title,h1,h2,h3,h4,h5,h6').forEach(element=>{
    if(element.matches('.md-toc-title')||isTocLabel(element)) element.remove();
  });
  [...toc.children].forEach(child=>{if(normalize(child.textContent)==='目录')child.remove();});
}
function buildToc(tokens) {
  const headings=[];
  const counters=[];
  // Remove a TOC label only when it is immediately before the [TOC] marker.
  for(let i=0;i<tokens.length;i++) {
    if(tokens[i].type!=='inline'||tokens[i].content.trim().toUpperCase()!=='[TOC]') continue;
    let close=i-1;
    while(close>=0&&tokens[close].type==='paragraph_open') close--;
    if(tokens[close]?.type!=='heading_close') continue;
    const open=close-2, inline=close-1;
    if(tokens[open]?.type!=='heading_open'||tokens[inline]?.type!=='inline') continue;
    const label=(tokens[inline].children||[]).map(t=>t.content||'').join('').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g,'').replace(/[\s\u00a0]+/g,'').toLowerCase();
    if(/^(?:目录)+$/.test(label)||label==='目录content'||label==='tableofcontents') {
      tokens.splice(open,3);
      i-=3;
    }
  }
  for(let i=0;i<tokens.length;i++) {
    if(tokens[i].type!=='heading_open') continue;
    const level=Number(tokens[i].tag.slice(1));
    if(level<2) continue;
    const inline=tokens[i+1];
    const text=(inline?.children||[]).map(t=>t.content||'').join('').trim();
    const id=tokens[i].attrGet('id');
    if(!id||!text) continue;
    for(let depth=2;depth<level;depth++) counters[depth]??=1;
    counters[level]=(counters[level]||0)+1;
    for(let depth=level+1;depth<counters.length;depth++) counters[depth]=0;
    counters.length=level+1;
    headings.push({id,text,level,number:counters.slice(2,level+1).join('.')});
  }
  state.toc=headings;
  return headings.length
    ? '<div class="md-toc"><ol>' + headings.map(h=>'<li class="level-'+h.level+'"><a href="#'+encodeURIComponent(h.id)+'"><span class="toc-number">'+h.number+'</span> '+escapeHtml(h.text)+'</a></li>').join('') + '</ol></div>'
    : '';
}
async function renderCode(token) {
  const info=(token.info||'').trim(), lang=(info.split(/\s+/)[0]||'text').toLowerCase();
  const file=info.match(/(?:^|\s)file=(?:"([^"]+)"|'([^']+)'|([^\s]+))/);
  if(lang==='mermaid') return `<div class="mermaid">${escapeHtml(token.content.trim())}</div>`;
  const transformers=[transformerNotationHighlight(),transformerNotationDiff({matchAlgorithm:'v3'}),transformerNotationWordHighlight()];
  let html;
  try { html=await codeToHtml(token.content,{lang,themes:{light:'min-light',dark:'night-owl'},defaultColor:false,transformers}); }
  catch { html=await codeToHtml(token.content,{lang:'text',themes:{light:'min-light',dark:'night-owl'},defaultColor:false,transformers}); }
  const filename=file?.[1]||file?.[2]||file?.[3];
  return filename?`<figure class="code-frame"><figcaption class="code-frame-header"><span class="code-frame-filename">${escapeHtml(filename)}</span><span class="code-frame-language">${escapeHtml(lang)}</span></figcaption>${html}</figure>`:html;
}
function resolveLocalImages(root) {
  for(const img of root.querySelectorAll('img[src]')) {
    const src=img.getAttribute('src'); if(!src||/^(https?:|data:|blob:|#)/i.test(src)) continue;
    const path=decodeURIComponent(src.split(/[?#]/)[0]).replace(/^\.\//,'');
    const base=state.file?.webkitRelativePath||state.file?.name||'';
    const dir=base.includes('/')?base.slice(0,base.lastIndexOf('/')+1):'';
    const candidates=[dir+path,path,path.split('/').pop()];
    const found=state.files.find(f=>candidates.includes(f.webkitRelativePath||f.name));
    if(found) img.src=objectUrl(found);
  }
}
function objectUrl(file) { if(!state.objectUrls.has(file)) state.objectUrls.set(file,URL.createObjectURL(file)); return state.objectUrls.get(file); }
async function renderDocument() {
  if(!state.file) return;
  const file=state.file, renderId=++state.renderVersion;
  try {
    const source=await file.text();
    if(renderId!==state.renderVersion) return;
    const fm=parseFrontmatter(source), md=makeMarkdown(), tokens=md.parse(fm.markdown,{});
    transformCallouts(tokens,md);
    const toc=buildToc(tokens);
    for(const token of tokens) if(token.type==='fence') { token.type='html_block'; token.content=await renderCode(token); token.tag=''; token.nesting=0; token.block=true; token.children=null; }
    const body=md.renderer.render(tokens,md.options,{});
    if(renderId!==state.renderVersion) return;
    const safe=DOMPurify.sanitize(fm.html+body,{ADD_TAGS:['foreignObject'],ADD_ATTR:['style','class','id','target','rel','data-callout-title','data-callout-icon','data-callout-type','open']});
    $('#document').innerHTML=safe.replace(/<p>\[TOC\]<\/p>/i,toc);
    resolveLocalImages($('#document'));
    $('#document').querySelectorAll('a[href^="http"]').forEach(a=>{a.target='_blank';a.rel='noopener noreferrer';});
    mermaid.initialize({startOnLoad:false,securityLevel:'strict',theme:state.theme==='dark'?'dark':'neutral',fontFamily:'inherit',flowchart:{htmlLabels:true,curve:'basis'}});
    await mermaid.run({nodes:$('#document').querySelectorAll('.mermaid')});
    if(renderId!==state.renderVersion) return;
    $('#welcome').hidden=true; $('#document').hidden=false; $('#reader-bottom').hidden=false;
    $('#export-pdf').disabled=false;
    renderLibrary();
    $('#word-count').textContent=`${source.length.toLocaleString()} 字符 · ${tokens.filter(t=>t.type==='heading_open').length} 个标题`;
    $('#outline-count').textContent=String(state.toc.length);
    $('#outline').innerHTML=state.toc.length?state.toc.map(h=>`<a class="outline-link level-${h.level}" href="#${encodeURIComponent(h.id)}" title="${escapeHtml(h.text)}"><span class="outline-number">${h.number}</span><span>${escapeHtml(h.text)}</span></a>`).join(''):'<div class="outline-empty">没有检测到标题</div>';
    $('#outline').querySelectorAll('a').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();const id=decodeURIComponent(a.hash.slice(1));document.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'});}));
    removeDuplicateTocHeading($('#document'));
    $('#brand-name').textContent=file.name;

  } catch(error) { if(renderId===state.renderVersion) { console.error(error); toast('渲染失败：'+error.message); } }
}
function openFiles(files) {
  const incoming=[...files]; if(!incoming.length) return;
  const markdownFiles=incoming.filter(isMarkdownFile);
  if(!markdownFiles.length) { toast('请选择 Markdown 文件'); return; }
  const known=new Map(state.files.map(file=>[fileKey(file),file]));
  incoming.forEach(file=>known.set(fileKey(file),file));
  state.files=[...known.values()];
  const mdFile=markdownFiles.find(file=>/^readme\.md$/i.test(file.name))||markdownFiles[0];
  state.file=state.files.find(file=>fileKey(file)===fileKey(mdFile))||mdFile;
  renderLibrary(); renderDocument(); persistLibrary();
}
$('#open-file').onclick=$('#welcome-open').onclick=()=>$('#file-input').click();
$('#file-input').onchange=e=>{openFiles(e.target.files);e.target.value='';};
$('#folder-open').onclick=()=>$('#folder-input').click();
$('#folder-input').onchange=e=>{openFiles(e.target.files);e.target.value='';};
$('#theme-toggle').onclick=()=>setTheme(state.theme==='light'?'dark':'light');
$('#export-pdf').onclick=async()=>{
  if(!state.file||$('#export-pdf').disabled) return;
  const folded=[...$('#document').querySelectorAll('details.mg-callout-details')].map(el=>({el,open:el.open}));
  const originalTitle=document.title;
  const filename=state.file.name.replace(/\.(md|markdown|mdown|mkd)$/i,'');
  folded.forEach(item=>{item.el.open=true;});
  document.title=filename||'Markdown';
  const restore=()=>{
    folded.forEach(item=>{item.el.open=item.open;});
    document.title=originalTitle;
  };
  window.addEventListener('afterprint',restore,{once:true});
  await document.fonts.ready;
  window.print();
};
function setSidebarOpen(open) { state.sidebar=open; $('#sidebar').classList.toggle('collapsed',!open); $('#sidebar-toggle').innerHTML=icon(open?'panel-left-close':'panel-left-open',18); $('#sidebar-toggle').title=open?'隐藏目录':'显示目录'; $('#sidebar-toggle').setAttribute('aria-label',$('#sidebar-toggle').title); $('#sidebar-backdrop').classList.toggle('visible',open&&isMobile()); document.body.classList.toggle('sidebar-open',open&&isMobile()); }
$('#sidebar-toggle').onclick=()=>setSidebarOpen(!state.sidebar);
$('#sidebar-backdrop').onclick=()=>setSidebarOpen(false);
$('#outline').addEventListener('click',e=>{ if(e.target.closest('a')&&isMobile()) setSidebarOpen(false); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&state.sidebar&&isMobile()) setSidebarOpen(false); });
const workspace=$('.reader-area');
workspace.addEventListener('dragover',e=>{e.preventDefault();$('#drop-overlay').classList.add('visible');});
workspace.addEventListener('dragleave',e=>{if(!workspace.contains(e.relatedTarget))$('#drop-overlay').classList.remove('visible');});
workspace.addEventListener('drop',e=>{e.preventDefault();$('#drop-overlay').classList.remove('visible');openFiles(e.dataTransfer.files);});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='o'){e.preventDefault();$('#file-input').click();} if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='p'&&state.file){e.preventDefault();$('#export-pdf').click();}});
const backToTop=$('#back-to-top');
function updateBackToTop() {
  const scrollTop=Math.max(window.scrollY||0,document.documentElement.scrollTop||0,$('.reader-area').scrollTop||0);
  backToTop.hidden=scrollTop<420;
}
window.addEventListener('scroll',updateBackToTop,{passive:true});
$('.reader-area').addEventListener('scroll',updateBackToTop,{passive:true});
backToTop.onclick=()=>window.scrollTo({top:0,behavior:'smooth'});
window.addEventListener('beforeunload',()=>state.objectUrls.forEach(URL.revokeObjectURL));
setTheme(state.theme);
restoreSession();
