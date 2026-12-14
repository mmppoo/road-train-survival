// Old channel light. A ruled, tapered brick drum, salt marks at the base,
// corbel courses, radial gallery, glazed lantern and segmented copper cap.
export function channelLight({P,B,L,toe,deck,quay}){
 const red=0xaa4b2f,chalk=0xf9e8bf,trim=0x37544f,beam=0xf4c785;
 const at=(i,r,y)=>[r*Math.cos(i),y,r*Math.sin(i)];
 const edge=(a,b,w,col,k='iron')=>L(k,...a,...b,w,col);
 const disc=(r,h,y,col,kind='drum')=>B(kind,0,y,0,2*r,h,2*r,col);
 const H=deck+10.35;
 quay(-14,29,7,deck,-4.05);
 const foot=Math.min(toe(0,0),toe(2.2,0),toe(-2.2,0),-3.84);
 disc(3.43,deck-foot,(deck+foot)/2,0xbab396,'ashlar');
 disc(3.57,.89,.32,0x858571,'ashlar');
 disc(3.56,.38,deck-.16,0xd2c3a6,'ashlar');
 disc(3.09,.36,deck+.19,0x706554);
 const R=t=>2.81-.67*t;
 // The same taper is used to set recesses and sill stones.
 for(let j=0;j<6;j++){
  const y=deck+(H-deck)*(j+.5)/6;
  disc(R(j/6),(H-deck)/6+.031,y,j===3||j===4?red:chalk,'taper');
  disc(R(j/6)+.082,.094,deck+(H-deck)*j/6,j===4?red:0xe2cfaa);
 }
 for(let k=0;k<3;k++){
  const y=deck+1.39+k*3.01,r=R((y-deck)/(H-deck));
  for(let i=0;i<5;i++){
   const a=6.283185*i/5-1.6+.42*k;
   const A=(shift,d,h)=>[Math.cos(a)*(r+d)-Math.sin(a)*shift,y+h,Math.sin(a)*(r+d)+Math.cos(a)*shift];
   const door=k===0&&i===0;
   const w=door?.61:.324,h=door?1.27:.71;
   const face=(offset,d,z,b,g,c)=>B('iron',...A(offset,d,z),b,g,.16,c,[0,a-Math.PI/2,0]);
   face(0,.017,0,w*2,h*2,0x22383f);
   for(const side of [-1,1]){
    face(side*w,.082,0,.11,h*2+.21,trim);
    face(0,.093,side*h,w*2+.26,.108,trim);
   }
   face(0,.119,-h-.053,w*2+.36,.104,0xe5c992);
   if(!door){
    face(0,.108,0,.046,h*2,beam);
    face(0,.108,0,w*2,.046,beam);
   }
  }
 }
 for(const [r,y,h,c] of [[2.33,-.16,.22,trim],[2.57,.08,.22,chalk],[2.91,.26,.25,trim],[2.97,.43,.123,beam],
  [1.73,.65,.31,red],[1.69,.92,.21,trim],[1.75,3.41,.24,trim],[1.98,3.57,.13,red],[1.84,3.68,.09,beam]])disc(r,h,H+y,c);
 disc(.68,1.71,H+2.17,0xffd887,'optic');
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,b=a+Math.PI/12;
  edge(at(a,2.87,H+.44),at(a,2.87,H+1.55),.067,trim,'pipe');
  for(const h of [.92,1.53])edge(at(a,2.87,H+h),at(b,2.87,H+h),.056,h>1?beam:trim,'pipe');
  if(i%2===0){
   edge(at(a,2.21,H-.8),at(a,2.83,H+.23),.194,trim);
   edge(at(a,1.57,H+.9),at(a,1.57,H+3.47),.13,trim);
   const A=at(a,1.53,H+2.16),Q=at(a+Math.PI/6,1.53,H+2.16);
   edge(A,Q,.068,trim,'pipe');
  }
  edge(at(a,1.92,H+3.71),at(a,.19,H+4.99),.061,beam,'pipe');
 }
 disc(1.93,1.29,H+4.34,red,'cap');
 disc(.26,.46,H+5.17,trim);
 disc(.065,1.88,H+6.03,beam);
 L('pipe',-.75,H+6.32,0,.75,H+6.32,0,.077,trim);
 for(const sh of [-1,1])L('pipe',.73,H+6.32,0,.32,H+6.32+.21*sh,0,.084,red);
 // East service door connects to the jetty around a curved landing.
 for(let i=0;i<24;i++){
  const a=Math.PI*1.03+i*.061,b=a+.061;
  edge(at(a,3.11,deck+.08),at(b,3.11,deck+.08),.44,0xeec399,'timber');
  if(!(i%4))edge(at(a,3.42,deck-.18),at(a,3.42,deck+1.02),.104,trim,'pipe');
  edge(at(a,3.42,deck+.98),at(b,3.42,deck+.98),.082,beam,'pipe');
 }
}

// On the last reach an exposed cable wheel hoists the lock leaf. The wheel
// lies in the cross-stream plane so the open spiderwork silhouettes the sky.
export function floodMachine({P,B,L,deck,ctx}){
 const H=deck+7.44,Y=deck+3.82;
 const dark=0x334448,ochre=0xea9a42,iron=0x974228,shale=0x65776b;
 const edge=(a,b,w,c,k='iron')=>L(k,...a,...b,w,c);
 // Watertight access drum with anti-slip platform and caged external stair.
 const x=.68,z=-4.24;
 B('ashlar',x,(Y-4)/2,z,3.23,Y+4,3.23,0xcfba9c);
 B('drum',x,Y,z,3.81,.42,3.81,dark);
 for(let i=0;i<26;i++){
  const a=i*.31,b=a+.31,h=.26+i*(Y-.23)/26;
  const Q=(t,r,y)=>[x+Math.cos(t)*r,y,z+Math.sin(t)*r];
  B('iron',...Q(a,2.12,h),1.24,.103,.775,i%3===1?shale:dark,[0,a,0]);
  edge(Q(a,2.62,h),Q(a,2.62,h+1.11),.061,ochre,'pipe');
  edge(Q(a,2.62,h+1.11),Q(b,2.62,h+1.11+(Y-.23)/26),.092,ochre,'pipe');
 }
 for(const j of [1,3]){
  const X=j*6.82,D=H-.57,C=-3.61;
  const R=2.53;
  const p=(a,r,z)=>[X+r*Math.sin(a),D+r*Math.cos(a),C+z];
  for(const sh of [-1,1]){
   const x=X+sh*1.52;
   edge([x,Y-.12,C],[X,D,C],.28,iron);
   edge([x,Y-.12,C],[X,D,-.62],.18,dark);
   B('iron',x,Y,C+.77,.44,.29,2.38,dark);
   B('pipe',x,Y-.23,C+.33,.22,.64,.22,ochre);
  }
  edge([X,D,C-.66],[X,D,.73],.43,dark,'pipe');
  for(let i=0;i<36;i++){
   const a=i*Math.PI/18,b=a+Math.PI/18;
   for(const z of [-.21,.21]){
    edge(p(a,R,z),p(b,R,z),.209,iron);
    edge(p(a,R-.28,z),p(b,R-.28,z),.112,ochre);
   }
   edge(p(a,R+.07,-.32),p(a,R+.07,.32),.168,dark);
   if(i%3===0){
    edge(p(a,.2,0),p(b,R-.28,0),.17,ochre);
    edge(p(a,.9,0),p(a-.35,R-.28,0),.09,iron);
   }
  }
  for(const [z,r,d,c]of [[.0,.61,.69,iron],[-.38,.42,.19,ochre],[-.53,.23,.16,dark]])B('pipe',X,D,C+z,r*2,d,r*2,c,[Math.PI/2,0,0]);
 }
}
