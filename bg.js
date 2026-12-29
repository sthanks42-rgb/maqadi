// خلفية الفواتير الطايرة وحركة 3D (زينة فقط)
"use strict";
(()=>{
  const layer=document.createElement("div");
  layer.className="sky";layer.setAttribute("aria-hidden","true");
  // [يمين %, فوق %, العرض, العمق, دوران Y, دوران Z, مدة الحركة]
  [[3,12,150,-260,34,-12,19],[82,8,170,-120,-30,10,23],[68,62,130,-320,-38,-8,21],[12,66,180,-90,28,9,25],
   [44,4,110,-460,18,14,27],[91,44,120,-380,-24,-16,18],[30,40,100,-540,40,6,29]].forEach(([x,y,w,z,ry,rz,t],i)=>{
    const r=document.createElement("div");r.className="rcpt";
    r.style.cssText=`right:${x}%;top:${y}%;width:${w}px;--z:${z}px;--ry:${ry}deg;--rz:${rz}deg;--t:${t}s;animation-delay:-${i*3}s`;
    r.innerHTML="<b></b>"+[72,55,84,48,66,78].map(n=>`<i style="--w:${n}%"></i>`).join("")+"<u></u>";
    layer.append(r);
  });
  document.body.prepend(layer);

  const scene=document.querySelector(".scene"),slip=scene&&scene.querySelector(".slip");
  if(!slip||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  addEventListener("pointermove",e=>{
    const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;
    slip.style.transform=`rotateY(${-14+x*22}deg) rotateX(${8-y*16}deg)`;
  },{passive:true});
})();
