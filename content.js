(() => {
  'use strict';
  if (globalThis.__textTunerV2) return;
  globalThis.__textTunerV2 = true;
  const api = globalThis.browser || globalThis.chrome;
  const root = document.documentElement;
  const key = 'tt2:' + location.origin;
  const known = api.runtime.getManifest().content_scripts.some(s => s.matches.some(p => {
    const u = new URL(p.replace('*://', 'https://').replace(/\*$/, ''));
    return u.hostname === location.hostname && location.pathname.startsWith(u.pathname);
  }));
  const PANEL = 'aside,nav,[role="navigation"],[data-testid*="sidebar" i],[id*="sidebar" i],[class*="sidebar" i],[data-testid*="message-nav" i],[class*="message-nav" i],[class*="message-navigator" i]';
  const FLOATING = '[role="menu"],[role="listbox"],[role="tooltip"],[role="dialog"],[data-popper-placement],[data-floating-ui-portal]';
  const protectedArea = 'pre,code,svg,canvas,video,iframe,.monaco-editor,.cm-editor,.CodeMirror,.katex,mjx-container';
  const marked = new Map();
  let active = false, observer = null, raf = 0, pending = new Set(), current = null;
  // Never strip minus signs: only negate a simple, explicitly horizontal translation.
  // Other transforms, CSS keyframes and JS-driven matrices are left alone.
  function mirrorSlide(value) {
    const m = /^translateX\(\s*([+-]?(?:\d+\.?\d*|\.\d+))(px|%|em|rem|vw|vh|dvw|svw|lvw)?\s*\)$/i.exec(value.trim());
    if (m && (m[2] || Number(m[1])===0)) return `translateX(${-Number(m[1])}${m[2] || 'px'})`;
    const multi=/^(translate(?:3d)?)\(\s*([+-]?(?:\d+\.?\d*|\.\d+))(px|%|em|rem|vw|vh)?\s*,\s*([^()]+)\)$/i.exec(value.trim());
    if(multi && (multi[3]||Number(multi[2])===0)) return `${multi[1]}(${-Number(multi[2])}${multi[3]||'px'}, ${multi[4]})`;
    return null;
  }
  function setVar(el, name, value) {
    if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value);
  }
  function clear(el) {
    for (const a of ['data-tt2-anchor','data-tt2-slide','data-tt2-origin']) el.removeAttribute(a);
    for (const p of ['--tt2-inset','--tt2-slide','--tt2-origin']) el.style.removeProperty(p);
    marked.delete(el);
  }
  function updateSlide(el) {
    // CSS transitions remain on the original element; keyframe animations are untouched.
    const raw = el.style.getPropertyValue('transform');
    const mirrored = raw && mirrorSlide(raw);
    const style = getComputedStyle(el);
    if (mirrored && style.animationName === 'none' && !el.style.getPropertyPriority('transform')) {
      setVar(el, '--tt2-slide', mirrored);
      if (!el.hasAttribute('data-tt2-slide')) el.setAttribute('data-tt2-slide', '');
    } else if (el.hasAttribute('data-tt2-slide')) {
      el.removeAttribute('data-tt2-slide'); el.style.removeProperty('--tt2-slide');
    }
    // Only explicitly horizontal origin values are changed; preserve the rest.
    const origin = el.style.transformOrigin;
    if (/^(left|right)(?:\s|$)/i.test(origin)) {
      setVar(el,'--tt2-origin',origin.replace(/^(left|right)/i, s=>s.toLowerCase()==='left'?'right':'left'));
      if (!el.hasAttribute('data-tt2-origin')) el.setAttribute('data-tt2-origin','');
    } else if (el.hasAttribute('data-tt2-origin')) {
      el.removeAttribute('data-tt2-origin'); el.style.removeProperty('--tt2-origin');
    }
  }
  function panelInfo(el) {
    if (!(el instanceof HTMLElement) || el.closest(FLOATING) || el.closest(protectedArea)) return null;
    const style = getComputedStyle(el);
    if (!['fixed','absolute'].includes(style.position)) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width < 16 || rect.width > innerWidth * .48 || rect.height < Math.min(innerHeight*.25, 160)) return null;
    // Only viewport-sized parents: don't mistake menus or local nested navigation for sidebars.
    const parent = style.position === 'fixed' ? null : el.offsetParent;
    const bounds = parent ? parent.getBoundingClientRect() : {left:0,right:innerWidth,width:innerWidth};
    if (bounds.width < innerWidth*.70) return null;
    const l = rect.left - bounds.left, r = bounds.right - rect.right;
    // Explicit inline physical anchors are useful even during a closed/offscreen state.
    const il = el.style.left, ir = el.style.right;
    const length = /^(?:0|[+-]?(?:\d+\.?\d*|\.\d+)(?:px|rem|em|%|vw))$/;
    const physical = (il && il!=='auto' && (!ir || ir==='auto') && length.test(il)) ? ['left',il] :
      (ir && ir!=='auto' && (!il || il==='auto') && length.test(ir)) ? ['right',ir] : null;
    if (physical) return {side:physical[0], inset:physical[1], explicit:true};
    if (Math.abs(l) <= 32 && r > 32) return {side:'left',inset:`${Math.max(0,l)}px`,explicit:false};
    if (Math.abs(r) <= 32 && l > 32) return {side:'right',inset:`${Math.max(0,r)}px`,explicit:false};
    return null;
  }
  function applyAnchor(el, info) {
    if (marked.has(el)) return;
    // A nested candidate inside an already moved panel must not move twice.
    if (el.parentElement?.closest('[data-tt2-anchor]')) return;
    const opposite=info.side==='left'?'right':'left';
    setVar(el,'--tt2-inset',info.inset);
    el.setAttribute('data-tt2-anchor',opposite);
    marked.set(el, info);
    updateSlide(el);
  }
  function baselineCandidates() {
    const results=[];
    for (const el of document.querySelectorAll(PANEL)) {
      const info=panelInfo(el); if (info) results.push([el,info]);
    }
    return results;
  }
  function refreshPanel(el) {
    if (!el.isConnected) { clear(el); return; }
    if (marked.has(el)) {
      const s=getComputedStyle(el);
      if (!['fixed','absolute'].includes(s.position) || el.closest(FLOATING)) { clear(el); return; }
      const info=marked.get(el);
      if (info.explicit) {
        const current=el.style[info.side];
        if (current && current!=='auto') setVar(el,'--tt2-inset',current);
      }
      updateSlide(el); return;
    }
    // For newly inserted panels only unambiguously physical inline anchors are mirrored.
    // Logical CSS already responds to direction. Do not move floating menus guessed by geometry.
    const info=panelInfo(el);
    if (info?.explicit) applyAnchor(el,info);
  }
  // DeepSeek has physical offsets mixed with logical CSS. Keep its document
  // direction native and mirror structural rows and horizontal alignment instead.
  const deepseek = location.hostname === 'chat.deepseek.com';
  const dsMarked = new Set();
  let dsBaseline = null;
  const dsAttrs = ['data-tt2-ds-row','data-tt2-ds-align','data-tt2-ds-self','data-tt2-ds-nav','data-tt2-ds-tooltip','data-tt2-ds-composer','data-tt2-ds-top-controls','data-tt2-ds-history-title','data-tt2-ds-history-spacing'];
  const dsProtected = protectedArea + ',.ds-markdown,.md-code-block,[role="math"],textarea,input,[contenteditable="true"],p,li,blockquote,table';
  function dsMark(el, attr, value) {
    if (value) { if (el.getAttribute(attr)!==value) el.setAttribute(attr,value); dsMarked.add(el); }
    else el.removeAttribute(attr);
  }
  function dsClear(el) {
    for (const attr of dsAttrs) el.removeAttribute(attr);
    for (const prop of ['--tt2-history-pr','--tt2-history-pl']) el.style.removeProperty(prop);
    dsMarked.delete(el);
  }
  function dsHistorySpacing(el) {
    // Capture the native physical padding once, before applying our CSS.
    if (el.hasAttribute('data-tt2-ds-history-spacing')) return;
    const cs=getComputedStyle(el);
    setVar(el,'--tt2-history-pr',cs.paddingRight);
    setVar(el,'--tt2-history-pl',cs.paddingLeft);
    dsMark(el,'data-tt2-ds-history-spacing','yes');
  }
  function dsHistory(el) {
    const row=el.closest('a._546d736');
    if (!row) return false;
    dsHistorySpacing(row);
    // Report-confirmed menu and overlay are absolutely positioned. Only
    // the native in-flow title is eligible; leave all controls untouched.
    const title=Array.from(row.children).find(c=>{
      const cs=getComputedStyle(c);
      return c instanceof HTMLElement && !c.matches('button,[role="button"],.ds-button,._254829d') && !['absolute','fixed'].includes(cs.position) && cs.display!=='none';
    });
    for (const old of row.querySelectorAll('[data-tt2-ds-history-title]')) {
      if(old!==title) {
        old.removeAttribute('data-tt2-ds-history-title');
        old.removeAttribute('data-tt2-ds-history-spacing');
        old.style.removeProperty('--tt2-history-pr');old.style.removeProperty('--tt2-history-pl');
      }
    }
    if(title) {dsHistorySpacing(title);dsMark(title,'data-tt2-ds-history-title','yes');}
    return true;
  }
  function dsAlign(value) {
    return ({'flex-start':'flex-end','flex-end':'flex-start','start':'end','end':'start','self-start':'self-end','self-end':'self-start','left':'right','right':'left'})[value] || null;
  }
  function dsLayout(el) {
    if (!(el instanceof HTMLElement) || el===root || el.closest(dsProtected)) return;
    // Read the site's original layout, not our own overrides. No class or
    // inline style of the site is overwritten; no nodes are reparented.
    for (const a of dsAttrs.slice(0,3)) el.removeAttribute(a);
    if(dsHistory(el)) return;
    // A rail is moved as a unit; never reverse its internal buttons/previews.
    if(el.parentElement?.closest('[data-tt2-ds-nav]')) return;
    const s=getComputedStyle(el), parent=el.parentElement;
    const flex=s.display==='flex'||s.display==='inline-flex';
    if(flex && el.children.length && !el.closest('[role="tooltip"]')) {
      const inFlow = Array.from(el.children).filter(child => {
        const cs = getComputedStyle(child);
        return cs.display !== 'none' && !['absolute','fixed'].includes(cs.position);
      });
      const containsEditor = !!el.querySelector('textarea,[contenteditable="true"]');
      // Don't reverse a single-child row or the editor's own enclosing row:
      // its physical padding/placeholder geometry must remain native.
      if(s.flexDirection==='row'||s.flexDirection==='row-reverse') {
        const shell = containsEditor && inFlow.length >= 2 && inFlow.some(child => {
          const r = child.getBoundingClientRect();
          return r.height >= innerHeight*.55 && !child.querySelector('textarea,[contenteditable="true"]');
        });
        if(inFlow.length>=2 && (!containsEditor || shell)) dsMark(el,'data-tt2-ds-row',s.flexDirection==='row'?'row-reverse':'row');
      }
      else dsMark(el,'data-tt2-ds-align',dsAlign(s.alignItems));
    }
    if(parent && !el.closest('[role="tooltip"]')) {
      const ps=getComputedStyle(parent);
      if(ps.display.includes('flex') && ps.flexDirection.startsWith('column')) dsMark(el,'data-tt2-ds-self',dsAlign(s.alignSelf));
    }
  }
  function dsBounds(el,s) {
    let p=el.offsetParent;
    if(s.position==='fixed') {
      p=null;
      // Fixed positioning may use a transformed/contained ancestor, not the viewport.
      for(let a=el.parentElement;a && a!==root;a=a.parentElement) {
        const c=getComputedStyle(a);
        if(c.transform!=='none'||c.perspective!=='none'||c.filter!=='none'||(c.backdropFilter&&c.backdropFilter!=='none')||/\b(layout|paint|strict|content)\b/.test(c.contain)||/\b(transform|perspective|filter|contain)\b/.test(c.willChange)||c.contentVisibility==='auto') {p=a;break;}
      }
    }
    return p?p.getBoundingClientRect():{left:0,right:innerWidth,width:innerWidth,top:0,bottom:innerHeight,height:innerHeight};
  }
  function dsPhysical(el) {
    if (!(el instanceof HTMLElement) || el.closest(dsProtected) || el.closest(FLOATING)) return null;
    const s=getComputedStyle(el);
    if(!['fixed','absolute'].includes(s.position)) return null;
    // Real DeepSeek report: the collapsed controls live inside a zero-width
    // sidebar slot. The shell moves that slot already; generic anchoring doubles it.
    if(el.closest('.dc04ec1d') || el.closest('.ca6d4be1')) return null;
    const r=el.getBoundingClientRect(), b=dsBounds(el,s);
    const named=el.matches(PANEL), namedNav=el.matches('[class*="message-nav" i],[data-testid*="message-nav" i],[class*="message-navigator" i]');
    const left=r.left-b.left,right=b.right-r.right;
    const localEdge = Math.abs(left)<80 || Math.abs(right)<80;
    const viewportEdge = Math.abs(r.left)<80 || Math.abs(innerWidth-r.right)<80;
    const clickable = el.matches('button,[role="button"],[tabindex]') || !!el.querySelector('button,[role="button"],[tabindex]');
    const narrowChildren = el.children.length>=1 && Array.from(el.children).some(c => {
      const q=c.getBoundingClientRect();return q.width>0 && q.width<=76 && q.height>0 && q.height<=48;
    });
    // Rail may be inside a centered conversation rather than against the viewport.
    // A one-message conversation can have exactly one marker.
    const rail=(r.width>0&&r.width<=76&&r.height>=4&&r.top>55&&r.bottom<innerHeight-45&&
      (clickable||narrowChildren||namedNav)&&(localEdge||viewportEdge)&&b.width>=Math.min(240,innerWidth*.45));
    if(b.width<innerWidth*.65 && !rail && !namedNav) return null;
    const sidebar=r.width>=100&&r.width<=Math.min(450,innerWidth*.8)&&r.height>innerHeight*.58&&(named||el.querySelector('.ds-button--icon'));
    const topControls=r.width>0&&r.width<=240&&r.height<=80&&r.top>=-10&&r.top<72&&(Math.abs(left)<64||Math.abs(right)<64)&&(el.matches('.ds-button--icon')||el.querySelector('.ds-button--icon'));
    if(!namedNav&&!rail&&!sidebar&&!named&&!topControls) return null;
    if (rail && !namedNav && (el.closest('.ds-markdown') || el.parentElement?.closest('[data-tt2-ds-composer]'))) return null;
    // Do not mistake a full-width header or a normal in-flow nav for a panel.
    if(r.width>innerWidth*.82 || (!rail&&!namedNav&&!topControls&&r.height<innerHeight*.45)) return null;
    const il=el.style.left,ir=el.style.right;
    const valid=v=>/^(?:0|[+-]?(?:\d+\.?\d*|\.\d+)(?:px|rem|em|%|vw))$/.test(v);
    let side,inset,explicit=false;
    if(valid(il)&&(!ir||ir==='auto')) {side='left';inset=il;explicit=true;}
    else if(valid(ir)&&(!il||il==='auto')) {side='right';inset=ir;explicit=true;}
    else if(Math.abs(left)<=80&&right>80) {side='left';inset=`${left}px`;}
    else if(Math.abs(right)<=80&&left>80) {side='right';inset=`${right}px`;}
    else if(sidebar&&r.right<=8) {side='left';inset='0px';}
    else if(sidebar&&r.left>=innerWidth-8) {side='right';inset='0px';}
    if(!side) return null;
    return {side,inset,explicit,rail:rail||namedNav};
  }
  function dsTooltip(el,side) {
    // Only positioned previews INSIDE the detected message rail, never its dots.
    for(const child of el.querySelectorAll('div,[role="tooltip"]')) {
      if(!(child instanceof HTMLElement)) continue;
      const s=getComputedStyle(child);
      if(s.position!=='absolute') continue;
      const r=child.getBoundingClientRect();
      const identified=child.matches('[role="tooltip"],[class*="tooltip" i],[class*="preview" i]') || (r.width>Math.max(76,el.getBoundingClientRect().width*1.5));
      if(identified) dsMark(child,'data-tt2-ds-tooltip',side==='right'?'right':'left');
    }
  }
  function dsAnchor(el,info) {
    if (!info || marked.has(el)) return;
    if (el.parentElement?.closest('[data-tt2-anchor]')) return;
    applyAnchor(el,info);
    if(info.rail&&marked.has(el)) {dsMark(el,'data-tt2-ds-nav',info.side==='right'?'left':'right');dsTooltip(el,info.side==='right'?'left':'right');}
  }
  function dsTopControls(el) {
    if(!el.matches('.ca6d4be1')) return;
    if(getComputedStyle(el).position==='fixed') dsMark(el,'data-tt2-ds-top-controls','yes');
    else el.removeAttribute('data-tt2-ds-top-controls');
  }
  function dsRefresh(el) {
    if(!(el instanceof HTMLElement)) return;
    if(!el.isConnected) {dsClear(el);if(marked.has(el))clear(el);return;}
    dsTopControls(el);
    if(marked.has(el)) {
      const info=marked.get(el), s=getComputedStyle(el);
      if(!['fixed','absolute'].includes(s.position)){clear(el);dsClear(el);}
      else {
        if(info.explicit && el.style[info.side] && el.style[info.side]!=='auto')setVar(el,'--tt2-inset',el.style[info.side]);
        updateSlide(el);
        if(info.rail)dsTooltip(el,info.side==='right'?'left':'right');
      }
    } else dsAnchor(el,dsPhysical(el));
    dsLayout(el);
    const rail=el.closest('[data-tt2-ds-nav]');
    if(rail&&rail!==el)dsTooltip(rail,rail.getAttribute('data-tt2-ds-nav'));
  }
  function dsMarkComposer() {
    for (const editor of document.querySelectorAll('textarea,[contenteditable="true"]')) {
      if (!(editor instanceof HTMLElement) || editor.closest(protectedArea)) continue;
      let el=editor.parentElement;
      for (let i=0; el && i<6; i++,el=el.parentElement) {
        const r=el.getBoundingClientRect();
        if (r.width<100 || r.height>Math.min(innerHeight*.45,360)) break;
        if (r.width>=editor.getBoundingClientRect().width*.85) dsMark(el,'data-tt2-ds-composer','yes');
      }
    }
  }
  function dsSnapshot() {
    // Diagnostic metadata only: no text, value, href, HTML, URL path or user data.
    const all = new Set();
    for (const e of document.querySelectorAll('textarea,[contenteditable="true"],.ds-button--icon,aside,nav,[role="navigation"],[data-tt2-anchor],[data-tt2-ds-nav]')) {
      let node=e; for(let i=0;node&&i<6;i++,node=node.parentElement) all.add(node);
    }
    for (const e of document.querySelectorAll('div')) {
      const r=e.getBoundingClientRect();
      if(r.width<=80 && r.width>0 && r.height>0 && r.top>55 && r.bottom<innerHeight-45) {
        const st=getComputedStyle(e);
        if (['absolute','fixed'].includes(st.position) || r.left<90 || innerWidth-r.right<90) { all.add(e); if(e.parentElement)all.add(e.parentElement); }
      }
    }
    // Prioritize visible nodes, marked elements and the structural shell over
    // hundreds of hidden history items. Capture positioned/narrow candidates
    // even when they have no semantic class, and include their parent signature.
    for(const e of document.querySelectorAll('body *')) {
      if(!(e instanceof HTMLElement)) continue;
      const r=e.getBoundingClientRect(), c=getComputedStyle(e);
      if((r.width>0&&r.height>0&&(['absolute','fixed'].includes(c.position)||r.width<=80)) || e.matches('.dc04ec1d,.ca6d4be1,.c3ecdb44,.b8812f16,[data-tt2-ds-nav]')) {
        all.add(e); if(e.parentElement)all.add(e.parentElement);
      }
    }
    const signature=e=>typeof e?.className==='string'?e.className.split(/\s+/).filter(x=>/^[a-zA-Z0-9_:-]{1,80}$/.test(x)).slice(0,10):[];
    const entries=Array.from(all).map(e=>{
      const r=e.getBoundingClientRect(), cs=getComputedStyle(e);
      const priority=(e.matches('.dc04ec1d,.ca6d4be1,.c3ecdb44,.b8812f16,[data-tt2-anchor],[data-tt2-ds-nav]')?100:0)+(r.width&&r.height?20:0)+(['absolute','fixed'].includes(cs.position)?10:0)+(r.width>0&&r.width<=80?5:0);
      return {priority, data:{tag:e.tagName, classes:signature(e), parentClasses:signature(e.parentElement), role:e.getAttribute('role'), children:e.children.length,
        box:[r.x,r.y,r.width,r.height].map(n=>Math.round(n)), position:cs.position, display:cs.display, direction:cs.direction, flex:cs.flexDirection, align:cs.alignItems, justify:cs.justifyContent, left:cs.left,right:cs.right, marginLeft:cs.marginLeft,marginRight:cs.marginRight,overflow:cs.overflow,visibility:cs.visibility,transform:cs.transform,contain:cs.contain,willChange:cs.willChange, marked:e.getAttribute('data-tt2-anchor'),nav:e.hasAttribute('data-tt2-ds-nav'),topControls:e.hasAttribute('data-tt2-ds-top-controls')}};
    });
    return entries.sort((a,b)=>b.priority-a.priority).slice(0,500).map(e=>e.data);
  }

  function dsEnable(mode,target) {
    dsBaseline = dsSnapshot();
    root.setAttribute('data-tt2-deepseek','');
    root.setAttribute('data-tt2-direction',target);
    active=true;current=mode;
    dsMarkComposer();
    const elements=Array.from(document.querySelectorAll('body, body *')).filter(e=>e instanceof HTMLElement);
    // Snapshot physical anchors before reversing rows; nested panels stay local.
    const anchors=elements.map(e=>[e,dsPhysical(e)]).filter(([,i])=>i);
    for(const [el,info] of anchors)dsAnchor(el,info);
    for(const el of elements) {dsLayout(el);dsTopControls(el);}
    startObserver();
  }

  function queue(el) {
    if (!(el instanceof Element)) return;
    if (deepseek) { pending.add(el); for(const child of el.querySelectorAll("*")) if(child instanceof HTMLElement)pending.add(child); if(el.parentElement)pending.add(el.parentElement); return; }
    if (el.matches(PANEL) || marked.has(el)) pending.add(el);
    for (const p of el.querySelectorAll(PANEL)) pending.add(p);
  }
  function schedule() {
    if (raf || !active) return;
    raf=requestAnimationFrame(()=>{
      raf=0; const batch=pending; pending=new Set();
      for (const el of batch) {if(deepseek)dsRefresh(el);else refreshPanel(el);}
      if(deepseek)for(const el of dsMarked)if(!el.isConnected)dsClear(el);
      for (const el of marked.keys()) if (!el.isConnected) clear(el);
    });
  }
  function startObserver() {
    observer=new MutationObserver(records=>{
      for (const m of records) {
        if (m.type==='childList') {for (const n of m.addedNodes) { queue(n); if(deepseek && n instanceof Element && (n.matches('textarea,[contenteditable="true"]')||n.querySelector('textarea,[contenteditable="true"]'))) dsMarkComposer(); } if(deepseek&&m.target instanceof HTMLElement)pending.add(m.target);}
        // React frequently changes class/style; only inspect the panel itself or its ancestor.
        else if (m.target instanceof Element && (deepseek||m.target.matches(PANEL)||marked.has(m.target))) {
          pending.add(m.target);
          if(deepseek && m.target.matches('.dc04ec1d,.c3ecdb44')) for(const control of m.target.querySelectorAll('.ca6d4be1')) pending.add(control);
        }
      }
      if (pending.size) schedule();
    });
    observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','hidden','dir']});
  }
  function disable() {
    active=false; observer?.disconnect(); observer=null;
    if (raf) cancelAnimationFrame(raf); raf=0; pending.clear();
    root.removeAttribute('data-tt2-direction');
    root.removeAttribute('data-tt2-deepseek');
    for(const el of Array.from(dsMarked))dsClear(el);
    for (const el of Array.from(marked.keys())) clear(el);
    current=null;
  }
  function enable(mode) {
    if (active && current===mode) return;
    disable();
    const original=getComputedStyle(root).direction;
    const target=mode==='reverse'?(original==='rtl'?'ltr':'rtl'):mode;
    if (target===original) {current=mode; return;}
    if(deepseek) {dsEnable(mode,target);return;}
    const before=baselineCandidates();
    root.setAttribute('data-tt2-direction',target);
    active=true; current=mode;
    // Snapshot once, then override only physical panels that didn't move naturally.
    for (const [el,info] of before) {
      const after=panelInfo(el);
      if (info.explicit || after?.side===info.side) applyAnchor(el,info);
    }
    startObserver();
  }
  function configure(value) {
    const mode=value?.mode || (known?'reverse':'off');
    if (!['reverse','rtl','ltr'].includes(mode)) disable(); else enable(mode);
  }
  api.storage.local.get(key).then(v=>configure(v[key])).catch(console.error);
  api.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&Object.hasOwn(changes,key)) configure(changes[key].newValue);});
  api.runtime.onMessage.addListener((msg, sender, sendResponse)=>{
    let result;
    if(msg?.type==='tt2:diagnostic') result={version:api.runtime.getManifest().version || '3.0.0',host:location.hostname,viewport:[innerWidth,innerHeight],active,mode:current||'off',before:dsBaseline,after:dsSnapshot()};
    else if(msg?.type==='tt2:status') result={active,mode:current||'off'};
    else if(msg?.type==='tt2:configure') {configure(msg.value); result={ok:true,active};}
    else return;
    if(typeof sendResponse==='function') {sendResponse(result); return;}
    return Promise.resolve(result); // synthetic test harness
  });
})();
