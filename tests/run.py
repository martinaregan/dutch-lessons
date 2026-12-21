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
        g.evaluate("()=>{window.answer=()=>'Goede morgen';document.querySelector('#micGo').click()}"); g.wait_for_timeout(300); print('mic test:', g.inner_text('#micOut', timeout=2000) or g.evaluate("$('micOut').textContent"))
        # Tap mode by hand, plus screenshots
        out = pathlib.Path('/tmp/shots'); out.mkdir(exist_ok=True)
        for scheme in ('light', 'dark'):
            c2 = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, color_scheme=scheme); q = c2.new_page(); q.on('pageerror', lambda e: print('ERR', e))
            q.add_init_script(MOCK + "window.answer=()=>'banaan';"); q.goto('http://localhost:8123/')
            q.evaluate("()=>{for(let i=1;i<8;i++)put('p:'+i,9);put('s:8-1',1);render()}"); q.wait_for_timeout(700)
            q.screenshot(path=out / f'home-{scheme}.png')
            q.click('.go'); q.wait_for_selector('[data-a=next]'); q.wait_for_timeout(200); q.click('[data-a=next]'); q.wait_for_selector('[data-a=mic]'); q.wait_for_timeout(300); q.screenshot(path=out / f'ask-{scheme}.png')
            q.click('[data-a=mic]'); q.wait_for_timeout(300); q.click('[data-a=mic]'); q.wait_for_selector('[data-a=miss]'); q.wait_for_timeout(300); q.screenshot(path=out / f'wrong-{scheme}.png')
            q.click('#quit'); q.wait_for_selector('#home:not([hidden])')
            q.evaluate("()=>{run(4,1)}"); q.wait_for_timeout(300); q.click('[data-a=next]'); q.wait_for_timeout(400); q.click('[data-a=skip]'); q.wait_for_timeout(500); q.click('[data-a=skip]');q.wait_for_timeout(400);q.click('[data-a=skip]');q.wait_for_timeout(500); q.screenshot(path=out / f'learn-{scheme}.png')
            q.click('#quit'); q.wait_for_timeout(200); q.click('[data-week="6"]'); q.wait_for_timeout(300); q.screenshot(path=out / f'week-{scheme}.png')
            print(scheme, 'sideways scroll:', q.evaluate('document.documentElement.scrollWidth>innerWidth'))
        b.close()
finally: srv.kill()
