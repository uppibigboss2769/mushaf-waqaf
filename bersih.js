// Live cleaning: closes the pauses between phrases (tape bleed), and for the Murattal lowers the late studio echo.
// The words themselves and their timing are left alone. Total delay is about 0.1 second.
const N=2048,H=512;
class FFT{constructor(n){this.n=n;this.c=new Float32Array(n/2);this.s=new Float32Array(n/2);for(let i=0;i<n/2;i++){this.c[i]=Math.cos(2*Math.PI*i/n);this.s[i]=Math.sin(2*Math.PI*i/n);}this.r=new Uint16Array(n);const b=Math.log2(n);for(let i=0;i<n;i++){let x=i,y=0;for(let k=0;k<b;k++){y=y<<1|x&1;x>>=1;}this.r[i]=y;}}
  run(a,b,inv){const n=this.n,r=this.r;for(let i=0;i<n;i++){const j=r[i];if(j>i){let t=a[i];a[i]=a[j];a[j]=t;t=b[i];b[i]=b[j];b[j]=t;}}
    for(let l=2;l<=n;l<<=1){const h=l>>1,st=n/l;for(let i=0;i<n;i+=l)for(let k=0;k<h;k++){const c=this.c[k*st],s=inv?this.s[k*st]:-this.s[k*st],p=i+k,q=p+h,x=a[q]*c-b[q]*s,y=a[q]*s+b[q]*c;a[q]=a[p]-x;b[q]=b[p]-y;a[p]+=x;b[p]+=y;}}
    if(inv)for(let i=0;i<n;i++){a[i]/=n;b[i]/=n;}}}
class Bersih extends AudioWorkletProcessor{
  constructor(){super();this.f=new FFT(N);this.w=new Float32Array(N);for(let i=0;i<N;i++)this.w[i]=Math.sin(Math.PI*(i+.5)/N);
    this.in=new Float32Array(N);this.ol=new Float32Array(N);this.q=new Float32Array(H);this.fi=0;this.re=new Float32Array(N);this.im=new Float32Array(N);
    const K=N/2+1;this.E=new Float32Array(K);this.hist=[0,1,2,3].map(()=>new Float32Array(K));this.hp=0;this.g1=new Float32Array(K).fill(1);this.g=new Float32Array(K);this.k=new Float32Array(K);this.al=Math.pow(10,-20*H/sampleRate/10);
    this.B=Math.round(sampleRate*.005);this.LA=12;this.dl=new Float32Array(this.B*this.LA);this.dp=0;this.bi=0;this.bs=0;this.m=[0,0,0];this.run=0;this.pk=-200;this.t=0;this.last=-1e9;this.db=-62;this.cur=0;this.tg=0;this.sm=[0,0,0,0,0];this.lv=-99;this.echo=false;
    this.port.onmessage=e=>{const d=e.data;if(d.k){const hz=d.hz;for(let i=0;i<K;i++){const x=i*sampleRate/N/hz,j=Math.min(d.k.length-1,Math.floor(x)),n=Math.min(d.k.length-1,j+1);this.k[i]=d.k[j]+(d.k[n]-d.k[j])*Math.min(1,x-j);}}if('lv' in d){this.lv=d.lv;this.echo=!!d.echo;}};}
  frame(){const{re,im,w,E,g,g1}=this,K=N/2+1;for(let i=0;i<N;i++){re[i]=this.in[i]*w[i];im[i]=0;}
    if(this.echo){this.f.run(re,im,false);const old=this.hist[this.hp],a=this.al;for(let i=0;i<K;i++){E[i]=a*E[i]+(1-a)*old[i];const p=re[i]*re[i]+im[i]*im[i];old[i]=p;g[i]=Math.sqrt(Math.max(.01,1-this.k[i]*E[i]*1.7/(p+1e-9)));}this.hp=(this.hp+1)&3;
      let p=g[0];for(let i=0;i<K;i++){const x=g[i],n=i<K-1?g[i+1]:x,v=(p+x+n)/3,z=(v+g1[i])/2;p=x;g1[i]=v;re[i]*=z;im[i]*=z;if(i&&i<N/2){re[N-i]=re[i];im[N-i]=-im[i];}}this.f.run(re,im,true);}
    const o=this.ol;for(let i=0;i<N;i++)o[i]+=re[i]*w[i]/2;this.q.set(o.subarray(0,H));o.copyWithin(0,H);o.fill(0,N-H);this.in.copyWithin(0,H);}
  block(){ // one 5 ms block of level; decides the gain 60 ms earlier in the output
    const d=Math.max(-120,10*Math.log10(this.bs/this.B+1e-12));this.bs=0;this.m.shift();this.m.push(d);const av=(this.m[0]+this.m[1]+this.m[2])/3;this.t++;
    if(av>this.lv-30){this.run++;this.pk=Math.max(this.pk,d);if(this.run>=7||this.pk>=this.lv-18)this.last=this.t;}else{this.run=0;this.pk=-200;}
    const idle=(this.t-this.LA-this.last)*.005;this.db=this.lv<=-90||idle<.12?0:Math.max(-62,this.db-62*.005/.22);this.sm.shift();this.sm.push(this.db);this.tg=Math.pow(10,(this.sm[0]+this.sm[1]+this.sm[2]+this.sm[3]+this.sm[4])/100);}
  process(I,O){const x=I[0],o=O[0][0],n=o.length,c=x.length;
    for(let i=0;i<n;i++){let v=0;for(let k=0;k<c;k++)v+=x[k][i];if(c>1)v/=c;
      this.in[N-H+this.fi]=v;const y=this.q[this.fi];if(++this.fi===H){this.fi=0;this.frame();}
      this.bs+=y*y;const z=this.dl[this.dp];this.dl[this.dp]=y;if(++this.dp===this.dl.length)this.dp=0;if(++this.bi===this.B){this.bi=0;this.block();}
      this.cur+=(this.tg-this.cur)*.012;o[i]=z*this.cur;}
    for(let k=1;k<O[0].length;k++)O[0][k].set(o);return true;}
}
registerProcessor('bersih',Bersih);
