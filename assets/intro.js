/* The signature, filled with wet paint: three paintings bleed into each other inside the mark. */
window.paintSignature = (host, urls, maskUrl) => {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  const plain = () => { const im = new Image(); im.src = maskUrl; im.alt = ''; im.className = 'plain'; host.replaceChildren(im); };
  if (!gl) { plain(); return { stop() {} }; }
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;varying vec2 v;uniform sampler2D M,A,B,C;uniform float t,k;uniform vec2 m,px;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float f2(vec2 p){return n(p)*.65+n(p*2.1+7.3)*.35;}
  vec2 curl(vec2 p){float e=.06;return vec2(f2(p+vec2(0,e))-f2(p-vec2(0,e)),f2(p-vec2(e,0))-f2(p+vec2(e,0)))/(2.*e);}
  vec2 mir(vec2 u){return abs(mod(u+1.,2.)-1.);}
  void main(){
    float a=texture2D(M,v).a;if(a<.004){gl_FragColor=vec4(0.);return;}
    vec2 q=v;vec2 d=v-m;q+=vec2(-d.y,d.x)*.5*exp(-dot(d,d)*26.);
    for(int i=0;i<3;i++)q+=curl(q*2.6+vec2(t*.07,float(i)*3.1))*.042;
    vec2 s=q+vec2(t*.018,-t*.012);
    vec3 c1=texture2D(A,mir(s*1.15)).rgb,c2=texture2D(B,mir(s*1.05+.4)).rgb,c3=texture2D(C,mir(s*1.2+.8)).rgb;
    float w=f2(q*3.2+t*.1),z=f2(q*2.7-t*.08+9.);
    vec3 c=mix(c1,c2,smoothstep(.44,.52,w));c=mix(c,c3,smoothstep(.52,.6,z));
    float r=dot(c,vec3(.35,.5,.15));
    vec2 e=px*2.5;float g=f2((q+e)*24.)-f2((q-e)*24.);
    c+=g*.35;c=mix(vec3(r),c,1.18);
    float line=v.x*.82+v.y*.3+(n(v*9.)-.5)*.14;
    float on=smoothstep(line-.02,line+.05,k*1.35);
    c=mix(c*1.25+.06,c,smoothstep(.0,.22,k*1.35-line));
    gl_FragColor=vec4(clamp(c,0.,1.),1.)*a*on;
  }`;
  const sh = (ty, src) => { const o = gl.createShader(ty); gl.shaderSource(o, src); gl.compileShader(o); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { plain(); return { stop() {} }; }
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n), ut = U('t'), uk = U('k'), um = U('m');
  let raf = 0, dead = false, t0 = 0, mx = .5, my = -1, tx = .5, ty = -1;
  const load = (u, i) => new Promise((ok, no) => { const im = new Image(); im.onload = () => {
    if (dead) return; const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    for (const [k, w] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
    gl.uniform1i(U('MABC'[i]), i); ok(); }; im.onerror = no; im.src = u; });
  const size = () => { const d = Math.min(devicePixelRatio || 1, 1.75), r = host.getBoundingClientRect(); cv.width = Math.max(2, r.width * d); cv.height = Math.max(2, r.height * d); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U('px'), 1 / cv.width, 1 / cv.height); };
  const move = e => { const r = host.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; };
  const frame = now => { if (dead) return; t0 = t0 || now; const s = (now - t0) / 1000, k = Math.min(1, s / 1.5);
    mx += (tx - mx) * .08; my += (ty - my) * .08;
    gl.uniform1f(ut, s + 20); gl.uniform1f(uk, 1 - Math.pow(1 - k, 2.2)); gl.uniform2f(um, mx, my); gl.drawArrays(gl.TRIANGLES, 0, 3); raf = requestAnimationFrame(frame); };
  cv.addEventListener('webglcontextlost', () => { if (!dead) { dead = true; plain(); } });
  host.replaceChildren(cv);
  const ready = Promise.all([maskUrl, ...urls.slice(0, 3)].map(load)).then(() => { if (dead) return; size(); addEventListener('pointermove', move); raf = requestAnimationFrame(frame); }).catch(() => { if (!dead) { dead = true; plain(); } });
  return { ready, stop() { if (dead) return; dead = true; cancelAnimationFrame(raf); removeEventListener('pointermove', move); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } };
};
