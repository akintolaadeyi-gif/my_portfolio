import"./chunks/chunk-DCANE7XH.js";var L=`
attribute vec2 a;
varying vec2 v;
void main() { v = a * 0.5 + 0.5; gl_Position = vec4(a, 0.0, 1.0); }
`,S=`
precision mediump float;
varying vec2 v;
uniform sampler2D u_tex;
uniform vec2  u_size;      // glass size, css px
uniform vec2  u_origin;    // glass top-left in page css px
uniform vec2  u_page;      // page size, css px
uniform float u_radius;    // corner radius, css px
uniform float u_refract;   // edge displacement, css px
uniform float u_blur;      // blur spread, css px
uniform vec3  u_tint;
uniform float u_tintAmt;
uniform float u_dark;      // 1.0 when the nav sits over a dark section

float sdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

vec2 boxNormal(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  vec2 s = sign(p);
  if (q.x > 0.0 && q.y > 0.0) return s * normalize(q);
  return q.x > q.y ? vec2(s.x, 0.0) : vec2(0.0, s.y);
}

vec3 sampleAt(vec2 pagePx) {
  return texture2D(u_tex, clamp(pagePx / u_page, 0.0, 1.0)).rgb;
}

void main() {
  vec2 px = vec2(v.x, 1.0 - v.y) * u_size;
  vec2 p = px - u_size * 0.5;
  vec2 half_ = u_size * 0.5;

  float sd = sdBox(p, half_, u_radius);
  float d = max(-sd, 0.0);
  vec2 n = boxNormal(p, half_, u_radius);

  // gentle lens: strongest at the rim, gone a few px inside
  float rim = exp(-d / 6.0);
  vec2 disp = n * rim * u_refract;
  vec2 base = u_origin + px + disp;

  // 7x7 gaussian-ish blur
  vec3 acc = vec3(0.0);
  float wsum = 0.0;
  float step_ = u_blur / 3.0;
  for (int i = -3; i <= 3; i++) {
    for (int j = -3; j <= 3; j++) {
      vec2 o = vec2(float(i), float(j));
      float w = exp(-dot(o, o) / 5.0);
      acc += sampleAt(base + o * step_) * w;
      wsum += w;
    }
  }
  vec3 col = acc / wsum;

  // tint keeps text readable whatever sits behind the glass; it strengthens
  // automatically when the backdrop is dark (light nav) or bright (dark nav)
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  float need = mix(smoothstep(0.82, 0.35, lum), smoothstep(0.18, 0.65, lum), u_dark);
  float amt = mix(u_tintAmt, 0.8, need);
  col = mix(col, u_tint, amt);

  // soft top sheen
  col += (1.0 - u_dark) * 0.05 * (1.0 - v.y);
  col += u_dark * 0.05 * (1.0 - v.y);

  // thin specular rim, brighter toward the top-left
  float edge = exp(-d / 1.4);
  float lit = 0.5 + 0.5 * dot(n, normalize(vec2(-0.55, -0.85)));
  col = mix(col, vec3(1.0), edge * lit * mix(0.55, 0.28, u_dark));

  float a = 1.0 - smoothstep(-0.8, 0.8, sd);
  gl_FragColor = vec4(col * a, a);
}
`;function P(e){let s=(t,i)=>{let c=e.createShader(t);if(e.shaderSource(c,i),e.compileShader(c),!e.getShaderParameter(c,e.COMPILE_STATUS))throw new Error(e.getShaderInfoLog(c)||"shader compile failed");return c},n=e.createProgram();if(e.attachShader(n,s(e.VERTEX_SHADER,L)),e.attachShader(n,s(e.FRAGMENT_SHADER,S)),e.linkProgram(n),!e.getProgramParameter(n,e.LINK_STATUS))throw new Error(e.getProgramInfoLog(n)||"link failed");return n}function k(){try{let e=document.createElement("canvas");return!!(e.getContext("webgl")||e.getContext("experimental-webgl"))}catch{return!1}}function M(){if(!k())return"no-webgl";if((n=>window.matchMedia&&window.matchMedia(n).matches)("(prefers-reduced-transparency: reduce)"))return"reduced-transparency";let s=navigator.connection;return s&&s.saveData?"save-data":null}async function D(e,s){let{default:n}=await import("./chunks/html2canvas-KZETPKUG.js");document.fonts&&document.fonts.ready&&await document.fonts.ready;let t=document.documentElement,i=Math.max(t.scrollWidth,window.innerWidth),c=Math.max(t.scrollHeight,document.body.scrollHeight),m=Math.min(.5,s/i,s/c);return{canvas:await n(t,{scale:m,backgroundColor:"#ffffff",useCORS:!0,logging:!1,width:i,height:c,windowWidth:i,windowHeight:window.innerHeight,x:0,y:0,scrollX:0,scrollY:0,ignoreElements:r=>r===e||r.id==="cursor"||r.id==="cursorDot"||r.id==="pageLoader"||r.id==="toast"||r.classList&&(r.classList.contains("hero-fx-live")||r.classList.contains("nav-glass")),onclone:r=>{let f=r.createElement("style");f.textContent="[data-anim]{opacity:1!important;transform:none!important;transition:none!important}.hero-name-line-inner{transform:none!important}.page-loader{display:none!important}",r.head.appendChild(f)}}),pageW:i,pageH:c}}async function I(){let e=document.getElementById("nav");if(!e||e.dataset.glass)return;let s=M();if(s){e.dataset.glass="off:"+s;return}e.dataset.glass="pending";let n=document.createElement("canvas");n.className="nav-glass",n.setAttribute("aria-hidden","true"),e.insertBefore(n,e.firstChild);let t=n.getContext("webgl",{alpha:!0,premultipliedAlpha:!0,antialias:!1});if(!t){n.remove(),e.dataset.glass="off:context";return}let i;try{i=P(t)}catch(a){console.warn("[glass-nav] shader failed, using fallback",a),n.remove(),e.dataset.glass="off:shader";return}t.useProgram(i);let c=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,c),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW);let m=t.getAttribLocation(i,"a");t.enableVertexAttribArray(m),t.vertexAttribPointer(m,2,t.FLOAT,!1,0,0);let o={};["u_tex","u_size","u_origin","u_page","u_radius","u_refract","u_blur","u_tint","u_tintAmt","u_dark"].forEach(a=>o[a]=t.getUniformLocation(i,a));let r=t.createTexture();t.bindTexture(t.TEXTURE_2D,r),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.uniform1i(o.u_tex,0);let f=Math.min(t.getParameter(t.MAX_TEXTURE_SIZE)||2048,4096),_=window.matchMedia("(max-width: 840px)").matches,h=!1,p={w:1,h:1},g=0,A=()=>{let a=e.classList.contains("nav--light");return{dark:a,tint:a?[.04,.04,.05]:[1,1,1],amt:a?.4:.3}};function R(){let a=e.getBoundingClientRect(),l=Math.min(window.devicePixelRatio||1,2),d=Math.max(1,Math.round(a.width*l)),v=Math.max(1,Math.round(a.height*l));return(n.width!==d||n.height!==v)&&(n.width=d,n.height=v,t.viewport(0,0,d,v)),a}function y(){if(g=0,!h)return;let a=R(),l=A(),d=parseFloat(getComputedStyle(e).borderTopLeftRadius)||Math.min(a.width,a.height)/2;t.uniform2f(o.u_size,a.width,a.height),t.uniform2f(o.u_origin,a.left+window.scrollX,a.top+window.scrollY),t.uniform2f(o.u_page,p.w,p.h),t.uniform1f(o.u_radius,Math.min(d,Math.min(a.width,a.height)/2)),t.uniform1f(o.u_refract,_?8:12),t.uniform1f(o.u_blur,_?5:6),t.uniform3f(o.u_tint,l.tint[0],l.tint[1],l.tint[2]),t.uniform1f(o.u_tintAmt,l.amt),t.uniform1f(o.u_dark,l.dark?1:0),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),t.drawArrays(t.TRIANGLE_STRIP,0,4)}let u=()=>{g||(g=requestAnimationFrame(y))};async function w(){try{let a=await D(e,f);t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,r),t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,!1),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,a.canvas),p={w:a.pageW,h:a.pageH},h=!0,e.dataset.glass="on",e.classList.add("nav--glass-on"),window.__glassDebug&&(window.__glassDebug.snapshot=a.canvas),u()}catch(a){console.warn("[glass-nav] snapshot failed, using fallback",a),h=!1,e.classList.remove("nav--glass-on"),e.dataset.glass="off:snapshot"}}window.addEventListener("scroll",u,{passive:!0}),new ResizeObserver(u).observe(e),new MutationObserver(u).observe(e,{attributes:!0,attributeFilter:["class"]});let x=window.innerWidth,E=0;window.addEventListener("resize",()=>{clearTimeout(E),E=setTimeout(()=>{Math.abs(window.innerWidth-x)>40?(x=window.innerWidth,w()):u()},450)}),n.addEventListener("webglcontextlost",a=>{a.preventDefault(),h=!1,e.classList.remove("nav--glass-on"),e.dataset.glass="off:context-lost"});let b=()=>{let a=()=>w();"requestIdleCallback"in window?requestIdleCallback(a,{timeout:3e3}):setTimeout(a,500)},T=3600;document.readyState==="complete"?setTimeout(b,T):window.addEventListener("load",()=>setTimeout(b,T),{once:!0})}I();export{I as initGlassNav};
