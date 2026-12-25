// The paper plane, in real 3D. The page shows a still picture of it (img/plane-*.webp, made with this same file: node tools/planes.mjs in builds/retail-film)
// and swaps in this live one the first time somebody moves, so it can twirl and answer the cursor. No library. The film folds its planes with fold() too.

// ---------------------------------------------------------------- folding: x forwards, y up, z to the right wing, about 2 long
// Every sheet: a grid of points. front/back say which side of the paper you see there: 0 white, 1 our blue, 3 the light blue underside
export function fold(detail) {
  const P = [], N = [], U = [], T = [], I = [], D = detail || 14;
  function sheet(f, nu, nv, up, front, back, uv) {
    const b = P.length / 3, e = 1e-3, at = (u, v) => f(u, v);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv, p = at(u, v), k = Math.max(u, .004), a = at(Math.min(1, k + e), v), c = at(Math.max(0, k - e), v), d = at(k, Math.min(1, v + e)), g = at(k, Math.max(0, v - e));
      const x = [a[0] - c[0], a[1] - c[1], a[2] - c[2]], y = [d[0] - g[0], d[1] - g[1], d[2] - g[2]];
      let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; const l = Math.hypot(...n) || 1, s = Math.sign(n[0] * up[0] + n[1] * up[1] + n[2] * up[2]) || 1;
      n = n.map((q) => q / l * s); P.push(...p); N.push(...n); T.push(front, back); const w = uv(u, v); U.push(w[0], w[1], w[2] || 0);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = b + i * (nv + 1) + j, c = a + nv + 1; I.push(a, c, a + 1, c, c + 1, a + 1); }
  }
  // the outline, and the creases that run out from the nose: [share of the wing where it starts, how steeply that strip rises]
  const two = 3, len = 2.06, nose = 1.10;
  const X = (u) => nose - len * u, gap = (u) => .004 + .046 * u, span = (u) => .003 + .66 * u, sweep = .10;
  const strips = [[0, .40], [.42, .10], [1, 0]];
  const lift = (d, w, u) => { let h = 0; for (let k = 0; k < strips.length - 1; k++) h += Math.max(0, Math.min(d, strips[k + 1][0] * w) - strips[k][0] * w) * strips[k][1]; return h + .16 * d * d * u * u; };
  const root = (u) => .018 * Math.sin(Math.PI * u), deep = .44, th = .015;
  const F = .58, cut = () => .997;
  for (const s of [-1, 1]) {
    const W = (u, d, h) => [X(u) - sweep * d * u, root(u) + lift(d, span(u), u) + h, s * (gap(u) + d)];
    for (let k = 0; k < strips.length - 1; k++) {
      const v0 = strips[k][0], v1 = strips[k + 1][0], V = (v) => v0 + (v1 - v0) * v;
      sheet((u, v) => W(u, V(v) * span(u), 0), D, 6, [0, 1, 0], 0, two, (u, v) => [u, V(v), 1]);
      // on top of it: the layer that was folded over from the leading edge. It stops short of the tail, so you see its step
      const f0 = Math.max(v0, 1 - F); if (f0 < v1) { const Q = (v) => f0 + (v1 - f0) * v, c = (v) => cut((Q(v) - 1 + F) / F), hh = (v) => th * (1 - .6 * (Q(v) - 1 + F) / F);
        sheet((u, v) => { const q = u * c(v); return W(q, span(q) * Q(v), hh(v)); }, D, 5, [0, 1, 0], 0, 0, (u, v) => [u * c(v), Q(v), 2]);
        sheet((u, v) => { const q = c(u); return W(q, span(q) * Q(u), hh(u) * v); }, 5, 1, [-1, 0, 0], 2, 2, () => [.5, .5, 0]); }
    }
    sheet((u, v) => { const q = u * cut(0); return W(q, span(q) * (1 - F), th * v); }, D, 1, [0, 0, -s], 2, 2, () => [.5, .5, 0]);
    // the leading edge is a fold, so it is round and catches the light
    sheet((u, v) => { const a = v * Math.PI, p = W(u, span(u), 0); return [p[0], p[1] + th * .24 * (1 - Math.cos(a)) - .001, p[2] + s * .007 * Math.sin(a)]; }, D, 3, [0, 0, s], 0, 0, () => [.5, .5, 0]);
    // the body under the wings, in our blue, so you see where the wings hang
    sheet((u, v) => { const b = 1 - .16 * v * u; return [X(u * b), root(u) - (deep * u * b + .006) * v, s * (gap(u) * (1 - v) + .0025)]; }, D, 6, [0, 0, s], 1, 0, (u, v) => [u, v, 3]);
  }
  return { position: new Float32Array(P), normal: new Float32Array(N), uv: new Float32Array(U), tone: new Float32Array(T), index: new Uint16Array(I) };
}

// ---------------------------------------------------------------- how the paper looks: shared by the page and the film
// part 1 wing, 2 folded layer, 3 body
export const PAPER = `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float grain(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
float edge(float d){ float w = fwidth(d); return clamp(.5 - d / max(w, 1e-5), 0., 1.); }
vec3 paper(vec3 uv, float tone){
  vec3 white = vec3(.955, .965, .985), blue = vec3(.014, .150, .640);
  vec3 c = tone > 2.5 ? vec3(.46, .66, .95) : tone > 1.5 ? vec3(.80, .86, .95) : tone > .5 ? blue : white;
  float part = floor(uv.z + .5); vec2 p = vec2(uv.x * 2.06, uv.y * uv.x * .66);
  c *= .972 + .040 * grain(p * 90.) + .022 * grain(p * 34. + 7.);
  if (part == 1. || part == 2.) c *= 1. - .07 * edge(abs(uv.y - .40) - .005);          // the crease itself
  return c;
}`;

const VS = `#version 300 es
in vec3 p, n, u; in vec2 t; uniform mat4 M, V; out vec3 P, Nn, U; flat out vec2 Tn; void main(){ vec4 w = M * vec4(p, 1.); P = w.xyz; Nn = mat3(M) * n; U = u; Tn = t; gl_Position = V * w; }`;
const LIGHTS = 14;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow; in vec3 P, Nn, U; flat in vec2 Tn; out vec4 o; uniform vec3 E; uniform sampler2DShadow S; uniform mat4 L[${LIGHTS}]; uniform vec3 D[${LIGHTS}]; uniform vec3 C[${LIGHTS}];
${PAPER}
void main(){ vec3 v = normalize(E - P), n = normalize(Nn); bool back = dot(n, v) < 0.; if (back) n = -n;
  vec3 c = paper(U, back ? Tn.y : Tn.x), other = paper(U, back ? Tn.x : Tn.y);
  // light from below: the clouds, white and soft. light from the side: the sky
  vec3 sum = mix(vec3(.62, .74, .95), vec3(.30, .46, .82), n.y * .5 + .5) * .40, thru = vec3(0.);
  for (int i = 0; i < ${LIGHTS}; i++) { float d = dot(n, D[i]); vec4 q = L[i] * vec4(P + (d > 0. ? n : -n) * .006, 1.); vec3 s = q.xyz * .5 + .5; vec2 cell = vec2(float(i % 4), float(i / 4)); float sh = texture(S, vec3((clamp(s.xy, .004, .996) + cell) / 4., s.z - .0016));
    if (d > 0.) sum += C[i] * d * sh; else thru += C[i] * -d * sh; }
  // paper lets a part of the light through, a little warmer than it came in
  vec3 col = c * sum + sqrt(c * other) * thru * vec3(.62, .62, .62);
  float f = pow(1. - max(dot(n, v), 0.), 4.); col += f * vec3(.05, .08, .13);
  col = mix(col, .82 + .18 * (1. - exp(-(col - .82) / .18)), step(.82, col));
  o = vec4(mix(col * 12.92, 1.055 * pow(max(col, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, col)), 1.); }`;
const DS = `#version 300 es
precision highp float; void main(){}`;

// ---------------------------------------------------------------- a small renderer: one hidden canvas draws every plane on the page
const mul = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return r; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const view = (e, up) => { const z = unit(e), x = unit(cross(up, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };
// yaw round y, then pitch round z, then roll round the plane's own nose
export const turn = (yaw, pitch, roll) => { const c = Math.cos, s = Math.sin, m = (a) => new Float32Array(a); return mul(mul(m([c(yaw), 0, -s(yaw), 0, 0, 1, 0, 0, s(yaw), 0, c(yaw), 0, 0, 0, 0, 1]), m([c(pitch), s(pitch), 0, 0, -s(pitch), c(pitch), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])), m([1, 0, 0, 0, 0, c(roll), s(roll), 0, 0, -s(roll), c(roll), 0, 0, 0, 0, 1])); };

// how each plane on the page rests: [yaw, pitch, roll]
export const POSE = { hero: [.96, .39, .32], left: [.90, .34, .40] };

export function studio() { const g = make(); let r = g.next(); while (!r.done) r = g.next(true); return r.value; }
export async function studioSoon() { const g = make(); let r = g.next(); while (!r.done) { await new Promise((k) => setTimeout(k, 30)); r = g.next(r.value()); } return r.value; }
function* make() {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, prog = (a, b) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, a)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, b)); ['p', 'n', 'u', 't'].forEach((k, i) => gl.bindAttribLocation(p, i, k)); gl.linkProgram(p); return p; };
  const A = prog(VS, FS), B = prog(VS, DS), par = gl.getExtension('KHR_parallel_shader_compile');
  for (let i = 0; i < 60 && par && !(yield () => gl.getProgramParameter(A, par.COMPLETION_STATUS_KHR) && gl.getProgramParameter(B, par.COMPLETION_STATUS_KHR)); i++);
  if (!gl.getProgramParameter(A, gl.LINK_STATUS) || !gl.getProgramParameter(B, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(A), gl.getShaderInfoLog(gl.getAttachedShaders(A)[1])); return null; }
  const g = fold(16); [g.position, g.normal, g.uv, g.tone].forEach((d, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, i === 3 ? 2 : 3, gl.FLOAT, false, 0, 0); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.index, gl.STATIC_DRAW);
  const Z = 512, tex = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, Z * 4, Z * 4, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
  // five close together make the sun with a soft edge, the rest are the dome of the sky
  const sun = unit([.66, .46, .60]), D = [], C = [], L = [], size = 1.56, O = new Float32Array([1 / size, 0, 0, 0, 0, 1 / size, 0, 0, 0, 0, -1 / size / 1.4, 0, 0, 0, 0, 1]);
  for (let i = 0; i < LIGHTS; i++) { const a = i * 2.39996; if (i < 5) { const r = .055 * Math.sqrt(i / 5); D.push(unit([sun[0] + Math.cos(a) * r, sun[1], sun[2] + Math.sin(a) * r])); C.push([.150, .144, .132]); } else { const y = .06 + .88 * (i - 5 + .5) / (LIGHTS - 5), q = Math.sqrt(1 - y * y); D.push([Math.cos(a) * q, y, Math.sin(a) * q]); C.push([.027, .040, .068]); } L.push(mul(O, view(D[i], Math.abs(D[i][1]) > .95 ? [1, 0, 0] : [0, 1, 0]))); }
  const un = (p, n) => gl.getUniformLocation(p, n), flat = (a) => new Float32Array(a.flatMap((x) => Array.from(x)));
  gl.useProgram(A); gl.uniformMatrix4fv(un(A, 'L'), false, flat(L)); gl.uniform3fv(un(A, 'D'), flat(D)); gl.uniform3fv(un(A, 'C'), flat(C)); gl.enable(gl.DEPTH_TEST);
  const MID = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, .10, .02, 0, 1]);
  const uM = un(A, 'M'), uV = un(A, 'V'), uE = un(A, 'E'), bM = un(B, 'M'), bV = un(B, 'V'), cam = [0, 0, 8.4], f = 1 / Math.tan(9.6 * Math.PI / 180);
  // draws the plane turned by m, in a square picture of px by px, and hands back the canvas
  return function draw(m, px) {
    m = mul(m, MID); m[12] += .30;                                                       // it fills the middle of its picture
    if (cv.width !== px) cv.width = cv.height = px;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, Z * 4, Z * 4); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(B); gl.uniformMatrix4fv(bM, false, m);
    for (let i = 0; i < LIGHTS; i++) { gl.viewport((i % 4) * Z, (i >> 2) * Z, Z, Z); gl.uniformMatrix4fv(bV, false, L[i]); gl.drawElements(gl.TRIANGLES, g.index.length, gl.UNSIGNED_SHORT, 0); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, px, px); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(A); gl.uniformMatrix4fv(uM, false, m); gl.uniform3fv(uE, cam);
    gl.uniformMatrix4fv(uV, false, mul(new Float32Array([f, 0, 0, 0, 0, f, 0, 0, 0, 0, -1.4, -1, 0, 0, -9.6, 0]), view(cam, [0, 1, 0]))); gl.drawElements(gl.TRIANGLES, g.index.length, gl.UNSIGNED_SHORT, 0); return cv;
  };
}
