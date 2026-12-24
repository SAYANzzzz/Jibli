import assert from "node:assert/strict";
import { restorePaper } from "../src/invitationPaper.ts";

for(const lightInk of [false,true]) {
  const width=200,height=120;
  const paper=lightInk?30:235,ink=lightInk?245:25;
  const data=new Uint8ClampedArray(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    const i=(y*width+x)*4;
    const shade=paper+(x+y)%3;
    data.set([shade,shade,shade,255],i);
  }
  const background=data.slice();
  for(let y=48;y<62;y++)for(const left of [70,87,104])for(let x=left;x<left+4;x++)data.set([ink,ink,ink,255],(y*width+x)*4);
  const {pixels}=restorePaper(data,width,height,[{box:[25,25,50,50],paper:`rgb(${paper},${paper},${paper})`,lightInk}]);
  let filled=0;
  for(let p=0;p<width*height;p++)if(pixels[p*4+3]) {
    filled++;
    assert(Math.abs(pixels[p*4]-background[p*4])<8,'Restoration must match the nearby paper');
  }
  assert(filled>168&&filled<1500,'Only ink and its antialiased edge should be covered');
  assert.equal(pixels[(30*width+50)*4+3],0,'The rest of the field must remain transparent');
  assert.equal(pixels[(54*width+72)*4+3],255,'Original lettering must be fully removed');
}
console.log("PASS: light/dark ink cleanup restores paper without opaque field rectangles.");
