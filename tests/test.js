const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const spoken=[];
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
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
  const attrs=[...d.querySelectorAll('*')].flatMap(e=>[...e.attributes].filter(a=>a.name.startsWith('data-')&&a.name!=='data-id'&&!(a.name==='data-mode'&&/^(warm|pair)$/.test(a.value))).map(a=>a.name+'='+a.value));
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
  console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0);
},300);
