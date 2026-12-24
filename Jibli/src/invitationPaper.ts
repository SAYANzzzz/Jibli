import type { TextSlot } from "./invitationTextLayouts";

const luminance = (r:number,g:number,b:number) => .2126*r+.7152*g+.0722*b;

/** Fill only printed ink pixels from their immediate paper neighbours. */
export function restorePaper(data: Uint8ClampedArray, width:number, height:number, regions:{box:TextSlot["box"];paper:string;lightInk?:boolean;protectObjects?:boolean;allowLargeText?:boolean}[]) {
  const mask=new Uint8Array(width*height);
  for(const {box:[bx,by,bw,bh],paper,lightInk,protectObjects,allowLargeText} of regions) {
    const rgb=paper.match(/[\d.]+/g)?.map(Number) || [240,235,225];
    const light=luminance(rgb[0],rgb[1],rgb[2]);
    const left=Math.max(1,Math.floor(bx*width/100)),top=Math.max(1,Math.floor(by*height/100));
    const right=Math.min(width-2,Math.ceil((bx+bw)*width/100)),bottom=Math.min(height-2,Math.ceil((by+bh)*height/100));
    const regionWidth=right-left,regionHeight=bottom-top;
    const candidates=new Uint8Array(width*height);
    const lightText=lightInk??light<128;
    for(let y=top;y<bottom;y++)for(let x=left;x<right;x++) {
      const p=y*width+x,i=p*4;
      const difference=luminance(data[i],data[i+1],data[i+2])-light;
      if(lightText?(!lightInk||luminance(data[i],data[i+1],data[i+2])>170)&&difference>30:difference < -42)candidates[p]=1;
    }
    // Large shapes and objects entering a field from outside are artwork, not type.
    for(let y=top;y<bottom;y++)for(let x=left;x<right;x++)if(candidates[y*width+x]===1) {
      const component=[y*width+x];candidates[y*width+x]=2;
      let touchesEdge=false;
      for(let i=0;i<component.length;i++) {
        const p=component[i],px=p%width,py=Math.floor(p/width);
        if(px<=left||px>=right-1||py<=top||py>=bottom-1)touchesEdge=true;
        for(const d of [-width,-1,1,width])if(candidates[p+d]===1){candidates[p+d]=2;component.push(p+d);}
      }
      const area=regionWidth*regionHeight;
      if(!allowLargeText&&component.length>area*.4 || protectObjects&&touchesEdge&&component.length>area*.08)continue;
      for(const p of component)for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++) {
        const target=p+dy*width+dx;
        if(target>width&&target<mask.length-width)mask[target]=1;
      }
    }
  }
  const originalMask=mask.slice();
  const output=new Uint8ClampedArray(data.length);
  const queue=new Int32Array(width*height);
  let start=0,end=0;
  const neighbours=[-width-1,-width,-width+1,-1,1,width-1,width,width+1];
  for(let p=width+1;p<mask.length-width-1;p++)if(mask[p]===1&&neighbours.some(d=>mask[p+d]===0)) {mask[p]=2;queue[end++]=p;}
  while(start<end) {
    const p=queue[start++];let r=0,g=0,b=0,count=0;
    for(const d of neighbours)if(mask[p+d]===0) {const i=(p+d)*4;r+=data[i];g+=data[i+1];b+=data[i+2];count++;}
    if(!count)continue;
    const i=p*4;data[i]=r/count;data[i+1]=g/count;data[i+2]=b/count;mask[p]=0;
    output[i]=data[i];output[i+1]=data[i+1];output[i+2]=data[i+2];output[i+3]=255;
    for(const d of neighbours)if(mask[p+d]===1) {mask[p+d]=2;queue[end++]=p+d;}
  }
  return {pixels:output,mask:originalMask};
}

