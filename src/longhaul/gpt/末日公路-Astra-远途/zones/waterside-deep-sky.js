import {skyLayer} from './waterside-kit.js';

// These four climates use the current world-direction sky mesh in both direct
// and planar views. Profiles change only the sky mix at a geographic front,
// never rotate with the camera, add a screen grade, or introduce a new pass.
const common=`
uniform vec3 cloudClimate;
float cloudSquare(float v){return v*v;}
// World-direction projection onto a thin layer above the horizon. The shape
// flows in its own direction and different heights have different parallax.
vec2 airSheet(vec3 d,float h,float shear){
  float stretch=max(.084,d.y+h);
  return vec2(d.x+shear*d.z,d.z)/stretch;
}
float billow(vec2 p){
  float broad=n(p);
  float curl=n(p*2.077+vec2(4.14,-2.65)+.36*broad);
  float detail=n(p*5.16+vec2(broad*3.7,curl*2.14));
  return .54*broad+.31*curl+.15*detail;
}
`;
const night=`
          // Moonlit stratocumulus at two elevations. They eclipse dim stars
          // but open up against the luminous upper edge of the aurora.
          vec2 cold=airSheet(d,.042,.14)*vec2(.74,.48)+vec2(clock*.012,-clock*.003+cloudClimate.z);
          float rolls=billow(cold), rifts=billow(cold*1.83+vec2(3.02,-8.73));
          float lower=.079+.035*sin(a.x*2.17+1.26)+.055*(rolls-.48);
          float upper=lower+.112+.035*rifts;
          float depth=smoothstep(lower-.022,lower+.004,y)*(1.-smoothstep(upper-.029,upper+.017,y));
          float mpack=rolls*.72+rifts*.28;
          float shell=smoothstep(.40-.084*cloudClimate.x,.69,mpack)*depth;
          float shape=billow(cold+vec2(.161,-.111));
          float mooncatch=clamp((shape-mpack)*3.3+.29,.0,1.)*exp(-2.37*r);
          float contour=exp(-19.3*abs(mpack-.52))*(.30+.70*mooncatch);
          vec3 pewter=mix(vec3(.065,.128,.245),vec3(.322,.434,.573),.26*contour+.74*mooncatch);
          // The nearest slit thins around the real moon instead of lowering
          // the white disc to a gray coin. Half-lit rims wrap its near cloud.
          float moonGap=smoothstep(.036,.128,r+.046*(.5-shape));
          c=mix(c,pewter,(.68*shell)*(.16+.84*moonGap));
          c+=vec3(.145,.181,.216)*contour*depth*smoothstep(.37,.68,mpack)*exp(-r*3.1)*moonGap;
          float circling=exp(-12.7*abs(r-.052-.035*rifts))*exp(-5.1*r);
          c+=vec3(.095,.114,.134)*circling*depth*shell;
          vec2 wisps=airSheet(d,.172,-.19)*vec2(2.64,1.87)+vec2(-.006*clock,2.8);
          float veil=smoothstep(.635,.785,billow(wisps))*smoothstep(.13,.29,y)*(1.-smoothstep(.34,.53,y));
          c=mix(c,vec3(.182,.29,.43)+vec3(.11,.13,.16)*exp(-r*2.7),.24*veil);
          float haze=fb(vec2(a.x*4.26+clock*.005,y*13.1));
          c=mix(c,vec3(.224,.307,.439),.31*smoothstep(.39,.78,haze)*(1.-smoothstep(.002,.117,y)));
`;
const storm=`
          // A low offshore shelf, roll cloud above it, and scattered shafts.
          // The steel light under its ragged leading lip accentuates the rain.
          float west=a.x+.32+.11*cloudClimate.z;
          float eye=exp(-west*west*3.47);
          float horizon=exp(-13.8*abs(y-.039));
          vec2 moved=vec2(clock*.014+cloudClimate.z,clock*.009);
          vec2 deep=airSheet(d,.178,-.37)*vec2(.391,.413);
          vec2 windBend=vec2(a.x*2.91+y*.803,4.92*y+a.x*1.33);
          float curlBend=n(windBend*.76+vec2(moved.y,-1.11));
          // Tilted slab rather than endless low stripes. Downwind folds are
          // broad angle-space volumes; a little shear from the upper layer
          // gives them shape rather than taking over as parallel rows.
          vec2 top=mix(windBend,deep+1.11*windBend,.25)+moved+
             vec2(.63*curlBend,.91*curlBend);
          float ridge0=billow(vec2(a.x*2.84+moved.x,.781+moved.y*.54));
          float ridge1=n(vec2(a.x*8.90-moved.x*.77,6.23+moved.y));
          float ridge2=n(vec2(a.x*29.6+ridge1*1.8,moved.y+.43));
          float intrusion=exp(-cloudSquare((west-.42)*2.91))*smoothstep(.27,.65,ridge0+.13);
          float retreat=exp(-cloudSquare((west+.51)*2.73));
          float baseLine=.163+.086*cos(2.01*west+1.61)+.161*(ridge0-.5)+.065*(ridge1-.5)+.027*(ridge2-.5)
              -.061*cloudClimate.x-.114*intrusion+.106*retreat;
          float baseShape=billow(top), inner=billow(top*.79+vec2(11.16,4.11)+.38*baseShape);
          float folded=baseShape*.64+inner*.36;
          float bulk=smoothstep(baseLine-.024,baseLine+.061,y+.041*(folded-.46));
          float hood=smoothstep(.32,.79,folded+.22*smoothstep(.13,.44,y));
          float roll=billow(top+vec2(.184,-.206));
          float shade=clamp(.38+2.9*(roll-baseShape)+.27*folded,.05,.93);
          vec3 clear=mix(vec3(.406,.555,.664),vec3(.50,.64,.708),eye);
          clear+=vec3(.20,.12,.055)*eye*horizon;
          vec3 charcoal=mix(vec3(.036,.076,.123),vec3(.269,.353,.429),shade);
          charcoal=mix(charcoal,vec3(.048,.096,.153),hood*.56);
          float lining=exp(-35.5*abs(y-baseLine-.028*(.51-folded)))*(.38+.62*eye);
          c=mix(clear,charcoal,bulk);
          c+=vec3(.209,.247,.279)*lining*(.39+.61*smoothstep(.2,.79,folded));
          float shafts=billow(vec2(a.x*10.7+y*3.4-clock*.065,.79+.24*moved.y));
          float rainWall=smoothstep(.35,.71,shafts)*(1.-smoothstep(.035,max(.060,baseLine+.007),y))*(.45+.27*district);
          c=mix(c,vec3(.282,.443,.553),rainWall);
          c=mix(c,sharedFog,.87*(1.-smoothstep(-.009,.048,y)));
          c+=storm*vec3(.359,.462,.541)*exp(-3.121*cloudSquare(a.x-.32))*(.37+.47*folded)*(.53+.47*bulk);
`;
const salt=`
          // Chalk and brine read cooler against violet-blue, and the high
          // ice haze is an actual halo offset toward the pale sun.
          vec3 sunDir=normalize(vec3(-.38,.211,-1.));
          float r=length(d-sunDir);
          float az=atan(d.x+sunDir.x*.16,-d.z);
          float pearl=exp(-abs(y-.027)*21.6);
          c=mix(vec3(.899,.863,.819),vec3(.466,.640,.770),smoothstep(-.062,.397,y));
          c=mix(c,vec3(.348,.531,.704),smoothstep(.285,.72,y)*.58);
          c+=vec3(.197,.131,.105)*pearl*.55;
          vec2 drift=airSheet(d,.124,.26)*vec2(1.21,2.82)+vec2(.0035*clock,cloudClimate.z*.74);
          float mat=billow(drift), strands=billow(drift*vec2(2.4,1.81)+vec2(9.67,mat*1.45));
          float fan=billow(vec2(az*4.12+y*2.45,y*16.01)+vec2(.01*cloudClimate.z,mat));
          float s=mat*.42+strands*.32+fan*.26;
          float veil=smoothstep(.46-.035*cloudClimate.x,.715,s)*smoothstep(.023,.113,y);
          float spot=billow(drift+vec2(.14,-.111));
          vec3 silk=mix(vec3(.723,.76,.819),vec3(.995,.941,.884),.49+.38*s-.29*spot+.21*exp(-r*2.8));
          c=mix(c,silk,veil*.72);
          // True broad-angle ice arc, thin and broken by layered cloud.
          float sector=smoothstep(.20,.64,fan)*(.28+.72*smoothstep(.087,.36,y));
          float halo=(.047*exp(-84.*abs(r-.376))+.027*exp(-36.*abs(r-.376)))*sector;
          float pillar=exp(-70.*abs(a.x-atan(sunDir.x,-sunDir.z)))*exp(-9.2*abs(y-.18));
          c+=vec3(.311,.252,.195)*exp(-r*10.1)+halo*vec3(.90,.82,.73)+.033*pillar*vec3(.97,.84,.68);
          c=mix(c,vec3(.988,.955,.898),1.-smoothstep(.023,.026,r));
`;
const wetland=`
          vec3 sunDir=normalize(vec3(.54,.139,-1.));
          float r=length(d-sunDir),sunSide=exp(-2.23*(a.x-.49)*(a.x-.49));
          float belt0=exp(-13.0*abs(y-.025));
          c=mix(vec3(.657,.731,.699)+vec3(.283,.165,.066)*sunSide*belt0,
                vec3(.294,.491,.555),smoothstep(-.045,.426,y));
          // Large cumulus beneath broad feathery pools have their own depth
          // and catch light on the water side of the fen instead of a flat hue.
          vec2 p=vec2(a.x*3.91+.97*y,8.87*y-1.32*a.x)+vec2(-.006*clock,cloudClimate.z*.89);
          vec2 l=airSheet(d,.245,-.27)*vec2(.716,1.332)+p*.71;
          float field=billow(p),deep=billow(p*.772+vec2(-6.71,.87)+field*.92);
          float wisps=billow(l*vec2(1.77,2.67)+vec2(12.4,2.13+deep*.77));
          float mask=field*.56+deep*.44;
          float lightSide=billow(p+vec2(.166,-.099)),facing=clamp(.49+2.8*(lightSide-field),.02,.98);
          float cover=smoothstep(.383-.039*cloudClimate.x,.649,mask+.065*wisps)*smoothstep(.043,.142,y);
          float slit=exp(-19.24*abs(mask-.482))*exp(-r*4.31)*(.33+.67*facing);
          vec3 fenCloudBase=mix(vec3(.526,.625,.633),vec3(.863,.816,.683),.15+.48*facing+.30*exp(-r*5.7));
          c=mix(c,fenCloudBase,cover*.91);
          c+=vec3(.24,.182,.105)*slit*smoothstep(.055,.123,y);
          float highs=smoothstep(.51,.77,wisps)*smoothstep(.085,.29,y);
          c=mix(c,vec3(.836,.827,.734),highs*.29);
          float veil=exp(-abs(y-.018-.016*n(vec2(a.x*8.63,44.+clock*.003)))*32.3);
          c=mix(c,vec3(.739,.788,.741)+vec3(.119,.098,.011)*sunSide,veil*.34);
          c+=vec3(.327,.205,.083)*exp(-r*11.2)*(.57+.43*(1.-cover));
          c=mix(c,vec3(.996,.894,.705),(.72+.28*(1.-cover))*(1.-smoothstep(.020,.025,r)));
`;
function sub(source,a,b,render){
  const i=source.indexOf(a),j=source.indexOf(b,i+a.length);
  if(i<0||j<=i)throw new Error('Four-climate sky base markers changed: '+a);
  return source.slice(0,i)+render+source.slice(j);
}
const clamp=(v)=>Math.max(0,Math.min(1,v));
export function deepClimateSky(env,mode){
  const api=skyLayer(env,mode);
  const mesh=env.scene.children.findLast(o=>o.name===mode+' sky');
  const m=mesh?.material;
  if(!m?.isShaderMaterial)throw new Error('Missing single existing sky for '+mode);
  m.uniforms.cloudClimate={value:new env.THREE.Vector3(.55,0,0)};
  let s=m.fragmentShader;
  s=s.replace('      float ridge(float x,float k){',common+'      float ridge(float x,float k){');
  if(mode==='night'){
    s=sub(s,'          float haze=fb(vec2(a.x*5.27','          for(int i=0;i<3;i++){',night);
    s=s.replace('float y0=a.y-gap,north=', 'gap+=.037*sin(a.x*6.4+cloudClimate.z*1.39);float y0=a.y-gap,north=');
    s=s.replace('c+=mix(vec3(.034,.592,.428),vec3(.217,.089,.379),smoothstep(.043,.21,y0))*gleam*curtain;',
      `float fold=pow(.23+.77*n(vec2(a.x*41.2+y0*8.4-clock*.042,.81+clock*.009)),2.3);
       float soft=exp(-abs(y0+.056+.026*sin(a.x*9.14+clock*.045))*30.6)*smoothstep(.048,.227,y);
       float fringe=exp(-24.1*abs(y0-.061-.014*curtain))*smoothstep(.11,.34,y);
       c+=mix(vec3(.059,.633,.466),vec3(.324,.116,.504),smoothstep(.022,.18,y0))*gleam*curtain;
       c+=vec3(.209,.365,.242)*soft*fold*.51+vec3(.247,.111,.292)*fringe*fold*.31;`);
  }
  if(mode==='storm')s=sub(s,'          // Two squall lines','#elif SCENE_MODE == 2',storm);
  if(mode==='salt')s=sub(s,'          // A light hot mirage','#else',salt);
  if(mode==='wetland')s=sub(s,'          // Muted golden afternoon','#endif',wetland);
  m.fragmentShader=s;
  return {update(frame,flash=0,severity=.65){
    const d=frame.s, field=.57+.23*Math.sin(d*.00149+.94)+.20*Math.sin(d*.000703-2.16);
    const travel=.66*Math.sin(d*.000274+1.55)+.38*Math.sin(d*.000946+.8);
    m.uniforms.cloudClimate.value.set(clamp(mode==='storm'?.68*severity+.32*field:field),.3+.7*severity,travel);
    api.update(frame,flash,severity);
  },dispose(){api.dispose();}};
}
