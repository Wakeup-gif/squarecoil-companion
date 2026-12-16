import {cleanLook,presets,colorLabels} from './look.js';
import {el,button,icon} from './timer-ui.js';

// Website settings apply independently so a color choice never submits
// pending timer preferences or interrupts a running timer.
export function websiteSettings(parent,state,theme){
  const box=el('section',undefined,'website-settings');
  const top=el('div',undefined,'edit-head');
  top.append(icon('Settings'),el('b','Website appearance'),el('small','Auto-save'));
  const warn=el('p','','hint');
  const alert=el('p','','notice');alert.hidden=true;alert.setAttribute('role','alert');
  box.append(top,warn);
  let look=cleanLook(state.appearance),pending=0;
  const apply=async patch=>{
    look=cleanLook({...look,...patch});paint();pending++;
    try{
      const response=await chrome.runtime.sendMessage({type:'appearance',patch});
      if(!response?.appearance)throw Error(response?.error||'Settings could not be saved.');
      alert.hidden=true;
    }catch(e){alert.textContent=e.message;alert.hidden=false}
    finally{pending--}
  };
  function toggle(label,key,host=box){
    const line=el('label',label),n=el('input');
    n.type='checkbox';
    n.addEventListener('change',e=>{if(e.isTrusted)apply({[key]:n.checked})});
    line.append(n);host.append(line);return n;
  }
  const layout=toggle('Workspace Refresh','refresh');
  const enabled=toggle('Custom colors','enabled');
  const controls=el('div',undefined,'swatches');
  const group=el('div',undefined,'presets');
  const fields=[],buttons=[];
  for(const [name,values] of Object.entries(presets)){
    const n=button(name,()=>apply({enabled:true,...Object.fromEntries(Object.keys(colorLabels).map((k,i)=>[k,values[i]]))}));
    const preview=el('i');
    preview.style.background='linear-gradient(110deg,'+values[0]+' 34%,'+values[1]+' 34% 67%,'+values[3]+' 67%)';
    n.prepend(preview);group.append(n);buttons.push([n,values]);
  }
  box.append(group);
  for(const [k,[label,description]] of Object.entries(colorLabels)){
    const row=el('div',undefined,'color-entry'),swatch=el('input'),code=el('input');
    const name=el('span',label);name.title=description;
    swatch.type='color';swatch.setAttribute('aria-label',label+' color');
    code.type='text';code.spellcheck=false;code.maxLength=7;
    code.setAttribute('aria-label',label+' hex code');
    let frame=0;
    swatch.addEventListener('input',e=>{
      if(!e.isTrusted)return;
      code.value=swatch.value.toUpperCase();
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>apply({[k]:swatch.value}));
    });
    code.addEventListener('input',e=>{
      if(!e.isTrusted)return;
      const value=code.value.replace(/^#?/,'#').toUpperCase();
      const ok=/^#[0-9A-F]{6}$/.test(value);
      code.setAttribute('aria-invalid',String(!ok));
      if(ok)apply({[k]:value});
    });
    code.addEventListener('blur',()=>{code.value=look[k];code.removeAttribute('aria-invalid')});
    row.append(name,swatch,code);controls.append(row);
    fields.push([k,swatch,code]);
  }
  const outlines=toggle('Outlines','outlines',controls);
  const reset=button('Use site colors',()=>apply({enabled:false}),'site-colors');
  const contrastHint=el('p','Low contrast. Choose a different text or accent color.','notice');
  controls.append(contrastHint,reset);
  const drawer=el('div',undefined,'color-drawer'),inside=el('div');
  inside.append(controls);drawer.append(inside);box.append(drawer);
  const motion=toggle('Smooth transitions','motion');
  box.append(alert);parent.append(box);
  const luminance=hex=>hex.slice(1).match(/../g).reduce((sum,v,i)=>{
    const c=parseInt(v,16)/255;
    return sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  },.05);
  const contrast=(a,b)=>Math.max(luminance(a)/luminance(b),luminance(b)/luminance(a));
  function paint(){
    const layoutOwned=theme?.layoutExternal,colorsOwned=theme?.colorsExternal;
    layout.checked=look.refresh;enabled.checked=look.enabled;
    layout.disabled=!!layoutOwned;enabled.disabled=!!colorsOwned;
    group.hidden=!!colorsOwned;
    const external=[layoutOwned&&'Workspace Refresh',colorsOwned&&'Theme Menu'].filter(Boolean);
    warn.hidden=!external.length;
    warn.textContent=external.length?'Tampermonkey controls '+external.join(' and ')+'. Disable the matching script and refresh this page to use Companion instead.':'';
    motion.checked=look.motion;outlines.checked=look.outlines;
    drawer.inert=!look.enabled||!!colorsOwned;
    drawer.classList.toggle('open',!drawer.inert);
    for(const [n,values] of buttons)
      n.setAttribute('aria-pressed',String(look.enabled&&Object.keys(colorLabels).every((k,i)=>values[i]===look[k])));
    for(const [key,swatch,code] of fields){
      if(swatch.value.toUpperCase()!==look[key])swatch.value=look[key];
      if(code.getRootNode().activeElement!==code)code.value=look[key];
    }
    contrastHint.hidden=[look.app,look.surface].every(c=>contrast(c,look.text)>=4.5&&contrast(c,look.accent)>=3);
  }
  paint();
  return (settings,context)=>{
    if(pending||!box.isConnected)return;
    const next=cleanLook(settings);
    if(theme?.colorsExternal===context?.colorsExternal&&theme?.layoutExternal===context?.layoutExternal&&
       Object.keys(next).every(k=>look[k]===next[k]))return;
    look=next;theme=context;paint();
  };
}
