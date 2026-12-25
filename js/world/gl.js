// 살아 있는 사진 엔진(그리기) — 색+깊이가 한 장에 담긴 영상을 입체 그물에 입혀 그린다. 바깥 라이브러리 없이 WebGL2 만 쓴다
// 영상 짜임: 위 2/3 = 색(16:9), 아래 1/3 의 왼쪽 절반 = 깊이(밝을수록 가까움). tools: Documents/onyu-world-work/bake.py
const VS = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec2 uv; uniform sampler2D T; uniform vec4 L; uniform vec3 eye; uniform vec2 F, C, S; uniform float zN, zF, G, burst, time, pt, flow, flat_, dt;
out vec2 vU; out float vA; out float vP;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float dep(vec2 u){ return clamp((texture(T,vec2(u.x*.5, .66667+u.y/3.*.998)).r*255.-16.)/219.,0.,1.); }
void main(){
  // 둘레 13곳의 깊이를 부드럽게 모아(가까운 쪽으로 살짝 넓혀) 사람·물건 테두리가 톱니처럼 끊기지 않게 한다
  vec2 u=clamp(uv,vec2(.002),vec2(.998)), e=vec2(1./230.,1./130.); float q=0., t;
  for(int i=0;i<13;i++){ float a=float(i)*.785398, k=i<9?1.:2.; vec2 o=i==0?vec2(0.):vec2(cos(a),sin(a))*(i<9?1.:2.1); if(i>8) o=vec2(cos(a*2.),sin(a*2.))*2.1; t=dep(clamp(u+o*e,vec2(.002),vec2(.998))); t*=t; t*=t; q+=t*t/k; }
  float d=mix(pow(clamp(pow(q/11.,.125),0.,1.),G),dt,flat_); /* flat_: 크게 다가갈 때는 한 겹으로 모아 선이 휘지 않게 */ vU=uv; vP=0.;
  float z=1./mix(1./zF,1./zN,d); vec3 p=vec3((uv.x-.5)*F.x,(.5-uv.y)*F.y,-1.)*z; vA=1.;
  if(pt>.5){ // 알갱이: 바람에 실려 흩어지고, 다음 장면에서는 거꾸로 모인다
    float r=h(uv*91.7), r2=h(uv*37.3+4.), r3=h(uv*13.1+9.); float w=clamp(burst*1.75-(1.-uv.y)*.25-uv.x*.3-r*.2,0.,1.); w=w*w*(3.-2.*w);
    vec3 v=vec3(sin(uv.y*9.+time*.7+r*6.)*.35+.75*flow, .28+cos(uv.x*8.+time*.6+r2*6.)*.35, (r3-.35)*.9);
    p+=v*w*z*(.25+r*.5); vA=1.-smoothstep(.72,1.,w); vP=w;
  }
  p-=eye; float w=max(-p.z,.001); gl_Position=vec4((p.x-C.x*w)*S.x,(p.y-C.y*w)*S.y,(w-.05)/(40.)*w*2.-w,w);
  gl_PointSize=pt*mix(1.25,.55+h(uv*7.7)*.8,vP)*z/w;
}`;
const FS = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 vU; in float vA; in float vP; out vec4 o; uniform sampler2D T; uniform float pt, alpha, warm, dim;
void main(){
  vec2 u=clamp(vU,vec2(.001),vec2(.999)); float a=alpha;
  if(pt>.5){ vec2 c=gl_PointCoord-.5; float r=length(c); a*=vA*(vP<.02?1.:smoothstep(.5,.32,r)); if(a<.02) discard; }
  vec3 c=texture(T,vec2(u.x,u.y*.66667*.999)).rgb; c=mix(c,c*vec3(1.05,1.,.93),warm); c*=dim; o=vec4(c*a,a);
}`;
export function createGL(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', premultipliedAlpha: true }); if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
  const U = {}; for (let i = 0, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(pr, i).name; U[a] = gl.getUniformLocation(pr, a); }
  const NX = 256, NY = 144, v = new Float32Array((NX + 1) * (NY + 1) * 2), ix = new Uint32Array(NX * NY * 6);
  for (let y = 0, k = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) { v[k++] = x / NX; v[k++] = y / NY; }
  for (let y = 0, k = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const a = y * (NX + 1) + x, b = a + NX + 1; ix.set([a, b, a + 1, a + 1, b, b + 1], k); k += 6; }
  gl.bindVertexArray(gl.createVertexArray()); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);
  const tex = (src) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); put(t, src); return t; };
  const put = (t, src) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); };
  let W = 1, H = 1; const FY = 2 * Math.tan(0.36), FX = FY * 16 / 9;
  return {
    gl, tex, put, FX, FY, free: (t) => gl.deleteTexture(t),
    size(w, h) { W = canvas.width = w; H = canvas.height = h; gl.viewport(0, 0, w, h); },
    // 화면을 꽉 채우고도 둘레가 남는 만큼(over) 확대. 남는 폭 = 둘러볼 수 있는 폭
    view(over) { const a = W / H, wide = a > 16 / 9; const k = (wide ? 2 / FX : 2 / FY / a) * over; return { S: [k, k * a], halfX: Math.max(0, FX / 2 - 1 / k), halfY: Math.max(0, FY / 2 - 1 / (k * a)) }; },
    clear(r = 0, g = 0, b = 0) { gl.clearColor(r, g, b, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); },
    draw(s, o) { // s = 장면(그림·깊이 값), o = 보는 자리
      gl.uniform2f(U.F, FX, FY); gl.uniform2f(U.S, o.S[0], o.S[1]); gl.uniform3f(U.eye, ...o.eye); gl.uniform2f(U.C, ...o.pan); gl.uniform1f(U.zN, s.near); gl.uniform1f(U.zF, s.far); gl.uniform1f(U.G, s.gamma); gl.uniform1f(U.time, o.time); gl.uniform1f(U.flat_, o.flat || 0); gl.uniform1f(U.dt, o.dt || 0); gl.uniform1f(U.warm, s.warm || 0); gl.uniform1f(U.dim, o.dim ?? 1); gl.uniform1f(U.flow, o.flow ?? 1); gl.uniform1f(U.alpha, o.alpha ?? 1); gl.uniform1f(U.burst, o.burst || 0);
      gl.clear(gl.DEPTH_BUFFER_BIT); if (o.burst > 0) { gl.disable(gl.DEPTH_TEST); gl.uniform1f(U.pt, o.S[1] * FY / 2 * H / NY); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.drawArrays(gl.POINTS, 0, (NX + 1) * (NY + 1)); return; }
      gl.enable(gl.DEPTH_TEST); gl.uniform1f(U.pt, 0); gl.bindTexture(gl.TEXTURE_2D, s.t); gl.drawElements(gl.TRIANGLES, NX * NY * 6, gl.UNSIGNED_INT, 0);
    },
  };
}
