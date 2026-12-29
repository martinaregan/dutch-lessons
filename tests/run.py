"""Runs the app with a pretend voice and mic. Usage: python3 tests/run.py (needs playwright)"""
import subprocess, sys, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8123', '-d', str(root)], stderr=subprocess.DEVNULL)
MOCK = """
window.said=[];window.WRONG=false;window.recs=0;
Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[{name:'Ellen',lang:'nl-BE',voiceURI:'e'},{name:'Xander',lang:'nl-NL',voiceURI:'x'},{name:'Daniel',lang:'en-GB',voiceURI:'d'}],cancel(){},speak(u){said.push([u.lang,u.text]);setTimeout(()=>u.onend&&u.onend(),0)},addEventListener(){}}});
window.SpeechSynthesisUtterance=function(t){this.text=t};
window.webkitSpeechRecognition=window.SpeechRecognition=function(){this.start=()=>{recs++;setTimeout(()=>{const a=window.WRONG?'banaan':window.answer(this.lang);if(a){const r=[{transcript:a}];r.isFinal=true;this.onresult({results:[r]});}this.onend()},0)};this.stop=this.abort=()=>{this.onend&&this.onend()}};
HTMLMediaElement.prototype.play=function(){if(this.tagName==='AUDIO'){clips.push(this.src);setTimeout(()=>this.onended&&this.onended(),0)}return Promise.resolve()};window.clips=[];
const st=window.setTimeout;window.setTimeout=(f,t,...a)=>st(f,t>=3000?t:Math.min(t,1),...a);
"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        g = c.new_page(); errs = []; g.on('pageerror', lambda e: errs.append(str(e))); g.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        g.add_init_script(MOCK); g.goto('http://localhost:8123/'); g.wait_for_timeout(300)
        bad = g.evaluate("""()=>{const o=[];
          const ids=new Set();for(const i of ITEMS){if(ids.has(i.id))o.push('dup '+i.id);ids.add(i.id);if(!judge([i.nl],[i.nl,...i.acc]).ok)o.push('self '+i.nl);if(!judgeEn([i.en],i).ok)o.push('en '+i.en);
            for(const k of ITEMS)if(k!==i&&judge([k.nl],[i.nl,...i.acc]).ok)o.push('confuses '+i.nl+' <- '+k.nl)}
          for(const w of WEEKS){if(!w.review){const a=itemsOf(w.n);for(const s of[1,2]){const n=a.filter(i=>i.ses===s).length;if(n<1||n>5)o.push('week '+w.n+' s'+s+' has '+n)}}
            for(const t of w.role.turns)for(const x of[t.ex,...(t.ok||[])])if(!x.includes('*')&&!judge([fill(x)],[t.ex,...(t.ok||[])]).ok)o.push('role '+x)}
          const yes=[['7','zeven'],['Het is 15:30','Het is half vier'],['Ik heet Fiona','Ik heet {name}'],['ik ben 27 jaar','Ik ben {age} jaar'],['€ 2,50','twee euro vijftig'],['hallo hallo','hallo'],['Hoe heet je','Hoe heet jij?'],['Goede morgen','goedemorgen']];
          for(const[h,n]of yes){const i=ITEMS.find(x=>x.nlRaw===n);if(!judge([h],[i.nl,...i.acc]).ok)o.push('should pass '+h)}
          const no=[['mijn vriendin','mijn vriend'],['ik vind het niet leuk','Ik vind het leuk'],['hij is','zij is'],['zes','zus'],['veertien','dertien'],['donderdag','dinsdag'],['hij heeft','zij heeft']];
          for(const[h,n]of no){const i=ITEMS.find(x=>x.nlRaw===n)||{nl:n,acc:[]};if(judge([h],[i.nl,...i.acc]).ok)o.push('should fail '+h+' for '+n)}
          if(numNL(27)!=='zevenentwintig'||numNL(22)!=='tweeëntwintig')o.push('numbers');if(voiceFor('nl').name!=='Xander')o.push('voice');return o}""")
        print('content:', bad or 'ok')
        # The pretend student always knows the answer
        g.evaluate("""()=>{const t0=turn;turn=T=>{window.answer=l=>l.startsWith('nl')?T.nl:T.en;return t0(T)};put('set:hands',true)}""")
        for n in range(1, 25):
            for s in (1, 2, 3):
                r = g.evaluate("([n,s])=>run(n,s).then(()=>({cur:current(),err:window.lastError&&String(window.lastError),done:sesDone(n,s)}))", [n, s])
                if r['err'] or not r['done']: print('FAIL', n, s, r)
            if n < 24 and r['cur'] != n + 1: print('did not move on', n, r)
        print('all 72 sessions, hands-free; recognitions:', g.evaluate('recs'))
        r = g.evaluate("""()=>{put('p:3',0);WRONG=true;return run(3,3).then(()=>{WRONG=false;return [sesDone(3,3),sesDone(3,1),sesDone(3,2)]})}""")
        print('failing voice test keeps the lessons:', r == [False, True, True])
        r = g.evaluate("()=>{const a=merge({'p:1':{v:8,t:5}},{'p:1':{v:9,t:7},'p:2':{v:8,t:1},junk:{t:1}});return a['p:1'].v===9&&!!a['p:2']&&!a.junk}"); print('merge:', r)
        miss = g.evaluate("[...ITEMS.map(i=>i.nl),...SIGNS.flat().map(x=>x[0]),...WEEKS.flatMap(w=>w.role.turns.flatMap(t=>[fill(t.a),fill(t.ex)]))].filter(t=>!CLIPS[clipKey(t)])"); print('phrases with no recording:', miss or 'none')
        need = g.evaluate("[...new Set(Object.values(CLIPS)),...SIGNS.flat().map(x=>signSrc(x[0]))]"); print('missing files:', [f for f in need if not (root / (f if f.startswith('signs') else 'voice/' + f)).exists() or (not f.startswith('signs') and not (root / 'audio' / f).exists())] or 'none')
        # Every option on screen has to have one right answer only
        bad = g.evaluate("""()=>{const o=new Set();ST={};for(let n=0;n<25;n++)for(const it of ITEMS){const a=others(it,2);if(a.length<2||a.some(x=>x===it||x.en===it.en||clash(x.nl,it.nl)))o.add('others '+it.nl);
          if(many(it)>1){const s=spare(it,2,[]);if(s.length<2||s.some(w=>wordsOf(it.nl).some(h=>clash(h,w))||/undefined/.test(w)))o.add('spare '+it.nl+': '+s)}
          for(const q of[spot(it,n),make(it),again(it,n)])if(q.t==='gap'&&!gapSpots(it).length)o.add('gap '+it.nl)}return [...o]}"""); print('answers:', bad or 'ok')
        # Lessons: a player that knows the answers, or gets some wrong on purpose
        SOLVE = """()=>{window.play1=(stop,miss=0)=>new Promise(res=>{let done=false,n=0,wrong=0;const seen={};const p=playStop(stop).then(()=>{done=true});
          const go=()=>{if(done)return res({seen,n,wrong,err:window.lastError&&String(window.lastError)});if(++n>6000)return res({stuck:$('ps').innerText.slice(0,200),n});
            const h=$('ps').querySelector('h1'),q=s=>document.querySelector('#play '+s);
            if($('ps').querySelector('.end')){const x=q('[data-p=go]');if(x)x.click()}
            else if(q('[data-p=go]')){if(h)seen[h.innerText]=1;q('[data-p=go]').click()}
            else if(q('.pairs')){const l=[...document.querySelectorAll('#ps .pairs>div:first-child .pick')].findIndex(b=>!b.disabled);if(l>=0){const m=miss&&Math.random()<miss,r=[...document.querySelectorAll('#ps .pairs>div:last-child .pick')];const w=m?r.findIndex((b,i)=>!b.disabled&&i!==RIGHT[l]):-1;q(`[data-p=l${l}]`).click();setTimeout(()=>{(r[w>=0?w:RIGHT[l]]).click()},0)}}
            else if(q('.bank')&&q('[data-p=check]')){const T=[...document.querySelectorAll('#bank .tile')],on=document.querySelectorAll('#line .tile').length;if(on<RIGHT.length&&!(miss&&Math.random()<miss&&on)){const b=T.find(x=>!x.disabled&&x.textContent===RIGHT[on]);(b||T.find(x=>!x.disabled)).click()}else q('[data-p=check]').click()}
            else if(q('.picks [data-p]')){const t=[...document.querySelectorAll('#ps .pick span')].map(x=>x.textContent);if(new Set(t).size!==t.length||t.length!==3)console.error('options '+t);const w=miss&&Math.random()<miss;if(w)wrong++;q(`[data-p=o${w?(RIGHT+1)%3:RIGHT}]`).click()}
            setTimeout(go,0)};setTimeout(go,0)})}"""
        c2 = b.new_context(viewport={'width': 390, 'height': 844}); m = c2.new_page(); m.on('pageerror', lambda e: errs.append(str(e))); m.on('console', lambda x: errs.append(x.text) if x.type == 'error' else None)
        m.add_init_script(MOCK); m.goto('http://localhost:8123/'); m.wait_for_timeout(300); m.evaluate(SOLVE)
        names, count, longest = set(), 0, 0
        while True:
            s = m.evaluate("()=>{const s=nextStop();return s&&{id:s.id,kind:s.kind}}")
            if not s or count > 250: break
            count += 1
            if s['kind'] == 'talk': m.evaluate("()=>{const s=nextStop();s.w%2?talkDone(s):put(s.id,2)}"); continue
            r = m.evaluate("miss=>play1(nextStop(),miss)", 0 if s['kind'] == 'test' else .12)
            if r.get('stuck') or r.get('err') or m.evaluate("id=>{const n=nextStop();return !!n&&n.id===id}", s['id']): print('FAIL', s, r); break
            names |= set(r['seen']); m.evaluate("()=>render()")
        print('whole path played:', count, 'stops, all 24 passed:', m.evaluate("()=>{render();return WEEKS.every(w=>passed(w.n))}"), '| finished page:', m.inner_text('#next h1')); print('question types:', sorted(x for x in names if len(x) < 30 and x[-1] not in '.!'))
        print('lengths:', m.evaluate("()=>{ST={};const o={};for(const w of[1,5,6,12,18,24])for(const s of stopsOf(w))if(s.kind!=='talk')o[s.w+s.kind[0]+(s.k||'')]=stepsFor(s).length;return JSON.stringify(o)}"))
        # Failing the test, leaving halfway, streaks and old progress
        m.evaluate("()=>{ST={};LS(KEY);stopsOf(1).slice(0,5).forEach(s=>put(s.id,1));render()}")
        m.evaluate("()=>play1(stopsOf(1)[5],1)"); print('failed test:', m.evaluate("[passed(1),get('sc:1')<8,nextStop().kind,!!get('l:1-1')].join()"))
        m.evaluate("()=>{ST={};LS(KEY);render()}"); m.click('#startNext'); m.wait_for_timeout(100); m.click('[data-p=x]'); m.click('#sheet [data-v=""]'); still = m.is_visible('#play'); m.click('[data-p=x]'); m.click('#sheet [data-v=quit]'); m.wait_for_timeout(100); print('leaving halfway:', still, m.is_visible('#home'), 'xp', m.evaluate('xpOn(new Date())'), 'next', m.evaluate('nextStop().id'))
        print('streaks:', m.evaluate("""()=>{const d=k=>{const x=new Date();x.setHours(12);x.setDate(x.getDate()-k);return 'x:'+ymd(x)},t=l=>{ST={};l.forEach(k=>ST[d(k)]={v:10,t:1});return streak()};return [t([]),t([0]),t([1]),t([2]),t([0,1,2]),t([1,2,3]),t([0,2,3])].join()==='0,1,1,0,3,3,1'}"""))
        print('old progress:', m.evaluate("""()=>{const at=o=>{ST=clean(Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{v,t:1}])));return nextStop().id};return [at({'s:1-1':1}),at({'p:1':9,'s:1-3':1}),at({'p:1':9,'t:1':0}),at({'p:1':9,'t:1':2}),at({'set:start':4})].join()}"""))
        print('merge keeps new keys:', m.evaluate("Object.keys(clean({'l:1-p':{v:1,t:1},'t:2':{v:1,t:1},'x:2026-12-27':{v:10,t:1},'l:1-z':{t:1}})).length===3"))
        # Speaking stop with ChatGPT
        c3 = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, permissions=['clipboard-read', 'clipboard-write']); q = c3.new_page(); q.on('pageerror', lambda e: print('ERR', e)); q.on('console', lambda m: print('ERR', m.text) if m.type == 'error' else None)
        c3.route('https://chatgpt.com/**', lambda r: r.fulfill(body='ChatGPT')); q.add_init_script(MOCK); q.goto('http://localhost:8123/'); q.wait_for_timeout(500)
        out = pathlib.Path('/tmp/shots'); out.mkdir(exist_ok=True); q.screenshot(path=out / 'today.png')
        q.evaluate("()=>{put('p:1',9);put('t:1',0);render()}"); q.screenshot(path=out / 'talk.png'); u = []
        def go():
            with c3.expect_page() as np: q.click('#go')
            u.append(np.value.url); np.value.close(); q.bring_to_front(); q.wait_for_timeout(100)
        go(); clip = q.evaluate('navigator.clipboard.readText()'); print('copied matches preview:', clip.strip() == q.input_value('#promptText').strip(), '| link carries it:', __import__('urllib.parse').parse.parse_qs(u[0].split('?')[1])['q'][0].strip() == clip.strip()); q.screenshot(path=out / 'out.png')
        q.evaluate('t=>navigator.clipboard.writeText(t)', 'Sure!\n**DUTCH RECAP**\nWeek: 1\nDone: yes\nWrong: Hoi; tot ziens (goodbye)\nEND'); q.click('#recapPaste'); q.wait_for_timeout(120)
        print('recap:', q.inner_text('#next .fb').replace('\n', ' '), '|', q.evaluate("[get('t:1'),nextStop().id,hardOnes().map(i=>i.nl),xpOn(new Date())].join(' / ')"))
        q.evaluate("()=>{put('t:1',0);render()}"); q.click('#skipTalk'); print('skipped:', q.evaluate("nextStop().id")); q.click('text=Earlier weeks'); q.click('[data-stop="1:6"]'); print('back to it later:', q.inner_text('#next h1')); q.click('#backNext'); q.evaluate("()=>{put('t:1',0);render()}"); q.click('#didIt'); q.click('#talkedIt'); print('no recap:', q.evaluate("[get('t:1'),nextStop().id].join()"))
        q.click('[data-stop="3:0"]'); print('locked:', q.inner_text('#sheet').replace('\n', ' ')); q.click('#sheet [data-v=jump]'); print('jumped:', q.evaluate('nextStop().id'))
        bad = q.evaluate("""()=>{const o=[];for(const w of WEEKS){const s=stopsOf(w.n).find(x=>x.kind==='talk'),L=talkItems(s).map(x=>byId(x.id)),t=buildPrompt(s);if(/undefined|\\{|NaN|null/.test(t))o.push('bad text '+w.n);if(!L.length)o.push('empty '+w.n);for(const x of L)if(!t.includes(x.nl))o.push('missing '+x.id);
          const r=readRecap('DUTCH RECAP\\nWeek: '+w.n+'\\nDone: yes\\nWrong: '+L.map(x=>x.nl).join('; ')+'\\nEND');if(r.error||r.lost.length||r.wrong.length!==L.length)o.push('recap '+w.n)}return o}"""); print('all 24 prompts:', bad or 'ok', '| longest link', q.evaluate('Math.max(...WEEKS.map(w=>askUrl(buildPrompt(stopsOf(w.n).find(x=>x.kind==="talk"))).length))'))
        # ChatGPT on every lesson: after doing one in the app, instead of the app, and again later
        bad = q.evaluate("""()=>{const o=[];ST={};draft=null;let n=0;for(const w of WEEKS)for(const s of stopsOf(w.n).filter(isLesson)){n++;for(const learnt of[0,1]){put(s.id,learnt);draft=null;const L=talkItems(s).map(x=>byId(x.id)),t=buildPrompt(s),id=s.w+'.'+s.k;
          if(/undefined|\\{|NaN|null/.test(t))o.push('bad text '+id);if(!L.length||new Set(L).size!==L.length)o.push('list '+id);if(s.items&&!s.items.every(x=>t.includes('= '+x.en)))o.push('new '+id);if(t.includes('tapping answers')!==!!learnt)o.push('intro '+id);
          if(askUrl(t).length>5600)o.push('long '+id);const r=readRecap('DUTCH RECAP\\nWeek: '+s.w+'\\nLesson: '+s.k+'\\nDone: yes\\nWrong: '+L.map(x=>x.nl).join('; ')+'\\nEND');if(r.error||r.stop!==s||r.lost.length||r.wrong.length!==L.length)o.push('recap '+id)}}ST={};draft=null;return o.length?o:n+' lessons'}"""); print('lesson prompts:', bad)
        q.evaluate("()=>{ST={};LS(KEY);sel=null;put('s:1-1',1);put('l:1-1',1);put('l:1-3',1);render()}"); print('lesson 3 done in the app:', q.inner_text('#next').replace('\n', ' | ')); q.screenshot(path=out / 'lesson-talk.png'); u.clear(); go()
        print('knows which lesson:', 'week 1, lesson 3' in q.evaluate('navigator.clipboard.readText()'), q.evaluate("Object.keys(ST).filter(k=>k.startsWith('q:')).join()")); q.reload(); q.wait_for_timeout(400); print('after a reload:', q.inner_text('#next h1'))
        q.evaluate('t=>navigator.clipboard.writeText(t)', 'DUTCH RECAP\nWeek: 1\nDone: yes\nWrong: tot ziens\nEND'); q.click('#recapPaste'); q.wait_for_timeout(120); print('lesson recap:', q.inner_text('#next').replace('\n', ' | '), q.evaluate("[get('c:1-3'),get('t:1'),nextStop().id,hardOnes().map(i=>i.nl)].join(' / ')")); q.screenshot(path=out / 'lesson-or.png')
        go(); q.evaluate('t=>navigator.clipboard.writeText(t)', 'DUTCH RECAP\nWeek: 1\nLesson: 4\nDone: yes\nWrong: none\nEND'); q.click('#recapPaste'); q.wait_for_timeout(120); print('taught by ChatGPT:', q.evaluate("[get('l:1-4'),get('c:1-4'),get('s:1-2'),nextStop().id,ST['i:alsjeblieft'].v].join()"), '|', q.inner_text('#next h1'))
        q.click('[data-stop="1:0"]'); q.wait_for_timeout(50); q.screenshot(path=out / 'again.png'); q.click('#sheet [data-v=talk]'); q.wait_for_timeout(50); print('an old lesson again:', q.inner_text('#next p'), '|', q.inner_text('#next h1')); q.click('#didIt'); q.click('#talkedIt'); print('no recap:', q.evaluate("[get('c:1-1'),nextStop().id].join()"))
        q.evaluate("()=>{ST={};LS(KEY);put('l:1-1',1);render()}"); q.click('#startNext'); q.wait_for_timeout(80); print('or straight on:', q.is_visible('#play')); q.click('[data-p=x]'); q.click('#sheet [data-v=quit]'); q.wait_for_timeout(80)
        print('merge keeps lesson talks:', q.evaluate("Object.keys(clean({'c:1-3':{v:1,t:1},'q:1-l3':{v:[],t:1},'c:x':{v:1,t:1}})).join()"))
        # Flashcards, words, signs
        q.evaluate("()=>{put('g:kat',1);clips.length=0}"); q.click('[data-tab=words]'); q.click('#cardGo'); n = 0
        while q.is_hidden('#home') and n < 90:
            n += 1; q.wait_for_timeout(25)
            for a in ('flip', 'yes', 'next'):
                x = q.query_selector(f'#mainbtn [data-a={a}]')
                if x: x.click(); break
        print('flashcards finished:', q.evaluate("get('f:day')===today()"), q.evaluate('window.lastError&&String(lastError)'), 'clips', q.evaluate('clips.length'))
        q.click('[data-tab=words]'); q.fill('#find', 'cheese'); print('search:', q.inner_text('#found').replace('\n', ' ')); q.fill('#find', ''); q.click('[data-words="13"]'); q.wait_for_timeout(100); q.screenshot(path=out / 'words.png'); q.evaluate('clips.length=0'); q.click('#allWords'); q.wait_for_timeout(700); print('play all played:', q.evaluate('clips.length')); q.click('[data-words="0"]'); q.wait_for_timeout(100); print('difficult rows:', q.locator('#list .ph').count())
        q.click('[data-tab=signs]'); q.click('[data-set="0"]'); q.click('#signNext'); q.wait_for_timeout(100); print('sign:', q.inner_text('#signWord h1'), q.get_attribute('#film', 'data-src'))
        for x in ('today', 'words', 'signs', 'settings'): q.click(f'[data-tab={x}]'); assert not q.evaluate('document.documentElement.scrollWidth>innerWidth'), x
        q.click('text=Daily goal'); q.click('[data-goal="20"]'); print('goal:', q.evaluate('goal()')); q.click('text=Voice and speed'); q.evaluate('clips.length=0'); q.click('[data-voice=m]'); m = q.evaluate('clips[0]'); q.click('[data-voice=f]'); print('voices:', m, q.evaluate('clips[1]')); q.screenshot(path=out / 'voice.png')
        # From the Home Screen there is no mic, so backup lessons must still work
        c5 = b.new_context(viewport={'width': 390, 'height': 844}); h = c5.new_page(); h.on('pageerror', lambda e: print('ERR', e)); h.add_init_script("Object.defineProperty(navigator,'standalone',{value:true});" + MOCK); h.goto('http://localhost:8123/'); h.wait_for_timeout(300)
        h.click('[data-tab=settings]'); print('home screen hides mic test:', h.is_hidden('#micBox')); h.click('text=Start a voice-only lesson'); h.click('#backup [data-run]'); n = 0
        while h.is_hidden('#home') and n < 200:
            n += 1; h.wait_for_timeout(15)
            for a in ('said', 'yes', 'next', 'c0'):
                x = h.query_selector(f'#lesson [data-a={a}]')
                if x: x.click(); break
        print('backup lesson without a mic:', h.evaluate("get('s:1-1')===1"), 'mic used', h.evaluate('recs'))
        print('errors:', errs or 'none')
        b.close()
finally: srv.kill()
