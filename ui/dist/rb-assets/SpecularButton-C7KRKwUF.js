import{i as e,t}from"./react-vendor-DOy1PWUh.js";var n=e(),r=t(),i=24,a=Math.PI*2,o=`#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`,s=`#version 300 es
precision highp float;
uniform vec2 uCenter;
uniform vec2 uHalf;
uniform float uRadius;
uniform float uPx;
uniform float uSpot;
uniform vec2 uEntry;
uniform vec3 uLineColor;
uniform vec3 uBaseColor;
uniform float uIntensity;
uniform vec2 uWindow;
uniform float uThickness;
uniform float uGlow;
out vec4 outColor;

float roundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float loopPosition(vec2 p, vec2 b, float r) {
  vec2 inner = b - r;
  float arc = 1.5707963 * r;
  float quarter = inner.x + inner.y + arc;
  vec2 a = abs(p);
  vec2 q = a - inner;
  float s = q.x > 0.0 && q.y > 0.0
    ? inner.y + atan(q.y, q.x) * r
    : (q.x > q.y ? min(a.y, inner.y) : inner.y + arc + inner.x - min(a.x, inner.x));
  if (p.x < 0.0) s = p.y >= 0.0 ? 2.0 * quarter - s : 2.0 * quarter + s;
  else if (p.y < 0.0) s = 4.0 * quarter - s;
  return s / max(4.0 * quarter, 0.0001);
}

float lobe(float position, float center) {
  float gap = abs(fract(position - center + 0.5) - 0.5);
  return 1.0 - smoothstep(uWindow.x, uWindow.x + uWindow.y, gap);
}

void main() {
  vec2 p = gl_FragCoord.xy - uCenter;
  float d = roundedBox(p, uHalf, uRadius);
  float position = loopPosition(p, uHalf, uRadius);
  float key = lobe(position, uSpot);
  float back = lobe(position, uSpot + 0.5);
  float streak = key + back * 0.45;
  float width = max(uThickness * uPx * mix(1.0, max(key, back), 0.6), 0.35);
  float band = smoothstep(-width - 0.6, -width + 0.6, d) * (1.0 - smoothstep(-0.6, 0.6, d));
  float hair = smoothstep(-uPx - 0.6, -uPx + 0.6, d) * (1.0 - smoothstep(-0.6, 0.6, d));
  float inside = 1.0 - smoothstep(-0.6, 0.6, d);
  vec2 pool = (p - uEntry) / (uHalf.y * vec2(1.6, 1.1));
  float glow = streak * 0.2 * exp(-abs(d + width * 0.5) / (5.0 * uPx)) + inside * 0.08 * exp(-dot(pool, pool));
  float light = clamp((band * streak + glow * uGlow) * uIntensity, 0.0, 1.0);
  vec4 base = vec4(uBaseColor, 1.0) * hair * 0.6;
  outColor = vec4(uLineColor, 1.0) * light + base * (1.0 - light);
}`,c=[`uCenter`,`uHalf`,`uRadius`,`uPx`,`uSpot`,`uEntry`,`uLineColor`,`uBaseColor`,`uIntensity`,`uWindow`,`uThickness`,`uGlow`],l=(e,t,n)=>Math.min(n,Math.max(t,e)),u=e=>e-Math.floor(e),d=(e,t,n,r,i)=>{let a=n-i,o=r-i,s=Math.PI/2*i,c=a+o+s,l=Math.abs(e),d=Math.abs(t),f=l-a,p=d-o,m;return m=f>0&&p>0?o+Math.atan2(p,f)*i:f>p?Math.min(d,o):o+s+a-Math.min(l,a),e<0?m=t>=0?2*c-m:2*c+m:t<0&&(m=4*c-m),u(m/Math.max(4*c,1e-4))},f=(e,t,n,r)=>{let i=t-r,a=n-r,o=Math.PI/2*r,s=i+a+o,c=u(e)*4*s,l=1,d=1;c>3*s?(c=4*s-c,d=-1):c>2*s?(c-=2*s,d=l=-1):c>s&&(c=2*s-c,l=-1);let f=i-(c-a-o),p=n;if(c<=a)f=t,p=c;else if(c<=a+o){let e=(c-a)/Math.max(r,1e-4);f=i+Math.cos(e)*r,p=a+Math.sin(e)*r}return[f*l,p*d]},p=(e,t,n)=>{let r=e.createShader(t);return r?(e.shaderSource(r,n),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS)?r:(e.deleteShader(r),null)):null},m=e=>{let t=p(e,e.VERTEX_SHADER,o),n=p(e,e.FRAGMENT_SHADER,s),r=e.createProgram();return!t||!n||!r?null:(e.attachShader(r,t),e.attachShader(r,n),e.bindAttribLocation(r,0,`aPosition`),e.linkProgram(r),e.deleteShader(t),e.deleteShader(n),e.getProgramParameter(r,e.LINK_STATUS)?r:(e.deleteProgram(r),null))},h=({children:e=`Get Started`,size:t=`lg`,radius:o=18,tint:s=`#ffffff`,tintOpacity:p=.04,blur:h=0,textColor:g=`#f5f5f5`,lineColor:_=`#ffffff`,baseColor:v=`#525252`,intensity:y=1,idleIntensity:b=.35,shineSize:x=10,shineFade:S=34,thickness:C=1.2,glow:w=1,speed:T=.35,followMouse:E=!0,proximity:D=250,autoAnimate:O=!1,disabled:k=!1,onClick:A,className:j=``,type:M=`button`,style:N,...P})=>{let F=n.useRef(null),I=n.useRef(null),L=n.useRef(null),R={radius:Math.max(0,o),lineColor:String(_),baseColor:String(v),intensity:Math.max(0,y),idleIntensity:l(b,0,1),shineSize:Math.max(0,x),shineFade:Math.max(0,S),thickness:Math.max(0,C),glow:Math.max(0,w),speed:T,followMouse:E,proximity:Math.max(1,D),autoAnimate:O,disabled:k},z=n.useRef(R);return z.current=R,n.useEffect(()=>{let e=F.current,t=I.current,n=t?.getContext(`webgl2`,{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!e||!t||!n)return;let r=m(n);if(!r)return;let o={};for(let e of c)o[e]=n.getUniformLocation(r,e);let s=n.createBuffer(),p=n.createVertexArray();n.bindVertexArray(p),n.bindBuffer(n.ARRAY_BUFFER,s),n.bufferData(n.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),n.STATIC_DRAW),n.enableVertexAttribArray(0),n.vertexAttribPointer(0,2,n.FLOAT,!1,0,0),n.bindVertexArray(null);let h=document.createElement(`canvas`).getContext(`2d`,{willReadFrequently:!0}),g=window.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches??!1,_=new Map,v={width:1,height:1,ratio:1},y={x:0,y:0,known:!1},b={spot:0,level:0,press:0,ready:!1},x=0,S=0,C=!0,w=e=>{if(_.has(e))return _.get(e);let t=[1,1,1];if(h){h.clearRect(0,0,1,1),h.fillStyle=`#000000`,h.fillStyle=e,h.fillRect(0,0,1,1);let[n,r,i]=h.getImageData(0,0,1,1).data;t=[n/255,r/255,i/255]}return _.set(e,t),t},T=e=>Math.min(e.radius,v.width/2,v.height/2),E=e=>{let t=T(e),n=t*(1-Math.SQRT1_2);return d(n-v.width/2,v.height/2-n,v.width/2,v.height/2,t)},D=t=>{if(!t.followMouse||t.disabled||!y.known)return null;let n=e.getBoundingClientRect(),r=n.width/v.width||1,i=v.width/2,a=v.height/2,o=(y.x-n.left-n.width/2)/r,s=(n.top+n.height/2-y.y)/r,c=Math.hypot(Math.max(Math.abs(o)-i,0),Math.max(Math.abs(s)-a,0)),f=l(1-c/t.proximity,0,1),p=f*f*(3-2*f),m=d(o,s,i,a,T(t));if(c>0)return{spot:m,near:p};let h=l(Math.min(i-Math.abs(o),a-Math.abs(s))/(a*.8),0,1),g=E(t)-o/i*.06-s/a*.02;return{spot:u(m+(g-m-Math.round(g-m))*h*h*(3-2*h)),near:p}},O=e=>{let{width:a,height:s}=v,c=t.width/(a+48),l=t.height/(s+48);n.viewport(0,0,t.width,t.height),n.clearColor(0,0,0,0),n.clear(n.COLOR_BUFFER_BIT),n.useProgram(r),n.uniform2f(o.uCenter,(i+a/2)*c,(i+s/2)*l),n.uniform2f(o.uHalf,a/2*c,s/2*l),n.uniform1f(o.uRadius,Math.min(e.radius,a/2,s/2)*c),n.uniform1f(o.uPx,v.ratio);let u=Math.min(e.radius,a/2,s/2),[d,m]=f(b.spot,a/2,s/2,u),h=1-Math.min(s/2*.35,Math.hypot(d,m))/Math.max(Math.hypot(d,m),1e-4);n.uniform1f(o.uSpot,b.spot),n.uniform2f(o.uEntry,d*h*c,m*h*l),n.uniform3fv(o.uLineColor,w(e.lineColor)),n.uniform3fv(o.uBaseColor,w(e.baseColor)),n.uniform1f(o.uIntensity,e.intensity*(b.level+b.press*.8)),n.uniform2f(o.uWindow,e.shineSize/360+b.press*.06,e.shineFade/360+1e-4),n.uniform1f(o.uThickness,e.thickness),n.uniform1f(o.uGlow,e.glow),n.bindVertexArray(p),n.drawArrays(n.TRIANGLES,0,3),n.bindVertexArray(null)},k=e=>{if(x=0,!C)return;let t=z.current,n=S?Math.min(.05,(e-S)/1e3):1/60;S=e;let r=D(t),i=t.autoAnimate&&!g,o=!!r&&r.near>0;b.ready||=(b.spot=E(t),b.level=t.autoAnimate?1:t.idleIntensity,!0);let s=0;i&&!o?b.spot=u(b.spot+t.speed/a*n):(s=(o?r.spot:E(t))-b.spot,s-=Math.round(s),b.spot=u(b.spot+s*(1-Math.exp(-n*8))));let c=t.autoAnimate?1:t.idleIntensity+(1-t.idleIntensity)*(r?r.near:0);b.level+=(c-b.level)*(1-Math.exp(-n*7)),b.press*=Math.exp(-n*5),O(t),Math.abs(s)>2e-4||Math.abs(c-b.level)>.001||b.press>.002||i&&!o?x=requestAnimationFrame(k):S=0},A=()=>{!x&&C&&(x=requestAnimationFrame(k))},j=n=>{let r=n?.borderBoxSize?.[0];v.width=Math.max(1,r?r.inlineSize:e.offsetWidth),v.height=Math.max(1,r?r.blockSize:e.offsetHeight),v.ratio=Math.min(window.devicePixelRatio||1,3),t.width=Math.max(1,Math.round((v.width+48)*v.ratio)),t.height=Math.max(1,Math.round((v.height+48)*v.ratio)),b.ready&&O(z.current),A()},M=e=>{y.x=e.clientX,y.y=e.clientY,y.known=!0,A()},N=e=>{y.x=e.clientX,y.y=e.clientY,y.known=!0,z.current.disabled||(b.press=1),A()},P=e=>{e.pointerType!==`mouse`&&(y.known=!1,A())},R=()=>{y.known=!1,A()},B=new ResizeObserver(e=>j(e[e.length-1]));B.observe(e);let V=new IntersectionObserver(e=>{(C=e.some(e=>e.isIntersecting))&&(S=0,A())});return V.observe(e),window.addEventListener(`pointermove`,M,{passive:!0}),window.addEventListener(`pointerup`,P,{passive:!0}),window.addEventListener(`pointercancel`,P,{passive:!0}),document.documentElement.addEventListener(`pointerleave`,R),e.addEventListener(`pointerdown`,N),j(),L.current=A,()=>{cancelAnimationFrame(x),L.current=null,B.disconnect(),V.disconnect(),window.removeEventListener(`pointermove`,M),window.removeEventListener(`pointerup`,P),window.removeEventListener(`pointercancel`,P),document.documentElement.removeEventListener(`pointerleave`,R),e.removeEventListener(`pointerdown`,N),n.deleteBuffer(s),n.deleteVertexArray(p),n.deleteProgram(r),t.isConnected||n.getExtension(`WEBGL_lose_context`)?.loseContext()}},[]),n.useEffect(()=>{L.current?.()}),r.jsxs(`button`,{ref:F,type:M,disabled:k,onClick:A,className:`specular-button specular-button--${t}${j?` ${j}`:``}`,style:{"--sb-radius":`${o}px`,"--sb-tint":s,"--sb-tint-opacity":p,"--sb-blur":`${h}px`,"--sb-text-color":g,...N},...P,children:[r.jsx(`canvas`,{ref:I,className:`specular-button__light`,"aria-hidden":`true`}),r.jsx(`span`,{className:`specular-button__label`,children:e})]})};export{h as default};