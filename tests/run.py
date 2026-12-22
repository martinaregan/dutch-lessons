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
        r = g.evaluate("""()=>{delete ST['p:3'];WRONG=true;return run(3,3).then(()=>{WRONG=false;return [!!ST['p:3'],sesDone(3,1),sesDone(3,2)]})}""")
        print('failing week 3 resets it:', r == [False, False, False])
        r = g.evaluate("()=>{const a=merge({'p:1':{v:8,t:5}},{'p:1':{v:9,t:7},'p:2':{v:8,t:1},junk:{t:1}});return a['p:1'].v===9&&!!a['p:2']&&!a.junk}"); print('merge:', r)
        print('errors:', errs or 'none')
        miss = g.evaluate("[...ITEMS.map(i=>i.nl),...SIGNS.flat().map(x=>x[0]),...WEEKS.flatMap(w=>w.role.turns.flatMap(t=>[fill(t.a),fill(t.ex)]))].filter(t=>!CLIPS[clipKey(t)])"); print('phrases with no recording:', miss or 'none')
        need = g.evaluate("[...new Set(Object.values(CLIPS)),...SIGNS.flat().map(x=>signSrc(x[0]))]"); print('missing files:', [f for f in need if not (root / (f if f.startswith('signs') else 'voice/' + f)).exists() or (not f.startswith('signs') and not (root / 'audio' / f).exists())] or 'none')
        # ChatGPT prompt and recap
        c3 = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, permissions=['clipboard-read', 'clipboard-write']); q = c3.new_page(); q.on('pageerror', lambda e: print('ERR', e)); q.on('console', lambda m: print('ERR', m.text) if m.type == 'error' else None)
        c3.route('https://chatgpt.com/**', lambda r: r.fulfill(body='ChatGPT')); q.add_init_script(MOCK); q.goto('http://localhost:8123/'); q.wait_for_timeout(500)
        out = pathlib.Path('/tmp/shots'); out.mkdir(exist_ok=True); q.screenshot(path=out / 'today.png')
        u = []
        def go():
            with c3.expect_page() as np: q.click('#go')
            u.append(np.value.url); np.value.close(); q.bring_to_front(); q.wait_for_timeout(100)
        go(); clip = q.evaluate('navigator.clipboard.readText()'); print('copied matches preview:', clip.strip() == q.input_value('#promptText').strip(), '| link carries lesson:', __import__('urllib.parse').parse.parse_qs(u[0].split('?')[1])['q'][0].strip() == clip.strip()); q.screenshot(path=out / 'out.png')
        def recap(w, s, score='none', wrong='none', done='yes'):
            q.evaluate('t=>navigator.clipboard.writeText(t)', f'Sure!\n**DUTCH RECAP**\nWeek: {w}\nSession: {s}\nDone: {done}\nScore: {score}\nWrong: {wrong}\nEND')
            if not q.query_selector('#recapPaste'): q.click('#didIt')
            q.click('#recapPaste'); q.wait_for_timeout(80)
            hand = q.is_visible('#byHand') if q.query_selector('#byHand') else False
            txt = q.inner_text('#recapOut' if hand else '#next .fb').replace('\n', ' ')
            if hand and q.is_visible('#recapSave'): q.click('#recapSave')
            return ('CHECK ' if hand else 'SAVED ') + txt
        pos = lambda: q.evaluate("current()+'-'+nextSes(current())"); hard = lambda: q.evaluate('hardOnes().map(i=>i.nl)')
        print(recap(1, 1, wrong='Hoi; goede avond (good evening); banana'), pos(), hard()); go()
        print(recap(1, 2), pos()); go()
        print(recap(1, 3, '7/10', '\n- tot ziens\n- alsjeblieft\n- doei'), pos(), hard())
        q.click('#didIt'); q.click('[data-tick]'); q.click('#didIt'); q.click('[data-tick]'); print('ticked without recaps:', pos()); go(); q.screenshot(path=out / 'score.png')
        print(recap(1, 3, '8/10', 'tot ziens; doei'), pos()); print('no score:', recap(2, 3)); q.click('#notYet')
        q.evaluate("()=>{put('s:2-1',1);put('s:2-2',1);render()}"); q.click('#didIt'); q.click('[data-tick="Under 8"]'); print('under 8:', pos()); q.evaluate("()=>{put('s:2-1',1);put('s:2-2',1);render()}"); q.click('#didIt'); q.click('[data-tick="9"]'); print('nine:', pos())
        bad = q.evaluate("""()=>{const o=[];for(const w of WEEKS)for(const s of[1,2,3]){sel={w:w.n,s};const L=lessonFor(w.n,s),t=buildPrompt(w.n,s);if(/undefined|\\{|NaN|null/.test(t))o.push('bad text '+w.n+'-'+s);if(s===3&&L.length!==10)o.push('q '+w.n);if(s<3&&!L.length)o.push('empty '+w.n);
          for(const x of L)if(!t.includes(byId(x.id).nl))o.push('missing '+x.id);
          const r=readRecap('DUTCH RECAP\\nWeek: '+w.n+'\\nSession: '+s+'\\nDone: yes\\nScore: 5/10\\nWrong: '+L.map(x=>byId(x.id).nl).join('; ')+'\\nEND');if(r.error||r.lost.length||r.wrong.length!==new Set(L.map(x=>x.id)).size)o.push('recap '+w.n+'-'+s)}sel=null;return o}"""); print('all 72 prompts:', bad or 'ok', '| longest link', q.evaluate('Math.max(...WEEKS.flatMap(w=>[1,2,3].map(s=>askUrl(buildPrompt(w.n,s)).length)))'))
        # Flashcards, words, signs
        q.evaluate("()=>{put('g:kat',1);clips.length=0}"); q.click('#cardGo'); n = 0
        while q.is_hidden('#home') and n < 90:
            n += 1; q.wait_for_timeout(25)
            for a in ('flip', 'yes', 'next'):
                x = q.query_selector(f'#mainbtn [data-a={a}]')
                if x: x.click(); break
        print('flashcards finished:', q.evaluate("get('f:day')===today()"), q.evaluate('window.lastError&&String(lastError)'), 'clips', q.evaluate('clips.length'))
        q.click('[data-tab=words]'); q.fill('#find', 'cheese'); print('search:', q.inner_text('#found').replace('\n', ' ')); q.fill('#find', ''); q.click('[data-words="13"]'); q.wait_for_timeout(100); q.screenshot(path=out / 'words.png'); q.evaluate('clips.length=0'); q.click('#allWords'); q.wait_for_timeout(700); print('play all played:', q.evaluate('clips.length')); q.click('[data-words="0"]'); q.wait_for_timeout(100); print('difficult rows:', q.locator('#list .ph').count())
        q.click('[data-tab=signs]'); q.click('[data-set="0"]'); q.click('#signNext'); q.wait_for_timeout(100); print('sign:', q.inner_text('#signWord h1'), q.get_attribute('#film', 'data-src'))
        for x in ('today', 'words', 'signs', 'settings'): q.click(f'[data-tab={x}]'); assert not q.evaluate('document.documentElement.scrollWidth>innerWidth'), x
        q.click('text=Voice and speed'); q.evaluate('clips.length=0'); q.click('[data-voice=m]'); m = q.evaluate('clips[0]'); q.click('[data-voice=f]'); print('voices:', m, q.evaluate('clips[1]')); q.screenshot(path=out / 'voice.png')
        # From the Home Screen there is no mic, so backup lessons must still work
        c5 = b.new_context(viewport={'width': 390, 'height': 844}); h = c5.new_page(); h.on('pageerror', lambda e: print('ERR', e)); h.add_init_script("Object.defineProperty(navigator,'standalone',{value:true});" + MOCK); h.goto('http://localhost:8123/'); h.wait_for_timeout(300)
        h.click('[data-tab=settings]'); print('home screen hides mic test:', h.is_hidden('#micBox')); h.click('text=Start a backup lesson'); h.click('#backup [data-run]'); n = 0
        while h.is_hidden('#home') and n < 200:
            n += 1; h.wait_for_timeout(15)
            for a in ('said', 'yes', 'next', 'c0'):
                x = h.query_selector(f'#lesson [data-a={a}]')
                if x: x.click(); break
        print('backup lesson without a mic:', h.evaluate("get('s:1-1')===1"), 'mic used', h.evaluate('recs'))
        b.close()
finally: srv.kill()
