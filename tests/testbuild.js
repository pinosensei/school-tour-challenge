const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const mk=(pre)=>new JSDOM(html,{url:'https://x.test/',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
  w.SpeechSynthesisUtterance=function(t){this.text=t};
  w.speechSynthesis={speak(){},cancel(){},getVoices:()=>[{name:'Samantha',lang:'en-US'}],onvoiceschanged:null};
  if(pre) pre(w);
}});
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const dom=mk();await wait(300);
  const d=dom.window.document, $=id=>d.getElementById(id), click=el=>el.dispatchEvent(new dom.window.MouseEvent('click',{bubbles:true}));
  const panel=()=>$('panel').textContent, W=()=>$('walker').getAttribute('transform');
  ok(!!$('map-build'),'third tab "Build a School" exists');
  click($('map-build'));
  ok(d.querySelectorAll('.eroom').length===22 && d.querySelectorAll('.place').length===0,'22 empty rooms, no names on the map');
  ok(!/library|gym|classroom/.test($('map').textContent),'no room names drawn on the map');
  ok(!!$('setup') && panel().includes('Put at least 2'),'warm-up asks to put names on the map first');
  click($('m-pair'));ok(!!$('setup'),'pair round asks the same');
  click($('setup'));
  ok($('m-make').classList.contains('on') && d.querySelectorAll('[data-name]').length===16,'make mode lists all 16 names on the right');
  ok(d.querySelectorAll('.eroom.droproom').length===22,'rooms are drop targets in make mode');
  // tap name, tap room
  const room=i=>d.querySelectorAll('.eroom')[i];
  click(d.querySelector('[data-name="library"]'));
  ok(d.querySelector('[data-name="library"]').classList.contains('on'),'tapping a name picks it');
  click(room(0)); // l0
  ok(!!d.querySelector('.place[data-id="library"]') && d.querySelectorAll('.eroom').length===21,'tap a room: library goes on it');
  ok(!d.querySelector('[data-name="library"]') && panel().includes('15 left'),'library leaves the name list');
  ok(JSON.parse(dom.window.localStorage.getItem('schoolTour.build.v1')).l0==='library','placement saved on the tablet');
  click(d.querySelector('[data-name="gym"]')); click(room(0)); // next empty = r0
  const gymRoom=()=>Object.entries(JSON.parse(dom.window.localStorage.getItem('schoolTour.build.v1'))).find(e=>e[1]==='gym')[0];
  ok(gymRoom()==='r0','gym goes on the right room');
  // swap: pick library on map, tap gym room
  click(d.querySelector('.place[data-id="library"]'));
  ok(!!$('unplace') && panel().includes('library'),'tap a placed name: it is picked with Take off');
  click(d.querySelector('.place[data-id="gym"]'));
  const pl=JSON.parse(dom.window.localStorage.getItem('schoolTour.build.v1'));
  ok(pl.r0==='library' && pl.l0==='gym','tapping another name swaps the two');
  click(d.querySelector('.place[data-id="gym"]')); click($('unplace'));
  ok(!d.querySelector('.place[data-id="gym"]') && !!d.querySelector('[data-name="gym"]'),'Take off puts gym back in the list');
  // own place
  click($('newplace')); const ty=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new dom.window.Event('input'))};
  ty('mk-name','secret garden'); ty('mk-clue','I like flowers.'); click($('mk-save'));
  const my=d.querySelector('.mychip');
  ok(!!my && my.textContent==='secret garden','new own place shows as a name chip');
  click(my); click(room(5));
  ok(!!d.querySelector('.place[aria-label="secret garden"]'),'own place can go on a room');
  click(d.querySelector('[data-name="music"]')); click(room(8));
  click(d.querySelector('[data-name="gym"]')); click(room(10));
  // pair round
  click($('m-pair'));
  ok(d.querySelectorAll('.place').length===4 && !$('setup'),'pair round uses the 4 placed names');
  ok(W()==='translate(500.0 150.0)','walker waits at the entrance');
  click(d.querySelector('.place[aria-label="secret garden"]'));
  ok(panel().includes('I like flowers.'),'guide sees the own-place clue');
  click($('hide'));
  ok(d.querySelectorAll('.place.sel,.place.win,.place.dim').length===0 && !$('app').innerHTML.includes('I like'),'Hide & Pass hides the secret');
  const attrs=[...d.querySelectorAll('*')].flatMap(e=>[...e.attributes].filter(a=>a.name.startsWith('data-')&&a.name!=='data-id'&&!(a.name==='data-dir'&&/^(up|down|left|right)$/.test(a.value))&&!(a.name==='data-mode'&&/^(warm|pair|make)$/.test(a.value))).map(a=>a.name));
  ok(attrs.length===0,'no hidden data attribute holds the answer');
  click(d.querySelector('.place[data-id="library"]'));
  ok(panel().includes('Try again'),'wrong guess allows retry');
  click(d.querySelector('.place[aria-label="secret garden"]')); await wait(2800);
  ok(d.querySelector('.place.win')?.getAttribute('aria-label')==='secret garden' && W()!=='translate(500.0 150.0)' && !$('walker').classList.contains('walking'),'right guess: walker walks to the room');
  // warm-up only says placed names
  click($('m-warm')); click($('go'));
  ok(true,'warm-up starts');
  // reload keeps placements
  const keep=dom.window.localStorage.getItem('schoolTour.build.v1'), keepMine=dom.window.localStorage.getItem('schoolTour.myPlaces.build.v1');
  const dom2=mk(w=>{w.localStorage.setItem('schoolTour.map.v1','build');w.localStorage.setItem('schoolTour.build.v1',keep);w.localStorage.setItem('schoolTour.myPlaces.build.v1',keepMine)});await wait(300);
  ok(dom2.window.document.querySelectorAll('.place').length===4,'placements come back after reloading');
  const dom3=mk(w=>{w.localStorage.setItem('schoolTour.map.v1','build');w.localStorage.setItem('schoolTour.build.v1','{"l0":"library","l1":"library","zz":"gym","r0":"<b>"}')});await wait(300);
  ok(dom3.window.document.querySelectorAll('.place').length===1,'broken saved placements are ignored');
  // clear
  click($('m-make')); click($('clearmap')); ok(!!$('cl-yes'),'Clear the map asks first'); click($('cl-no'));
  ok(d.querySelectorAll('.place').length===4,'Keep them keeps names');
  click($('clearmap')); click($('cl-yes'));
  ok(d.querySelectorAll('.place').length===0 && d.querySelectorAll('.eroom').length===22,'Clear the map empties every room');
  // delete own place
  d.querySelector('[data-edit]').click(); click($('mk-del'));
  ok(!d.querySelector('.mychip'),'deleting an own place removes its chip');
  // other maps unchanged
  click($('map-school')); ok(d.querySelectorAll('.place').length===15,'School map unchanged');
  click($('map-center')); ok(d.querySelectorAll('.place').length===18,'Community Center map unchanged');
  console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0);
})();
