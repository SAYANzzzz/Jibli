import type { TextSlot } from "./invitationTextLayouts";
import { optimizedImage } from "./optimizedImage";
import { restorePaper } from "./invitationPaper";

const cache = new Map<string, Promise<HTMLCanvasElement>>();

export function invitationInkCleanup(image:string, slots:TextSlot[]) {
  const cacheKey=image+JSON.stringify(slots.map(slot=>[slot.box,slot.erase]));
  let pending=cache.get(cacheKey);
  if(!pending) {
    pending=(async()=>{
      const picture=new Image();picture.src=optimizedImage(image);await picture.decode();
      const canvas=document.createElement('canvas');
      canvas.width=picture.naturalWidth;canvas.height=picture.naturalHeight;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      if(!ctx)throw new Error('Artwork preparation unavailable');
      ctx.drawImage(picture,0,0);
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
      const regions=slots.map(slot=>{
        const box=slot.erase || slot.box;
        const [bx,by,bw,bh]=box;
        const bins=new Uint32Array(512),sums=new Float64Array(512*3);
        for(let y=Math.max(0,Math.floor(by*canvas.height/100));y<Math.min(canvas.height,(by+bh)*canvas.height/100);y+=2)
          for(let x=Math.max(0,Math.floor(bx*canvas.width/100));x<Math.min(canvas.width,(bx+bw)*canvas.width/100);x+=2){
            const i=(y*canvas.width+x)*4,r=pixels.data[i],g=pixels.data[i+1],b=pixels.data[i+2];
            const bin=(r>>5)*64+(g>>5)*8+(b>>5);bins[bin]++;sums[bin*3]+=r;sums[bin*3+1]+=g;sums[bin*3+2]+=b;
          }
        let dominant=0;for(let i=1;i<bins.length;i++)if(bins[i]>bins[dominant])dominant=i;
        const n=bins[dominant]||1;
        const lightInk=/intimate-vows|midnight-silver|popup-party/.test(image)||slot.color==="#fff"||slot.color==="#eee"||slot.color==="#fff8ee";
        return {box,paper:`rgb(${sums[dominant*3]/n},${sums[dominant*3+1]/n},${sums[dominant*3+2]/n})`,lightInk:lightInk?true:undefined,protectObjects:image.includes('intimate-vows'),allowLargeText:slot.field==='year'||slot.field==='name'};
      });
      const restored=restorePaper(pixels.data,canvas.width,canvas.height,regions);
      pixels.data.set(restored.pixels);ctx.putImageData(pixels,0,0);
      return canvas;
    })().catch(error=>{cache.delete(cacheKey);throw error;});
    if(cache.size>=12)cache.delete(cache.keys().next().value!);
    cache.set(cacheKey,pending);
  }
  return pending;
}
