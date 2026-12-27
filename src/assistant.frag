// Shared sky lighting follows the projected center and tilt of both disks.
uniform vec4 encounter; // hero star center, intensity and gesture energy
uniform vec4 mood; // typing, thinking, speaking, syllable level
uniform vec3 transient; // expanding wave progress, unavailable, orbit time

// A sparse star field, evaluated in bent sky coordinates.
float sparks(vec2 sky, float clock) {
    vec2 cell = floor(sky);
    vec2 seed = textureLod(turbulence,(cell+.5)/vec2(64.,256.),0.).rr;
    seed.y = fract(seed.x*37.);
    vec2 offset = fract(sky) - .2 - seed*.6;
    float shape = exp(-dot(offset,offset)*144.);
    return shape * smoothstep(.71,.97,fract(17.*seed.x)) *
        (.75+.25*sin(clock*1.7 + 21.*seed.y));
}

vec3 illuminate(vec3 diskColor, vec2 p, float r, float angle, float tilt, float scatter, float skyY) {
    float typing=mood.x, thinking=mood.y, speaking=mood.z, voice=mood.w;
    float orbit=transient.z;
    float breath=.5+.5*sin(orbit*1.22);
    float wave=abs(transient.x);
    float front=exp(-abs(r-1.-wave*2.35)*11.)*(1.-wave);
    float edge=abs(r-1.);
    float outside=smoothstep(.97,1.04,r);
    vec3 blue=vec3(.21,.49,1.);
    vec3 tint=mix(blue,vec3(.59,.24,1.),thinking);
    tint=mix(tint,vec3(.10,.92,1.),speaking);
    float gain=1.+.28*thinking+.14*breath+.47*voice;
    vec3 base=diskColor * mix(vec3(.84,.96,1.15),.42+tint, .45*(thinking+speaking));
    // A circulating band inside the diffuse light scattered by the disk.
    float arc=.5+.5*cos(2.*angle-2.5*time+3.*r);
    float mist=exp(-edge*3.8)*(.24+.27*arc+.16*scatter);
    float rim=exp(-edge*(42.-17.*voice));
    float surge=.12+.11*breath+.35*typing+.6*thinking+voice*1.85;
    vec3 light=tint*outside*(mist*(.61+surge)+rim*(.48+surge));
    vec3 ripple = transient.x<0. ? vec3(.35,.62,1.) : vec3(.94,.97,1.);
    light += ripple * front * (.65+.21*arc);
    // Differential rotation shears the dust into short arcs. Changing
    // the radial phase draws the inner grains toward the shadow.
    float radius=length(vec2(p.x,p.y/(.40+tilt)));
    float pull=typing*.43+thinking*.74;
    float track=radius+pull+time*.21;
    float phase=atan(p.y,p.x*(.40+tilt))-time*.58;
    vec2 plane=vec2(phase*64./TAU,track*4.);
    float flecks=sparks(plane,orbit)*smoothstep(1.05,1.48,radius)
        *(1.-smoothstep(3.,5.4,radius))*outside;
    vec2 lensed=p*(1.-.77/max(1.,r*r));
    float stars=sparks(lensed*4.6+vec2(.08*orbit,0.),orbit)*smoothstep(1.15,1.62,r);
    light += (tint+.36)*(stars*.87+flecks*(1.4+pull));
    // A few pearl-like knots trace the curved outer lanes. The tail fades
    // before the next orbit, then drops toward the dark central shadow.
    float lane=radius+.24*sin(phase*2.+time*.75)-.24*p.y;
    float band=(lane+pull*.56)*1.28;
    float tip=fract((phase+lane*.56)*3./TAU+floor(band)*.38);
    float filament=abs(fract(band)-.5);
    float knot=exp(-filament*39.-min(tip*26.,(1.-tip)*120.)) + .15*exp(-filament*24.-tip*5.);
    light += (.56+tint)*knot*(1.+pull)*smoothstep(1.25,1.87,radius)
          *(1.-smoothstep(3.1,4.5,radius))*outside;
    if (!compact) {
        // Concentrate a slow asymmetric surge in the existing rotating arc.
        float flare = smoothstep(.76,1.,sin(orbit*.68));
        float charge = encounter.w;
        float crest = arc * arc * (.5+.5*cos(angle-time));
        light += outside*(tint+.25)*(rim+mist)*crest*(flare*.95+charge*1.7);
        if (encounter.z>0.) {
            vec2 d=vec2(p.x,skyY)-encounter.xy;
            // Only shade a small region around the falling star.
            if (dot(d,d)<.25) {
                float inward=clamp(2.04-length(encounter.xy),0.,1.);
                float along=dot(d,vec2(encounter.y,-encounter.x));
                float across=r-length(encounter.xy);
                float trail=exp(-abs(across)*94.-abs(along)*(along>0.?12.-8.*inward:100.));
                float core=exp(-dot(d,d)*1600.);
                light+=vec3(.57,.82,1.)*outside*encounter.z*(core*5.+trail*1.9);
            }
        }
    }
    // Preserve the black shadow and keep the disk's hot white filaments.
    vec3 result=1.-(1.-min(base*gain,vec3(1.)))*exp(-light);
    return result*(1.-.28*transient.y);
}
