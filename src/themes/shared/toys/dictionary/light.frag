precision highp float;
uniform vec2 size;
uniform vec2 strength;
uniform vec2 material;

float box(vec3 p, vec3 halfSize) {
  vec3 q = abs(p) - halfSize;
  return length(max(q, 0.)) + min(max(q.x, max(q.y,q.z)), 0.) - .035;
}

vec2 nearest(vec2 a, vec2 b) { return a.x < b.x ? a : b; }

// x 为场景距离，y 为材质编号。球底与台阶内角共享同一套距离采样。
vec2 scene(vec3 p) {
  vec2 hit = vec2(min(p.y, p.z + 2.8), 0.);
  hit = nearest(hit, vec2(length(p - vec3(.05,.96,.7)) - .96, 1.));
  hit = nearest(hit, vec2(box(p - vec3(-1.95,.72,-.65), vec3(.7)), 2.));
  for (int i=0; i<4; i++) {
    float h = float(i);
    vec3 center = vec3(2.5, .25 + .25*h, 1. - .95*h);
    hit = nearest(hit, vec2(box(p-center, vec3(1.35,center.y,.45)),3.));
  }
  return hit;
}

float sdf(vec3 p) { return scene(p).x; }

float occlusion(vec3 p, vec3 n) {
  float occ = 0.;
  for (int i=0; i<16; i++) {
    float f = float(i) + .5;
    vec3 w = normalize(vec3(cos(f*2.4), sin(f*2.4), f/8.-1.) + n*1.25);
    float t = .07 + mod(f,4.)*.21;
    occ += clamp(dot(n,w) - sdf(p+w*t)/t, 0., 1.) / 16.;
  }
  return max(.24, 1. - occ*strength.x*1.18);
}

float shadow(vec3 p, vec3 light) {
  float visibility = 1.;
  float t = .025;
  for (int i=0; i<30; i++) {
    float h = sdf(p+light*t);
    visibility = min(visibility, 5.*h/t);
    t += clamp(h,.01,.45);
    if (h < .001 || t > 6.) break;
  }
  return mix(1., clamp(visibility,0.,1.), strength.y);
}

// 近景固定视角。高光宽度与边缘亮度分别受控，保持基础漫反射不变。
vec3 studio(vec2 uv) {
  vec2 q = (uv - vec2(0., .02)) / .395;
  float radius = length(q);
  vec3 background = mix(vec3(.065,.078,.155), vec3(.26,.28,.39), smoothstep(-.3,.5,-uv.y));
  vec2 floorUV = (uv - vec2(-.1,-.38)) / vec2(.52,.068);
  background *= 1. - .83 * exp(-dot(floorUV, floorUV));
  if (radius > 1.) return background;
  vec3 n = vec3(q, sqrt(max(0., 1.-dot(q,q))));
  vec3 key = normalize(vec3(.7, .98, .62));
  float diffuse = max(dot(n,key), 0.);
  vec3 base = material.x >= 0. ? vec3(.27,.35,.65) : vec3(.9,.39,.19);
  vec3 surface = base * (.24 + .76 * diffuse) + vec3(.09,.07,.09) * max(0.,-n.y);

  float rough = material.y >= 0. ? material.y : .55;
  float alignment = max(0., dot(n, normalize(key + vec3(0.,0.,1.))));
  float gloss = pow(alignment, exp2(8. - 5.4 * rough));
  surface += vec3(1.,.94,.83) * gloss * mix(1.,.24,rough);

  float edge = pow(1. - n.z, 2.);
  float back = smoothstep(-.25,.8,dot(n,normalize(vec3(-1.,.7,-.1))));
  surface += vec3(.61,1.,1.32) * max(material.x,0.) * back * edge * 1.8;
  return mix(surface, background, smoothstep(1.-2.5/size.y, 1., radius));
}

void main() {
  vec2 uv = (gl_FragCoord.xy - .5*size)/size.y;
  if (max(material.x, material.y) >= 0.) {
    gl_FragColor = vec4(studio(uv), 1.);
    return;
  }
  vec3 view = normalize(vec3(.38,-.36,-1.));
  vec3 right = normalize(cross(view,vec3(0,1,0)));
  vec3 p = vec3(.12,1.18,0.) - view*8. + 4.15*(uv.x*right+uv.y*cross(right,view));
  for (int i=0; i<64; i++) {
    float d = sdf(p);
    if (d<.0004) break;
    p += d*view;
  }
  float id = scene(p).y;
  vec2 e = vec2(.001,0.);
  vec3 n = normalize(vec3(sdf(p+e.xyy)-sdf(p-e.xyy),
                          sdf(p+e.yxy)-sdf(p-e.yxy),
                          sdf(p+e.yyx)-sdf(p-e.yyx)));
  p += n*.003;
  vec3 light = normalize(vec3(2.3,3.2,1.3));
  vec3 color = id<.5 ? vec3(.76,.77,.89) : id<1.5 ? vec3(1.,.46,.12)
    : id<2.5 ? vec3(.45,.75,.76) : vec3(.98,.94,.92);
  float direct = max(dot(n,light),0.) * shadow(p,light);
  vec3 rgb = color * (vec3(.65,.65,.76)*occlusion(p,n) + vec3(.55,.52,.48)*direct);
  if (id == 1.) rgb += .36*pow(max(0.,dot(n,normalize(light-view))),42.)*direct;
  gl_FragColor = vec4(rgb,1.);
}
