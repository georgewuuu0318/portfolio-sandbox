// Accessibility patch for the vendored Decap CMS 3.18.0 distribution.
import { readFileSync, writeFileSync } from 'node:fs';

const bundle = new URL('../public/admin/decap-cms.js', import.meta.url);
let code = readFileSync(bundle, 'utf8');
const list = 'function eAe({items:e,children:t,onSortEnd:n,keys:r})';
const handle = 'function nAe({children:e,id:t}){const{attributes:n,listeners:r}=$Z({id:t});return gc("div",{...n,...r,children:e})}';
const originalListBody = 'const i={distance:4},o=nQ(tQ(KQ,{activationConstraint:i}),tQ(XQ,{activationConstraint:i}));return gc("div",{children:gc(xZ,{modifiers:[HZ],collisionDetection:lQ,sensors:o,onDragEnd:function({active:e,over:t}){n({oldIndex:r.indexOf(e.id),newIndex:r.indexOf(t.id)})},children:gc(NZ,{items:e,children:t})})})}';
const replacements = [
  [list + '{' + originalListBody, `const portfolioKeyboardOrder=vi().createContext(null);
${list}{
  const i={distance:4},o=nQ(tQ(KQ,{activationConstraint:i}),tQ(XQ,{activationConstraint:i}));
  const [announcement,announce]=vi().useState("");
  function move(oldIndex,newIndex){
    if(oldIndex<0||newIndex<0||newIndex>=r.length||newIndex===oldIndex)return;
    n({oldIndex,newIndex});
    announce("已移到第 "+(newIndex+1)+" 個項目，共 "+r.length+" 個");
  }
  const keyboard=(id,key)=>{const index=r.indexOf(id);move(index,index+(key==="ArrowUp"?-1:1))};
  return mc("div",{children:[
    gc(xZ,{modifiers:[HZ],collisionDetection:lQ,sensors:o,onDragEnd:({active,over})=>{if(over)move(r.indexOf(active.id),r.indexOf(over.id))},
      children:gc(NZ,{items:e,children:gc(portfolioKeyboardOrder.Provider,{value:keyboard,children:t})})}),
    gc("span",{role:"status","aria-live":"polite",className:"portfolio-order-announcement",children:announcement})
  ]})
}`],
  [handle, `function nAe({children:e,id:t}){
  const{attributes:n,listeners:r}=$Z({id:t});
  const move=vi().useContext(portfolioKeyboardOrder);
  return gc("div",{...n,...r,"aria-label":"排序項目，以方向鍵上移或下移","aria-keyshortcuts":"ArrowUp ArrowDown",
    onKeyDown(event){
      if(!move||(event.key!=="ArrowUp"&&event.key!=="ArrowDown"))return;
      event.preventDefault();
      const element=event.currentTarget;
      move(t,event.key);
      requestAnimationFrame(()=>element.isConnected&&element.focus());
    },children:e})
}`],
];

if (code.includes('const portfolioKeyboardOrder=')) process.exit(0);
for (const [original, updated] of replacements) {
  if (code.split(original).length !== 2) throw new Error('Decap bundle does not match the pinned accessibility patch.');
  code = code.replace(original, () => updated);
}
writeFileSync(bundle, code);
