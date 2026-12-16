// Transition the actual extension surface, never the host page or its controls.
const ease='cubic-bezier(.2,.8,.2,1)';
const frames=new WeakMap();
function rects(root){
  return new Map([...root.querySelectorAll('.tab-slot')].map(node=>
    [node.firstElementChild.getAttribute('aria-label'),node.getBoundingClientRect()]));
}
export function transition(root,paint,enabled){
  const allowed=enabled&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.toggle('still',!allowed);
  const before=root.getBoundingClientRect(),tabs=allowed?rects(root):null;
  const old=root.querySelector('nav button[aria-pressed=true]')?.textContent;
  const last=root.querySelector('.job-tab[aria-pressed=true]')?.getAttribute('aria-label');
  const prev=root.className;
  frames.get(root)?.cancel();
  paint();
  if(!allowed||root.hidden)return;
  if(!before.width){
    if(root.classList.contains('overlay'))
      root.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:180,easing:ease});
    return;
  }
  const after=root.getBoundingClientRect();
  const resized=Math.abs(after.height-before.height)>3||Math.abs(after.width-before.width)>3;
  const selected=root.querySelector('.job-tab[aria-pressed=true]')?.getAttribute('aria-label');
  const changed=old!==root.querySelector('nav button[aria-pressed=true]')?.textContent||prev!==root.className;
  if(resized&&root.classList.contains('overlay')){
    const a=root.animate([
      {height:before.height+'px',width:before.width+'px',overflow:'clip'},
      {height:after.height+'px',width:after.width+'px',overflow:'clip'}
    ],{duration:245,easing:ease});
    frames.set(root,a);
  }
  if(changed||last!==selected){
    const nodes=root.querySelectorAll(changed?'.page,.timer-editor,.tab-picker,header':'.hero,.dock-name,.mini-time');
    for(const n of nodes)n.animate([{opacity:.38,transform:'translateY(5px)'},{opacity:1,transform:'none'}],
      {duration:195,easing:ease});
  }
  if(!resized){
    for(const n of root.querySelectorAll('.tab-slot')){
      const start=tabs.get(n.firstElementChild.getAttribute('aria-label'));
      const shift=start?start.left-n.getBoundingClientRect().left:0;
      if(Math.abs(shift)>1||!start)
        n.animate([{transform:'translateX('+shift+'px)',opacity:start?1:0},{transform:'none',opacity:1}],
          {duration:195,easing:ease});
    }
  }
}
