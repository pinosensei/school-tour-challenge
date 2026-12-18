const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const spoken=[];
const dom=new JSDOM(html,{url:'https://x.test/',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
  w.SpeechSynthesisUtterance=function(t){this.text=t};
  w.speechSynthesis={speak:u=>spoken.push(u.text),cancel(){},getVoices:()=>[{name:'Samantha',lang:'en-US'}],onvoiceschanged:null};
}});
const d=dom.window.document;let fails=0;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const tap=id=>d.querySelector(`.place[data-id="${id}"]`).dispatchEvent(new dom.window.MouseEvent('click',{bubbles:true}));
const btn=id=>d.getElementById(id);
const text=()=>d.body.textContent;
const byName=id=>id&&d.querySelector(`.place[data-id="${id}"]`).getAttribute('aria-label');
const panel=()=>d.getElementById('panel').textContent;
setTimeout(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  ok(d.getElementById('m-warm').classList.contains('on'),'opens on Warm-up');
  btn('m-pair').click();
  ok(d.querySelectorAll('.place').length===15,'15 places on the map');
  ok(btn('hide').disabled,'Hide & Pass disabled before a choice');
  // Choose: library
  tap('library');
  ok(d.querySelector('.place.sel')?.dataset.id==='library','library highlighted for guide');
  ok(panel().includes('I like books.'),'guide sees clue "I like books."');
  tap('music');
  ok(d.querySelectorAll('.place.sel').length===1&&d.querySelector('.place.sel').dataset.id==='music','guide can change pick (music)');
  ok(panel().includes('I like music.')&&!panel().includes('I like books.'),'clue follows the new pick');
  tap('library');
  btn('hide').click();
  // Hidden checks
  ok(d.querySelectorAll('.place.sel,.place.win,.place.dim').length===0,'after Hide & Pass: no highlight on any place');
  const classes=[...d.querySelectorAll('.place')].map(g=>g.getAttribute('class'));
  ok(classes.every(c=>c==='place'),'after Hide & Pass: all six places look the same ('+new Set(classes).size+' style)');
  ok(!panel().includes('I like')&&!panel().toLowerCase().includes('library'),'after Hide & Pass: clue and answer not in the panel');
  ok(!d.getElementById('app').innerHTML.includes('I like'),'after Hide & Pass: no clue text anywhere in the page');
  const attrs=[...d.querySelectorAll('*')].flatMap(e=>[...e.attributes].filter(a=>a.name.startsWith('data-')&&a.name!=='data-id'&&!(a.name==='data-dir'&&/^(up|down|left|right)$/.test(a.value))&&!(a.name==='data-mode'&&/^(warm|pair|make)$/.test(a.value))).map(a=>a.name+'='+a.value));
  ok(attrs.length===0,'after Hide & Pass: no hidden data attribute holds the answer');
  ok(!d.getElementById('hide'),'Hide & Pass button gone in guess phase');
  ok(d.getElementById('role').textContent==='Visitor','header shows Visitor');
  // Wrong guess
  tap('gym');
  ok(!!d.getElementById('try')&&panel().includes('Try again'),'wrong guess shows "Try again"');
  ok(d.querySelectorAll('.place.sel,.place.win,.place.dim').length===0,'wrong guess reveals nothing on the map');
  ok(!panel().toLowerCase().includes('library'),'wrong guess does not name the answer');
  tap('music');
  ok(panel().includes('Try again')&&!d.getElementById('yes'),'second wrong guess still allows retry');
  // Correct
  tap('library');
  ok(d.querySelector('.place.win')?.dataset.id==='library','correct guess highlights library');
  ok(d.getElementById('yes')?.textContent==='This is my favorite place.','shows "This is my favorite place."');
  ok(!!d.getElementById('switch'),'Switch Roles button shown');
  // Taps after reveal do nothing
  tap('gym');ok(d.querySelector('.place.win')?.dataset.id==='library','taps after reveal change nothing');
  // Switch roles
  btn('switch').click();
  ok(d.querySelectorAll('.place.sel,.place.win,.place.dim').length===0,'Switch Roles clears highlight');
  ok(btn('hide')&&btn('hide').disabled,'Switch Roles: fresh choice, Hide & Pass disabled again');
  ok(!panel().includes('I like')&&!panel().includes('This is my favorite'),'Switch Roles: old clue and reveal gone');
  ok(d.getElementById('role').textContent==='Guide'&&panel().includes('Round 2'),'Switch Roles: new guide, round 2');
  // New round with a different answer; old answer must not count
  tap('gym');btn('hide').click();
  tap('library');
  ok(panel().includes('Try again')&&!d.getElementById('yes'),'old answer (library) no longer wins in round 2');
  tap('gym');
  ok(d.querySelector('.place.win')?.dataset.id==='gym','round 2 answer (gym) wins');
  // Every place works as an answer
  const ids=[...d.querySelectorAll('.place')].map(g=>g.dataset.id);
  let all=true;for(const id of ids){btn('switch').click();tap(id);btn('hide').click();tap(id);if(d.querySelector('.place.win')?.dataset.id!==id)all=false;}
  ok(all,'each of the 15 places can be chosen and guessed');
  // Secret survives a trip to the warm-up and back
  btn('switch').click(); tap('science'); btn('hide').click();
  btn('m-warm').click(); btn('m-pair').click();
  ok(d.querySelectorAll('.place.sel,.place.win,.place.dim,.place.found').length===0 && !d.getElementById('app').innerHTML.includes('I like'),'pair secret stays hidden after visiting Warm-up');
  tap('science'); ok(d.querySelector('.place.win')?.dataset.id==='science','pair round still works after visiting Warm-up');
  // ---- Warm-up ----
  btn('m-warm').click();
  ok(!!btn('go'),'Warm-up shows Start');
  btn('go').click();
  const name=()=>spoken[spoken.length-1];
  const idOf=n=>[...d.querySelectorAll('.place')].find(g=>g.getAttribute('aria-label')===n).dataset.id;
  ok(spoken.length===1 && !!name(),'Start speaks the first place name ("'+name()+'")');
  ok(!d.getElementById('panel').textContent.includes(name()),'name is heard, not shown');
  ok(panel().includes('Place 1 of 15'),'shows Place 1 of 15');
  const first=idOf(name()); const other=[...d.querySelectorAll('.place')].map(g=>g.dataset.id).find(i=>i!==first);
  tap(other);
  ok(!!d.getElementById('try') && panel().includes('Place 1 of 15'),'wrong tap: Try again, same place');
  ok(d.querySelectorAll('.place.found').length===0,'wrong tap marks nothing green');
  await wait(600); ok(name()===byName(first),'wrong tap replays the same name');
  const before=spoken.length; btn('listen').click(); ok(spoken.length===before+1 && name()===byName(first),'Listen again replays it');
  tap(first);
  ok(d.querySelector('.place.found')?.dataset.id===first && !d.getElementById('try'),'right tap: green highlight, Try again gone');
  ok(panel().includes('Place 2 of 15'),'moves to place 2');
  await wait(800); ok(name()!==byName(first),'next name spoken');
  const heard=new Set([byName(first)]);
  for(let k=2;k<=15;k++){ const n=name(); heard.add(n); tap(idOf(n)); await wait(750); }
  ok(heard.size===15,'all 15 places asked once each');
  ok(d.getElementById('done')?.textContent==='All done!','All done! at the end');
  ok(d.querySelectorAll('.place.found').length===15,'all 15 green at the end');
  btn('again').click();
  ok(panel().includes('Place 1 of 15') && d.querySelectorAll('.place.found').length===0,'Play again restarts fresh');
  btn('m-pair').click();
  ok(d.querySelectorAll('.place.found').length===0,'no warm-up green on the pair map');
  // ---- Make a place ----
  const ev=(el,t)=>el.dispatchEvent(new dom.window.Event(t,{bubbles:true}));
  const type=(id,v)=>{const e=d.getElementById(id);e.value=v;ev(e,'input')};
  btn('m-make').click();
  ok(d.querySelectorAll('.slotg').length===3,'Make a place shows 3 empty spots');
  d.querySelector('.slotg').dispatchEvent(new dom.window.MouseEvent('click',{bubbles:true}));
  ok(!!d.getElementById('mk-name'),'tapping an empty spot opens the form');
  d.getElementById('mk').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));
  ok(d.getElementById('mk-msg')?.textContent.includes('Type a name'),'empty name is refused');
  type('mk-name','library'); d.getElementById('mk').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));
  ok(d.getElementById('mk-msg')?.textContent.includes('already'),'duplicate name is refused');
  type('mk-name','secret garden'); type('mk-clue','I like flowers.');
  d.querySelector('[data-icon="flower"]').click(); d.querySelector('[data-color="2"]').click();
  ok(d.getElementById('mk-name').value==='secret garden','typed name survives picking a picture and color');
  btn('mk-save').click();
  ok(!!d.querySelector('.place[aria-label="secret garden"]'),'secret garden appears on the map');
  ok(d.querySelectorAll('.place').length===16 && d.querySelectorAll('.slotg').length===2,'16 places, 2 empty spots left');
  // tricky text is shown as text, not code
  d.querySelectorAll('.slotg')[0].dispatchEvent(new dom.window.MouseEvent('click',{bubbles:true}));
  type('mk-name','<b>roof</b> & top'); btn('mk-save').click();
  ok(!d.querySelector('#map b') && [...d.querySelectorAll('.place')].some(g=>g.getAttribute('aria-label')==='<b>roof</b> & top'),'odd characters stay plain text');
  const roof=[...d.querySelectorAll('.place')].find(g=>g.getAttribute('aria-label')==='<b>roof</b> & top').dataset.id;
  // saved on the tablet
  const saved=JSON.parse(dom.window.localStorage.getItem('schoolTour.myPlaces.v1'));
  ok(saved.length===2 && saved[0].name==='secret garden' && saved[0].clue==='I like flowers.','places saved on this tablet');
  // pair round with custom place
  btn('m-pair').click(); btn('switch')?.click();
  const sg=d.querySelector('.place[aria-label="secret garden"]').dataset.id;
  tap(sg); ok(panel().includes('I like flowers.'),'guide sees the custom clue');
  btn('hide').click();
  ok(!d.getElementById('app').innerHTML.includes('I like flowers') && d.querySelectorAll('.place.sel,.place.win,.place.dim').length===0,'custom place and clue hidden after Hide & Pass');
  tap('gym'); ok(panel().includes('Try again'),'wrong guess on a custom round can retry');
  tap(sg); ok(d.querySelector('.place.win')?.dataset.id===sg && !!d.getElementById('yes'),'custom place can be guessed and revealed');
  btn('switch').click(); tap(roof); ok(!d.querySelector('#panel .clue') && panel().includes('Think of a clue'),'place with no clue shows a clue prompt');
  btn('hide').click();
  // warm-up includes custom places
  btn('m-warm').click(); btn('go').click();
  ok(panel().includes('of 17'),'warm-up goes through 17 places');
  const heard2=new Set();
  for(let k=1;k<=17;k++){ const n=name(); heard2.add(n); tap(idOf(n)); await wait(750); }
  ok(heard2.has('secret garden') && heard2.size===17 && d.getElementById('done'),'warm-up asks the custom places too');
  // reload keeps places
  const dom2=new JSDOM(html,{url:'https://x.test/',runScripts:'dangerously'});
  dom2.window.localStorage.setItem('schoolTour.myPlaces.v1',dom.window.localStorage.getItem('schoolTour.myPlaces.v1'));
  // (separate jsdom instances share no storage; check by reloading same window instead)
  // edit and delete
  btn('m-make').click();
  d.querySelector('[data-edit="'+sg+'"]').click(); type('mk-name','flower garden'); btn('mk-save').click();
  ok(!!d.querySelector('.place[aria-label="flower garden"]') && !d.querySelector('.place[aria-label="secret garden"]'),'Edit renames the place');
  // deleting a hidden secret resets the pair round
  btn('m-pair').click(); ok(d.getElementById('role').textContent==='Visitor','pair round still waiting on roof guess');
  btn('m-make').click(); tap(roof); btn('mk-del').click();
  ok(!d.querySelector('.place[data-id="'+roof+'"]') && d.querySelectorAll('.slotg').length===2,'Delete removes the place and frees its spot');
  btn('m-pair').click(); ok(d.getElementById('role').textContent==='Guide' && btn('hide')?.disabled,'deleting the hidden place restarts the choice');
  btn('m-make').click(); btn('rs').click(); ok(!!btn('rs-yes'),'Delete all asks first'); btn('rs-no').click();
  ok(d.querySelectorAll('.place').length===16,'Keep them keeps places');
  btn('rs').click(); btn('rs-yes').click();
  ok(d.querySelectorAll('.place').length===15 && JSON.parse(dom.window.localStorage.getItem('schoolTour.myPlaces.v1')).length===0,'Delete all clears places and storage');
  // three max
  for(let k=0;k<3;k++){ d.querySelector('.slotg').dispatchEvent(new dom.window.MouseEvent('click',{bubbles:true})); type('mk-name','spot '+k); btn('mk-save').click(); }
  ok(d.querySelectorAll('.slotg').length===0 && panel().includes('All 3 spots'),'only 3 own places');
  // reload from storage
  const keep=dom.window.localStorage.getItem('schoolTour.myPlaces.v1');
  const dom3=new JSDOM(html,{url:'https://x.test/',runScripts:'dangerously',beforeParse(w){w.localStorage.setItem('schoolTour.myPlaces.v1',keep)}});
  await wait(300);
  ok(dom3.window.document.querySelectorAll('.place').length===18,'places come back after reloading');
  const dom4=new JSDOM(html,{url:'https://x.test/',runScripts:'dangerously',beforeParse(w){w.localStorage.setItem('schoolTour.myPlaces.v1','[{"id":"my1","slot":0,"name":"x","icon":"star","color":"red;x"}, "junk", {"id":"bad"}]')}});
  await wait(300);
  ok(dom4.window.document.querySelectorAll('.place').length===15,'broken saved data is ignored');
  // ---- Map tabs, second map, walking character ----
  const W=()=>d.getElementById('walker').getAttribute('transform');
  ok(btn('map-school').classList.contains('on') && !!btn('map-center'),'map tabs show, School first');
  btn('map-center').click();
  ok(d.querySelectorAll('.place').length===18 && !!d.querySelector('.place[aria-label="swimming pool"]'),'Community Center map has 18 places');
  ok(btn('map-center').classList.contains('on') && dom.window.localStorage.getItem('schoolTour.map.v1')==='center','map choice is remembered');
  ok(JSON.parse(dom.window.localStorage.getItem('schoolTour.myPlaces.v1')).length===3 && d.querySelectorAll('.slotg').length===3,'own places belong to their map');
  btn('m-pair').click();
  ok(btn('role').textContent==='Guide' && W()==='translate(365.0 556.0)','new map starts a fresh round, walker at the entrance');
  tap('pool'); btn('hide').click();
  const attrs2=[...d.querySelectorAll('*')].flatMap(e=>[...e.attributes].filter(a=>a.name.startsWith('data-')&&a.name!=='data-id'&&!(a.name==='data-dir'&&/^(up|down|left|right)$/.test(a.value))&&!(a.name==='data-mode'&&/^(warm|pair|make)$/.test(a.value))).map(a=>a.name));
  ok(attrs2.length===0 && d.querySelectorAll('.place.sel,.place.win,.place.dim').length===0 && W()==='translate(365.0 556.0)','center map: secret hidden, walker stays at the entrance');
  tap('gym'); ok(panel().includes('Try again') && W()==='translate(365.0 556.0)','wrong guess: walker does not move');
  tap('pool'); await wait(120);
  ok(d.getElementById('walker').classList.contains('walking'),'reveal: walker starts walking');
  await wait(2800);
  ok(W()==='translate(305.0 212.0)' && !d.getElementById('walker').classList.contains('walking'),'walker arrives at the swimming pool door');
  btn('switch').click(); ok(W()==='translate(365.0 556.0)','Switch Roles sends the walker back to the entrance');
  // warm-up walks from place to place
  btn('m-warm').click(); btn('go').click();
  const f1=name(); tap(idOf(f1)); await wait(2800);
  const a1=W(); ok(a1!=='translate(365.0 556.0)','warm-up: walker walks to the right answer');
  tap(idOf(name())); await wait(2800);
  ok(W()!==a1,'warm-up: walker walks on to the next place');
  // character picker
  btn('charbtn').click();
  ok(!btn('charpick').hidden && d.querySelectorAll('.cp').length===10,'character picker shows 10 characters');
  d.querySelector('[data-char="hana"]').click();
  ok(btn('charpick').hidden && dom.window.localStorage.getItem('schoolTour.char.v1')==='hana' && btn('charbtn').getAttribute('aria-label').includes('Hana'),'picking Hana saves the walker');
  ok(!d.querySelector('[data-char]'),'picker closed, no leftover buttons');
  // back to school
  btn('map-school').click();
  ok(d.querySelectorAll('.place').length===18 && W()==='translate(500.0 206.0)','School map comes back with its own places');
  console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0);
},300);
