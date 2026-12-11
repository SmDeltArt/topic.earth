const KEY='topicEarthReadingPopupPositionV1';
export function mountReadingPopupPosition(panel){
  const header=panel.querySelector('.tts-vignette-header');let drag;
  const place=(left,top)=>{const rect=panel.getBoundingClientRect();panel.style.right='auto';panel.style.bottom='auto';panel.style.left=Math.max(4,Math.min(left,innerWidth-rect.width-4))+'px';panel.style.top=Math.max(4,Math.min(top,innerHeight-rect.height-4))+'px';};
  try{const saved=JSON.parse(localStorage.getItem(KEY));if(Number.isFinite(saved?.left)&&Number.isFinite(saved?.top))place(saved.left,saved.top);}catch{}
  const down=e=>{if(e.button!==0||e.target.closest('button'))return;const r=panel.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};header.setPointerCapture(e.pointerId);e.preventDefault();};
  const move=e=>{if(drag?.id===e.pointerId)place(e.clientX-drag.x,e.clientY-drag.y);};
  const up=e=>{if(drag?.id!==e.pointerId)return;drag=null;const r=panel.getBoundingClientRect();try{localStorage.setItem(KEY,JSON.stringify({left:r.left,top:r.top}));}catch{}};
  const resize=()=>{if(panel.style.left){const r=panel.getBoundingClientRect();place(r.left,r.top);}};
  header.style.cursor='move';header.style.touchAction='none';header.title='Drag to move';
  header.addEventListener('pointerdown',down);header.addEventListener('pointermove',move);header.addEventListener('pointerup',up);header.addEventListener('pointercancel',up);window.addEventListener('resize',resize);
  const grip=panel.querySelector('.tts-vignette-resize');let extension;
  const extend=height=>{const r=panel.getBoundingClientRect();place(r.left,r.top);panel.classList.add('is-height-expanded');panel.style.maxHeight='calc(100dvh - 8px)';panel.style.height=Math.min(height,innerHeight-panel.getBoundingClientRect().top-4)+'px';};
  grip?.addEventListener('pointerdown',e=>{if(e.button!==0)return;const r=panel.getBoundingClientRect();extension={id:e.pointerId,y:e.clientY,height:r.height,maximum:r.height};place(r.left,r.top);grip.setPointerCapture(e.pointerId);e.preventDefault();});
  grip?.addEventListener('pointermove',e=>{if(extension?.id!==e.pointerId)return;extension.maximum=Math.max(extension.maximum,extension.height+e.clientY-extension.y);extend(extension.maximum);});
  const stopExtension=e=>{if(extension?.id===e.pointerId)extension=null;};
  grip?.addEventListener('pointerup',stopExtension);grip?.addEventListener('pointercancel',stopExtension);
  grip?.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();extend(panel.getBoundingClientRect().height+40);}});
  const observer=new ResizeObserver(resize);observer.observe(panel);
  return ()=>{observer.disconnect();window.removeEventListener('resize',resize);};
}
