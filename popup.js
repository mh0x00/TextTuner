'use strict';
const api = globalThis.browser || globalThis.chrome;
const toggle = document.querySelector('#toggle');
const status = document.querySelector('#status');
let tab, url, key, known;
function patternFor(u){return `${u.protocol}//${u.hostname}/*`;}
function isKnown(u){return KNOWN_PATTERNS.some(p=>{const a=new URL(p.replace('*://','https://').replace(/\*$/,''));return a.hostname===u.hostname&&u.pathname.startsWith(a.pathname);});}
async function initialize(){
  try{
    [tab] = await api.tabs.query({active:true,currentWindow:true});
    url = new URL(tab.url);
    if(!['https:','http:'].includes(url.protocol)) throw Error('unsupported');
    key = 'tt2:' + url.origin;
    known = isKnown(url);
    const stored = await api.storage.local.get(key);
    const mode = stored[key]?.mode || (known ? 'reverse' : 'off');
    const permitted = await api.permissions.contains({origins:[patternFor(url)]});
    toggle.checked = permitted && mode !== 'off';
    status.textContent = toggle.checked ? 'فعال' : 'غیرفعال';
    toggle.disabled = false;
  }catch(e){
    toggle.checked = false;
    toggle.disabled = true;
    status.textContent = 'این صفحه قابل تغییر نیست.';
  }
}
async function apply(enabled){
  if(!url || !tab) return;
  toggle.disabled = true;
  try{
    const mode = enabled ? 'reverse' : 'off';
    const pattern = patternFor(url);
    if(mode !== 'off'){
      const granted = await api.permissions.request({origins:[pattern]});
      if(!granted){ toggle.checked = false; status.textContent = 'اجازه دسترسی داده نشد.'; return; }
      if(!known){
        const id = 'tt2-' + url.protocol.slice(0,-1) + '-' + url.hostname.replace(/[^a-zA-Z0-9.-]/g,'-');
        const registered = await api.scripting.getRegisteredContentScripts({ids:[id]});
        if(!registered.length) await api.scripting.registerContentScripts([{id,matches:[pattern],js:['content.js'],css:['mirror.css'],runAt:'document_idle',persistAcrossSessions:true}]);
      }
    }
    const previous = await api.storage.local.get(key);
    await api.storage.local.set({[key]:{mode}});
    try{ await api.tabs.sendMessage(tab.id,{type:'tt2:configure',value:{mode}}); }
    catch(e){
      if(mode !== 'off'){
        try {
          await api.scripting.insertCSS({target:{tabId:tab.id},files:['mirror.css']});
          await api.scripting.executeScript({target:{tabId:tab.id},files:['content.js']});
        } catch (error) {
          if (previous[key]) await api.storage.local.set({[key]:previous[key]});
          else await api.storage.local.remove(key);
          throw error;
        }
      }
    }
    status.textContent = enabled ? 'فعال' : 'غیرفعال';
  }catch(e){
    toggle.checked = !enabled;
    status.textContent = 'اعمال تنظیم ممکن نشد.';
    toggle.parentElement.title = status.textContent;
  }finally{
    toggle.disabled = false;
  }
}
toggle.addEventListener('change',()=>apply(toggle.checked));
initialize();
