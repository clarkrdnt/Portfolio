#version 300 es
precision highp float;
uniform float time;
uniform bool compact;
uniform float inclination;
uniform vec3 cursor;
uniform sampler2D turbulence;
in vec2 uv;
out vec4 color;

float noiseAt(vec2 p, float footprint) {
    return textureLod(turbulence, p / vec2(64.,256.),log2(max(1.,footprint))).r;
}

const float TAU = 6.283185;
const float spin = 1.62;

// Sample one circulating disk in both the foreground and the bent image.
// Short, overlapping time windows keep shear from stretching the gas forever.
float plasma(float radius, float angle, float shift, float footprint) {
    float phi = angle - shift * spin / pow(max(1., radius), 1.5);
    vec2 flow = vec2(phi * (64. / TAU), radius * 15.);
    float eddy = noiseAt(flow * vec2(1.,.17), footprint*2.55);
    flow.y += eddy * 1.2;
    float wisps = noiseAt(flow, footprint*15.);
    float threads = noiseAt(flow * vec2(2., 2.4), footprint*36.);
    float knots = noiseAt(flow * vec2(4., .85), footprint*12.75);
    return (.16 + eddy) * (.17 + wisps*wisps + .63*threads + .36*knots);
}

// A few long-lived, trailing concentrations of gas carry the eye around
// the orbit while smaller filaments turn over inside them.
float gas(float radius, float angle, float footprint) {
    float cycle = time / 3.6;
    float a = (fract(cycle)-.5)*3.6;
    float b = (fract(cycle+.5)-.5)*3.6;
    float turbulenceLight = mix(plasma(radius,angle,b,footprint),plasma(radius,angle,a,footprint),
                      .5-.5*cos(cycle*TAU));
    float phase = angle - time*spin + 1.8*(radius-1.);
    float mainArm = exp(7.*(cos(phase)-1.));
    float echo = exp(12.*(cos(phase+2.43+.24*sin(time))-1.));
    float outer = .5 + .5*cos(3.*(angle-.73*time)+5.*radius);
    float heat = mix(.36 + 1.95*mainArm + 1.23*echo, .32+outer, smoothstep(1.18,2.35,radius));
    return heat * (.28 + turbulenceLight*turbulenceLight*1.75);
}

uniform highp sampler2D rays;

// Sample inverse distance at a disk crossing. Zero means the ray escaped.
// The inner edge of the emitting disk is at three horizon radii.
float crossing(float impact, float phi) {
    vec2 size = vec2(textureSize(rays,0));
    vec2 coord = vec2(min(impact,2.)/4. + max(0.,impact-2.)/12.,phi/TAU);
    float u = texture(rays, (coord*(size-1.)+.5)/size).r;
    return 1./max(.001,3.*u);
}

// Hot inner lanes, with a cooler, more diffuse outer disk.
float emission(float radius, float azimuth) {
    // Get the filter width before neighboring pixels can exit.
    float footprint = fwidth(radius);
    if (radius < .92 || radius > 8.) return 0.;
    float edge = smoothstep(.94,1.06,radius);
    float heat = exp(-max(0.,radius-1.06)*1.5);
    float threads = .45 + .96*noiseAt(vec2(.5,radius*59.),footprint*59.);
    float density = gas(radius,azimuth,footprint);
    float rim = exp(-abs(radius-1.07)*22.);
    return edge * (heat * threads * (.42 + density) + rim*(.85+density));
}

uniform float bass;
uniform bool dawn;
// DISK_LIGHTING
void main() {
    vec2 frame = (uv * vec2(1672.,941.) - vec2(1245.,470.)) / 203.;
    if (compact) {
        frame = (uv - .5) * vec2(9., 3.6);
        frame -= (cursor.xy-.5)*vec2(.32,.18)*cursor.z;
    }
    // A gentle, local deflection of light at the pointer.
    vec2 delta = (uv - cursor.xy)*vec2(1672.,941.)/203.;
    float influence = cursor.z * exp(-dot(delta,delta)*2.4);
    frame += vec2(-delta.y,delta.x)*(.085*influence);
    float roll = .279 + .025 * sin(time * .157);
    vec2 p = mat2(cos(roll),-sin(roll),sin(roll),cos(roll)) * frame;
    p *= 1. - .034 * cos(time*.26);

    if (!compact) p *= 1. + .009*sin(transient.z*1.22) + .016*encounter.w - .018*bass;

    // Reflect the view below the orbital plane. The ray table expects
    // the first crossing in [0, pi], including on the return half of an orbit.
    float north = sin(inclination);
    // Pull back slightly at high inclinations so the disk fits the viewport.
    p *= 1. + .38 * smoothstep(.11,.95,abs(north));
    float r = max(.0001,length(p));
    float forward = cos(inclination);
    float tilt = max(abs(north), .001);
    float skyY = p.y;
    p.y *= north < 0. ? -1. : 1.;

    // A ray travels in a plane through the camera and hole. This plane
    // intersects the tilted disk twice, half a turn apart.
    float phi = atan(tilt*r,-forward*p.y);
    float azimuth = atan(p.y, p.x*tilt);
    float primary = crossing(r,phi);
    float secondary = crossing(r,phi+TAU*.5);
    float front = emission(primary,azimuth);
    float back = emission(secondary,azimuth+TAU*.5);
    float opacity = smoothstep(.94,1.07,primary)*(1.-smoothstep(2.4,4.8,primary));
    // Use a broader moving glow for light scattered around the thin disk.
    // Keeping this separate leaves both ray intersections unchanged.
    float angle = atan(p.y,p.x);
    float swirl = angle - time*spin + 2.8*(r-1.22);
    float streaks = noiseAt(vec2(swirl*64./TAU, r*38.),fwidth(r)*38.);
    float knot = exp(9.*(cos(swirl)-1.)) + .74*exp(8.*(cos(swirl-2.7)-1.));
    float scatter = .29 + .64*streaks + 1.54*knot;
    // The near edge is seen almost edge-on, compressing its texture into
    // horizontal bands. Use the disk's coordinates alone across that edge.
    scatter = mix(1.,scatter,smoothstep(.1,.42,abs(p.y)));
    float light = (front + (1.-opacity)*.75*back*smoothstep(1.015,1.06,r))*scatter;
    light = 2.1*log(1.+.65*light);
    // Approximate the unresolved higher order images near the shadow.
    float ring = abs(r-1.);
    float footprint = max(.005,.88*fwidth(r));
    light += (1.-opacity)*(1.86*exp(-ring/footprint)+.12*exp(-ring*31.));
    float side = clamp(p.x/max(1.,r),-1.,1.);
    float beaming = 1./pow(1.+.24*side*forward,2.);
    float plane = abs(p.y + forward*tilt*sqrt(max(.01,1.5-.68*p.x*p.x)));
    float bloom = exp(-plane*7.4 - max(0.,abs(p.x)-1.)*1.35);
    float halo = exp(-abs(r-1.24)*3.4);
    float haze = .7*bloom*pow(abs(forward),4.) + .16*exp(-ring*5.) + .32*halo*scatter*smoothstep(.62,1.08,r);
    vec3 hot = mix(vec3(.36,.57,1.),vec3(1.,.93,.83),smoothstep(.05,2.45,light));
    vec3 intensity = beaming * hot * light * 1.14 + vec3(.45,.49,1.)*haze;
    vec3 glow = 1.-exp(-intensity);
    // The outer disk is much cooler. Keep its long lanes narrow in
    // projection as they recede behind the page content.
    float lanes = smoothstep(1.45,2.4,abs(p.x))*(1.-smoothstep(5.8,8.,primary));
    float height = forward*tilt*(1.2+.17*abs(p.x));
    float dust = exp(-abs(p.y+height)*4.6);
    vec2 flow = vec2(azimuth*64./TAU - time*2.3, primary*14.);
    float strand = noiseAt(flow,14.*fwidth(primary));
    float fine = noiseAt(flow*vec2(2.,2.4),34.*fwidth(primary));
    float tail = lanes * dust * (.14 + 1.45*strand*strand)*(.2+fine);
    float ridge = abs(p.y + height);
    float glint = exp(-ridge*22.)*(.32 + strand)*lanes;
    float outer = smoothstep(2.2,3.9,abs(p.x));
    float disk = (tail + (.74 + 1.5*outer)*glint) * (1. - smoothstep(.14,.36,tilt));
    glow = 1. - (1.-glow)*exp(-vec3(.5,.63,1.) * disk);
    glow *= mix(.88,1.,smoothstep(-3.1,-1.6,frame.x));
    glow = illuminate(glow,p,r,angle,tilt,scatter,skyY);
    glow += bass * (vec3(.16,.28,.42)*exp(-abs(r-1.04)*13.) + .19*glow);
    float alpha = max(1.-smoothstep(1.12,1.84,r),min(1.,glow.b*1.6));
    if (dawn) {
        // Keep the same accretion detail and voice pulses in sunlight.
        vec3 gold = vec3(glow.b*1.16, glow.g*.93+glow.b*.12, glow.r*.88);
        color = vec4(gold+vec3(.033,.049,.118)*alpha, alpha);
        return;
    }
    color = vec4(glow+vec3(.002,.004,.015)*alpha,alpha);
}
