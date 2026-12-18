const {JSDOM}=require('jsdom');const fs=require('fs');
const spoken=[];const html=fs.readFileSync(process.argv[2],'utf8');
const dom=new JSDOM(html,{url:'https://x.test/',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
  w.SpeechSynthesisUtterance=function(t){this.text=t};
  w.speechSynthesis={speak:u=>spoken.push(u.text),cancel(){},getVoices:()=>[{name:'Samantha',lang:'en-US'}],onvoiceschanged:null};
}});
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const HALLS={school:[{x:268,y0:40,y1:560},{y:200,x0:268,x1:732},{x:732,y0:40,y1:395},{x:500,y0:200,y1:457},{y:457,x0:378,x1:622}]};
const onAny=(h,[x,y])=>h.some(s=>s.x!==undefined?Math.abs(x-s.x)<1.6&&y>=s.y0-1.6&&y<=s.y1+1.6:Math.abs(y-s.y)<1.6&&x>=s.x0-1.6&&x<=s.x1+1.6);
(async()=>{
  await wait(300);
  const w=dom.window,d=w.document,$=id=>d.getElementById(id);
  const pos=()=>$('walker').getAttribute('transform').match(/[-\d.]+/g).map(Number);
  const pd=dir=>d.querySelector(`#pad .pd.${dir}`);
  const down=dir=>pd(dir).dispatchEvent(new w.Event('pointerdown',{bubbles:true,cancelable:true}));
  const up=dir=>pd(dir).dispatchEvent(new w.Event('pointerup',{bubbles:true}));
  const facing=()=>$('walker').classList.contains('h')?'side':'front/back';
  let offHall=0; const watch=setInterval(()=>{ if(!onAny(HALLS.school,pos())) offHall++; },8);
  ok(!$('pad').hidden && d.querySelectorAll('#pad .pd').length===4,'warm-up shows 4 arrow buttons');
  $('m-make').click(); ok($('pad').hidden,'Make a place hides the arrows');
  $('m-pair').click(); ok(!$('pad').hidden,'Pair Round shows the arrows');
  ok(pos().join()==='500,206','walker starts at the entrance');
  // facing down already: hold Down walks
  down('down'); await wait(500);
  ok($('walker').classList.contains('walking') && pos()[1]>230 && pos()[0]===500,'holding Down walks down the hallway');
  up('down'); const p1=pos(); await wait(200);
  ok(pos().join()===p1.join() && !$('walker').classList.contains('walking'),'letting go stops the walker anywhere');
  // tap a new arrow: turn only
  down('left'); up('left'); await wait(150);
  ok(pos().join()===p1.join() && facing()==='side','tapping Left only turns the walker');
  // hold Left in the middle of a hallway: wall blocks
  down('left'); await wait(400); up('left');
  ok(pos().join()===p1.join(),'walls stop the walker (no hallway to the left here)');
  // walk up to the corner area then hold Left: corner help slides to the turn
  down('up'); up('up'); down('up'); await wait(250); up('up');
  const p2=pos(); ok(p2[1]<p1[1],'holding Up walks back up');
  down('left'); up('left'); down('left'); await wait(1500); up('left');
  const p3=pos(); ok(p3[1]===200 && p3[0]<480,'near the corner, holding Left turns into the top hallway');
  down('left'); await wait(3000); up('left');
  ok(pos().join()==='268,200','the walker stops at the end of the hallway');
  down('down'); up('down'); down('down'); await wait(800); up('down');
  ok(pos()[0]===268 && pos()[1]>300,'then down the left hallway');
  // keyboard arrows
  const k=(t,key)=>d.dispatchEvent(new w.KeyboardEvent(t,{key,bubbles:true}));
  const p4=pos(); k('keydown','ArrowUp'); k('keyup','ArrowUp'); k('keydown','ArrowUp'); await wait(400); k('keyup','ArrowUp');
  ok(pos()[1]<p4[1],'keyboard arrow keys work too');
  ok(offHall===0,'walker never left the hallways ('+offHall+' off-hall frames)');
  // pair round still hides the answer and the arrows do not reveal it
  d.querySelector('.place[data-id="music"]').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
  $('hide').click();
  ok(pos().join()==='500,206','Hide & Pass sends the walker back to the entrance');
  down('down'); await wait(400); up('down');
  ok(d.querySelectorAll('.place.sel,.place.win,.place.dim').length===0 && !$('app').innerHTML.includes('I like'),'walking during the guess shows nothing about the answer');
  // warm-up: walk away by hand, then the auto walk still follows the halls
  $('m-warm').click(); $('go').click();
  down('down'); up('down'); down('down'); await wait(300); up('down');
  const nm=spoken[spoken.length-1];
  const g=[...d.querySelectorAll('.place')].find(e=>e.getAttribute('aria-label')===nm) ; ok(!!g,'warm-up names a place');
  offHall=0; g.dispatchEvent(new w.MouseEvent('click',{bubbles:true})); await wait(2800);
  ok(offHall===0,'auto walk from a mid-hallway spot stays on the hallways');
  // build map and center map: walker moves there too
  $('map-center').click(); $('m-pair').click();
  const c0=pos(); down('up'); up('up'); down('up'); await wait(400); up('up');
  ok(pos()[1]<c0[1] && pos()[0]===c0[0],'arrows work on the Community Center map');
  clearInterval(watch);
  console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0);
})();
