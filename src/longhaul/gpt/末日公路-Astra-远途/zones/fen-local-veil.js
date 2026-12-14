import {wind} from './waterside-kit.js';
const poolFogs=[[1171,-1,36],[1278,1,41],[3798,1,32],[11104,1,42],[47484,-1,39],[68633,1,52]];

// Long low ribbons encounter mud and reeds at their true world distance.
// Existing soft atmospheric volume handles the rest of the chapter. These
// rare local surface scuds only frame geographically authored open water.
export function placeFenVeils(ctx){
  const {THREE:T,start,length,road,anchor,group,low}=ctx,points=[],uv=[],gain=[],faces=[];
  for(const [s,f,x] of poolFogs){
    if(s<start||s>=start+length)continue;
    const count=low?2:3;
    for(let i=0;i<count;i++){
      const u=s-start+9.43*i-.251, width=47.3+12.2*i, slope=.566+.122*i;
      const p=road(u,f*(x+i*3.81)),h=-anchor.y+.29+.46*i,ceiling=1.49+.98*i;
      const j=points.length/3;
      for(const [a,b]of [[0,0],[1,0],[1,1],[0,1]]){
        points.push(p.x+f*width*(a-.5),h+ceiling*b,p.z+(a-.5)*width*slope);
        uv.push(a,b);gain.push(wind(i,s)*.51+.49);
      }
      faces.push(j,j+1,j+2,j,j+2,j+3);
    }
  }
  if(!points.length)return;
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geom.setAttribute('scudUV',new T.Float32BufferAttribute(uv,2));
  geom.setAttribute('seed',new T.Float32BufferAttribute(gain,1));geom.setIndex(faces);
  const mat=new T.ShaderMaterial({depthWrite:false,transparent:true,side:T.DoubleSide,
    vertexShader:`
       attribute vec2 scudUV;attribute float seed; varying vec2 q;varying float k,range;
       void main(){vec4 p=modelViewMatrix*vec4(position,1.);q=scudUV;k=seed;range=-p.z;gl_Position=projectionMatrix*p;}
      `,fragmentShader:`
       varying vec2 q;varying float k,range;
       float hh(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
       float n(vec2 p){vec2 x=floor(p),v=fract(p);v=v*v*(3.-2.*v);
         return mix(mix(hh(x),hh(x+vec2(1,0)),v.x),mix(hh(x+vec2(0,1)),hh(x+1.),v.x),v.y);}
       void main(){
         float swirl=n(vec2(q.x*6.11+7.56*k,q.y*1.62-4.2*k));
         float plume=n(vec2(q.x*12.27+7.91*k,q.y*2.11+swirl*.61));
         float cusp=sin(q.x*5.72+k*15.2)*.171+(.56*swirl+.44*plume-.497)*.32;
         float shape=(1.-smoothstep(.42,1.,abs(q.x*2.-1.)))*(1.-smoothstep(.07,.52,abs(q.y-.47-cusp)));
         float depth=smoothstep(15.8,41.,range)*(1.-smoothstep(95.,159.,range));
         float a=.194*shape*depth*(.34+.66*smoothstep(.29,.81,swirl*.68+plume*.32));
         if(a<.004)discard;
         gl_FragColor=vec4(vec3(.728,.776,.683)+.079*swirl,a);
       }
      `});
  const mesh=new T.Mesh(geom,mat);mesh.name='localized glade shelf mist';mesh.renderOrder=4;
  group.add(mesh);
}
