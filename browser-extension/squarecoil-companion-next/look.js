export const defaults = {
  enabled: false,
  refresh: false,
  motion: true,
  outlines: true,
  app: '#131B2D',
  surface: '#1C273C',
  text: '#F8FAFC',
  accent: '#91A7FF',
};
export const colorLabels = {
  app: ['Page', 'Workspace background'],
  surface: ['Panels', 'Cards, menus and sidebar'],
  text: ['Text', 'Headings and body'],
  accent: ['Accent', 'Links and selection'],
};
export const presets = {
  Slate: ['#101217','#242933','#F5F7FB','#B1CAFF'],
  Pine: ['#0E1717','#203333','#F0F9F4','#79E1BC'],
  Iris: ['#181624','#302C42','#FAF7FF','#CBB7FF'],
  Paper: ['#E5EBF3','#FFFFFF','#19273A','#284DB1'],
};
const hex = value => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);

export function cleanLook(look){
  const valid={...defaults};
  for(const key of Object.keys(valid)){
    if(typeof defaults[key]==='boolean'){
      if(typeof look?.[key]==='boolean')valid[key]=look[key];
    }else if(hex(look?.[key]))valid[key]=look[key].toUpperCase();
  }
  return valid;
}
export function applyLookPatch(previous,patch){
  if(!patch||typeof patch!=='object'||Array.isArray(patch))throw Error('Invalid appearance setting.');
  const next=cleanLook(previous);
  for(const [k,v] of Object.entries(patch)){
    if(!Object.hasOwn(defaults,k)||(typeof defaults[k]==='boolean'?typeof v!=='boolean':!hex(v)))
      throw Error('Invalid appearance setting.');
    next[k]=v;
  }
  return cleanLook(next);
}
