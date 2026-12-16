import {workspaceRules} from './workspace.js';
import {personalRules} from './colors.js';
import {cleanLook} from './look.js';

const key='sc-workspace-refresh-style',attr='data-sc-personal-theme';
let workspace,colors,signature='';
export function externalScripts(){
  const other=document.getElementById(key);
  return {layoutExternal:!!other&&other!==workspace,
    colorsExternal:!!document.getElementById('sc-personal-theme-menu')||
      (!colors?.isConnected&&document.documentElement.hasAttribute(attr))};
}
export function styleSite(look){
  const root=document.documentElement,settings=cleanLook(look);
  const {layoutExternal,colorsExternal}=externalScripts();
  const next=JSON.stringify([settings,layoutExternal,colorsExternal]);
  if(next===signature)return;
  signature=next;
  if(!settings.refresh||layoutExternal)workspace?.remove();
  else if(!workspace?.isConnected){
    workspace=document.createElement('style');
    workspace.id=key;
    workspace.textContent=workspaceRules();
    document.head.append(workspace);
  }
  if(!settings.enabled||colorsExternal){
    if(colors?.isConnected){
      colors.remove();
      if(!colorsExternal)root.removeAttribute(attr);
    }
    return;
  }
  if(!colors?.isConnected){
    colors=document.createElement('style');
    colors.id='sc-companion-colors';
    document.head.append(colors);
  }
  colors.textContent=personalRules(settings);
  root.setAttribute(attr,settings.outlines?'outlined':'flat');
}
