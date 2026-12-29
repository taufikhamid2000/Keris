"""Run after npm run build. Requires Playwright for Python and Chromium."""
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
html=(root/'dist/market/index.html').read_text()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':830,'height':504})
    page.set_default_timeout(90000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda e:errors.append(e.text[:400]) if e.type=='error' else None)
    page.on('request',lambda e:errors.append(e.url))
    page.set_content(html.replace('<body>', '<body><script>window.still=true</script>'),timeout=90000)
    page.wait_for_function('window.ready',timeout=90000)
    page.evaluate('window.calm=true')
    result=page.evaluate('''()=>{
      const {walkable,standing,eyes,move}=window.debug
      const visited=new Set(),points=[[1,47,0]]
      function index(x,z){return (x+600)*2000+z+1000}
      for(let i=0;i<points.length;i++){
       const [x,z,f]=points[i]
       for (const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){
        let key=index(a,b)
        if(a>=-160&&!visited.has(key)&&walkable(a/5,b/5,f)){
         visited.add(key);points.push([a,b,standing(a/5,b/5,f)])
        }
       }
      }
      const route=[]
      for(const [x,z] of [[0,9],[1,-10],[0,-21],[12,-4],[15,18],[16,-20],[-14,3],[-7,18],[-7,-13],[-31,-7]]){
        route.push([x,z,visited.has(index(5*x,5*z))])
      }
      for(let i=0;i<50;i++)move(.05)
      return {route,area:visited.size*.04,water:walkable(4,5),shop:walkable(-6,0)}
    }''')
    print(result,flush=True)
    assert not(result['water'] or result['shop'])
    assert all(item[2] for item in result['route'])
    # Through the gate on foot: the path rises with the ground.
    pos=lambda:page.evaluate('window.debug.eyes.toArray()')
    page.evaluate('window.debug.poseAt(-16,1.61,-5.5,Math.PI/2,0)')
    for x,z in [[-25,-5.5],[-31,-7],[-40,-14],[-55,-24],[-70,-36],[-80,-48],[-86.5,-52]]:
        page.evaluate('''([x,z])=>{
          const e=window.debug.eyes
          window.debug.poseAt(e.x,e.y,e.z,Math.atan2(-(x-e.x),-(z-e.z)),0)
          window.seconds=Math.hypot(x-e.x,z-e.z)/2.32
        }''',[x,z])
        page.keyboard.down('w')
        page.evaluate('for(let t=0;t<window.seconds;t+=1/30)window.debug.move(1/30)')
        page.keyboard.up('w')
    here=pos()
    assert abs(here[0]+86.5)<.6 and abs(here[2]+52)<.6, here
    assert here[1]>12 and abs(here[1]-1.61-page.evaluate('window.debug.floor(window.debug.eyes.x,window.debug.eyes.z)'))<.1, here
    page.evaluate('''()=>{
      const d=window.debug
      window.face=(x,z,tx,tz)=>d.poseAt(x,d.floor(x,z)+1.61,z,Math.atan2(-(tx-x),-(tz-z)),0)
      window.run=seconds=>{for(let t=0;t<seconds;t+=1/30)d.move(1/30)}
      window.state=()=>{const b=d.body();return {x:d.eyes.x,z:d.eyes.z,feet:b.feet,swim:!!b.swim,under:!!b.swim?.under}}
    }''')
    def hold(key,seconds):
        page.keyboard.down(key);page.evaluate('s=>window.run(s)',seconds);page.keyboard.up(key)
    def state():
        return page.evaluate('window.state()')
    # Up the istana's grand stair and through its door.
    page.evaluate('face(-86.5,-52,-110,-52)')
    hold('w',5)
    here=state()
    assert here['x']<-96 and abs(here['feet']-page.evaluate('window.debug.floor(-100,-52)')-1.44)<.05, here
    # Up a kampung house stair and inside.
    page.evaluate('face(-124,45,-124,35)')
    hold('w',4.5)
    here=state()
    assert here['z']<37.5 and here['feet']>page.evaluate('window.debug.floor(-124,36)')+1.3, here
    # The family is out by day: search the house for what they keep.
    page.evaluate('window.debug.simulate(.05)')
    assert page.locator('#actText').text_content()=='Search the house'
    purse=page.evaluate('window.debug.log.pitis')
    page.keyboard.press('e');page.evaluate('window.debug.simulate(.05)')
    assert page.evaluate('window.debug.log.pitis')>=purse and page.evaluate('window.debug.log.searched')==[5]
    # At night the family is home: the door is barred, forcing it takes a held heave, and inside they cry thief.
    page.evaluate('''()=>{const d=window.debug;d.clock(23);const h=d.homes()[9],o=d.door(h);window.debug.poseAt(o.x+Math.sin(h.a)*1.2,o.y+1.61,o.z+Math.cos(h.a)*1.2,h.a,0);d.simulate(.6)}''')
    assert page.locator('#actText').text_content()=='Force the door (hold)'
    page.keyboard.down('e');page.evaluate('(()=>{for(let t=0;t<3;t+=1/30)window.debug.simulate(1/30)})()');page.keyboard.up('e')
    assert page.evaluate('window.debug.homes()[9].state.forced')
    page.evaluate('''()=>{const d=window.debug,h=d.homes()[9];window.debug.poseAt(h.x,h.base+h.F+1.61,h.z,h.a,0);d.simulate(2.5)}''')
    assert page.evaluate('window.debug.homes()[9].state.shouted')
    # The shop row is shuttered at night and its keepers have gone home; force the shutters and search the shop.
    page.evaluate('''()=>{const d=window.debug;d.clock(22);window.debug.poseAt(-51,d.standing(-51,-5,2)+1.61,-5,0,0);d.simulate(.6)}''')
    assert page.locator('#actText').text_content()=='Force the shutters (hold)' and not page.evaluate("window.debug.folk.find(f=>f.id==='kain').p.body.visible")
    page.keyboard.down('e');page.evaluate('(()=>{for(let t=0;t<3;t+=1/30)window.debug.simulate(1/30)})()');page.keyboard.up('e')
    page.evaluate('''()=>{const d=window.debug,y=d.shop().y;window.debug.poseAt(-51,y+1.61,-2.6,0,0);d.simulate(.1)}''')
    assert page.locator('#actText').text_content()=='Search the shop'
    page.keyboard.press('e');page.evaluate('window.debug.simulate(.05)')
    assert 'kedai' in page.evaluate('window.debug.log.searched')
    # The tower beside the masjid: its stair reaches the lookout from the door.
    top=page.evaluate('''()=>{const d=window.debug,cx=-66,cz=86.5,R=5,st=.12,N=Math.ceil(2*R/st),seen=new Set(),key=(i,j,f)=>i+','+j+','+Math.round(f*10)
     const sx=cx-4.5,sz=cz-1.35,f0=d.standing(sx,sz,d.floor(sx,sz)+.3),q=[[Math.round((sx-cx+R)/st),Math.round((sz-cz+R)/st),f0]];let top=f0
     while(q.length){const [i,j,f]=q.shift();top=Math.max(top,f);for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,c=j+dj,x=cx-R+a*st,z=cz-R+c*st;if(a<0||c<0||a>=N||c>=N||!d.walkable(x,z,f))continue;const g=d.standing(x,z,f),k=key(a,c,g);if(seen.has(k))continue;seen.add(k);q.push([a,c,g])}}
     return top-f0}''')
    assert top>17, top
    # Or up the outside, hand over hand: jump to hang from a beam end, leap up and across to the next, shimmy, pull up, let go.
    tick2=lambda t:page.evaluate('t=>{for(let s=0;s<t;s+=1/30)window.debug.simulate(1/30)}',t)
    page.evaluate('''()=>{const d=window.debug;window.debug.poseAt(-62.8,d.floor(-62.8,87.3)+1.61,87.3,Math.PI/2,0);d.simulate(.2)}''')
    ground=page.evaluate('window.debug.body().feet')
    page.keyboard.press('Space');tick2(.8)
    assert page.evaluate('!!window.debug.body().hang')
    for k in range(6):
        key='a' if k%2 else 'd'
        page.keyboard.down(key);page.keyboard.press('Space');tick2(.1);page.keyboard.up(key);tick2(.7)
    hang=page.evaluate('window.debug.body().hang')
    assert hang and hang['feet']-ground>14, hang
    page.keyboard.down('a');tick2(.6);page.keyboard.up('a')
    assert page.evaluate('window.debug.body().hang.along')>hang['along']+.3
    page.keyboard.down('w');tick2(1.2);page.keyboard.up('w')
    assert not page.evaluate('!!window.debug.body().hang') and page.evaluate('window.debug.body().feet')-ground>16.5
    page.evaluate('window.debug.aim.y+=0');page.keyboard.press('Space');tick2(1)
    assert page.evaluate('window.debug.body().feet')-ground>17.5
    page.evaluate('window.debug.clock(17.5)')
    # An empty house: sleep inside until morning, then T moves the clock on.
    page.evaluate('''()=>{const d=window.debug;window.debug.poseAt(-136,d.standing(-136,34.3,5)+1.61,34.3,0,0);d.simulate(.05)}''')
    assert page.locator('#actText').text_content()=='Sleep until morning'
    page.keyboard.press('e');page.wait_for_timeout(50);page.evaluate('window.debug.simulate(.05)')
    assert page.evaluate('window.debug.clock()')==7
    page.keyboard.press('t')
    assert page.evaluate('window.debug.clock()')==7.5
    page.evaluate('window.debug.clock(17.5)')
    # Climb the masjid's front wall.
    page.evaluate('face(-46,72,-56,72)')
    hold('w',3)
    before=state()['feet']
    page.keyboard.press('Space');page.evaluate('window.run(1.5)')
    assert abs(state()['feet']-before-.98)<.03, state()
    # Off the quay into the sea, a dive, and back up onto the planks.
    page.evaluate('face(2.3,9,10,9)')
    page.keyboard.press('Space');page.evaluate('window.run(1)')
    assert state()['swim']
    hold('w',2)
    page.keyboard.down('Control');page.evaluate('window.run(2)')
    assert state()['under'] and page.locator('#deep').is_visible() and page.locator('#breath').is_visible()
    page.keyboard.up('Control');page.evaluate('window.run(1)')
    assert not state()['under']
    page.evaluate('face(window.debug.eyes.x,9,0,9)')
    hold('w',2.5)
    page.keyboard.press('Space');page.evaluate('window.run(1.5)')
    here=state()
    assert not here['swim'] and here['feet']==0 and here['x']<2.79, here
    # Swim from the quay past the old boundaries to each wreck, without teleporting.
    assert page.evaluate('''()=>{
      const d=window.debug,queue=[[5,9]],seen=new Set()
      for(const [x,z] of queue){
        for(const [u,v] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){
          const key=(u+5)*400+v
          if(u<0||u>44||v>80||v< -155||seen.has(key)||!d.swimmable(u,v))continue
          seen.add(key);queue.push([u,v])
        }
      }
      return d.seabed().wrecks.every(w=>queue.some(([x,z])=>Math.hypot(w.x-x,w.z-z)<2.4))
    }''')
    # A hen scatters from someone who walks up to it.
    hen=page.evaluate('''()=>{
      const h=window.debug.flock[0];face(h.x+1.4,h.z,h.x,h.z)
      for(let i=0;i<30;i++)window.debug.simulate(1/30)
      return {act:h.act,d:Math.hypot(h.x-window.debug.eyes.x,h.z-window.debug.eyes.z)}
    }''')
    assert hen['act']=='run' and hen['d']>3, hen
    # Talk to the stable boy, ride a horse at a gallop, look from behind, then get down.
    tick=lambda s=.05:page.evaluate('s=>{for(let t=0;t<s;t+=1/30)window.debug.simulate(1/30)}',s)
    page.evaluate('face(-45,-78,-46.5,-76.8)');tick()
    assert page.locator('#act').is_visible()
    lines=[]
    for i in range(3):
        page.keyboard.press('e');tick()
        lines.append(page.locator('#said').text_content())
    assert len(set(lines))==3 and page.locator('#talk').is_visible(), lines
    page.keyboard.press('e');tick()
    assert not page.locator('#talk').is_visible()
    # By day Pak Awang at his forge offers a job, and the job panel shows its first step.
    page.evaluate('''()=>{const d=window.debug;d.clock(10);d.simulate(.05);const a=d.life().folk.find(f=>f.id==='awang');face(a.x+1.5,a.z,a.x,a.z);d.clock(10)}''');tick()
    page.keyboard.press('e');tick()
    assert page.locator('#actText').text_content()=='I’ll do it'
    page.keyboard.press('e');tick()
    assert page.locator('#jobName').text_content()=='Blades for the hill' and page.locator('#jobGoal').is_visible()
    page.evaluate('window.debug.clock(17.5)')
    start=page.evaluate('(()=>{const h=window.debug.herd[4];face(h.x+1.5,h.z,h.x,h.z);return [h.x,h.z]})()')
    tick();page.keyboard.press('e');tick()
    assert page.evaluate('!!window.debug.body().riding')
    page.evaluate('(()=>{const d=window.debug;d.aim.y=Math.atan2(-(-60-d.eyes.x),-(-30-d.eyes.z))})()')
    page.keyboard.down('Shift');page.keyboard.down('w');tick(2);page.keyboard.up('w');page.keyboard.up('Shift')
    here=pos()
    assert ((here[0]-start[0])**2+(here[2]-start[1])**2)**.5>8 and here[1]-page.evaluate('window.debug.floor(window.debug.eyes.x,window.debug.eyes.z)')>2.3, here
    page.keyboard.press('o');tick();page.evaluate('window.debug.render()')
    assert page.evaluate('window.debug.body().third')
    # From the saddle, put a measure of rice in the saddlebags.
    page.evaluate('window.debug.log.bag.beras=2')
    page.keyboard.press('i')
    assert page.locator('#shop').is_visible() and page.locator('#shopName').text_content()=='Your bag and saddlebags'
    row=page.evaluate("window.debug.log.bag.beras")
    page.locator('#wares li', has_text='Rice').locator('button').first.click()
    assert page.evaluate('window.debug.log.pelana.beras')==1 and page.evaluate('window.debug.log.bag.beras')==1
    page.keyboard.press('i')
    assert not page.locator('#shop').is_visible()
    page.keyboard.press('e');tick()
    assert not page.evaluate('!!window.debug.body().riding')
    assert page.evaluate('window.debug.snapshot().horse')==4
    page.keyboard.press('o');tick()
    # Board the sampan at the fishing jetty, row out, and step back onto the jetty.
    page.evaluate('(()=>{const s=window.debug.sampans[1];face(s.x+.3,-118.7,s.x,s.z)})()');tick()
    page.keyboard.press('e');tick()
    start=pos()
    page.keyboard.down('w');tick(2.5);page.keyboard.up('w')
    here=pos()
    assert here[0]-start[0]>3 and here[1]<.5, (start,here)
    page.keyboard.down('s');tick(3);page.keyboard.up('s');tick(1)
    assert page.locator('#actText').text_content()=='Step ashore'
    page.keyboard.press('e');tick()
    assert abs(page.evaluate('window.debug.body().feet')-.45)<.01
    # Trade from the jetty with a passing fisherman: buy a fish, sell him rice.
    tick(1)
    page.evaluate('''()=>{const d=window.debug,b=d.boatmen()[0];b.kind='nelayan';b.hold=30;b.x=d.eyes.x+2.5;b.z=d.eyes.z;d.log.bag.beras=1}''');tick()
    assert page.locator('#actText').text_content()=='Trade with the fisherman'
    page.keyboard.press('e');tick()
    assert page.locator('#shop').is_visible()
    purse=page.evaluate('window.debug.log.pitis')
    page.keyboard.press('e')
    assert page.evaluate('window.debug.log.pitis')==purse-2
    page.keyboard.press('ArrowDown');page.keyboard.press('ArrowDown');page.keyboard.press('x')
    assert page.evaluate('window.debug.log.pitis')==purse+1 and page.evaluate('window.debug.log.bag.beras')==0
    page.keyboard.press('Escape');tick()
    assert not page.locator('#shop').is_visible() and not page.locator('#guide').is_visible()
    # Fish from the end of the jetty: strike on the bite and reel it in.
    page.evaluate('''()=>{const d=window.debug;for(const b of d.boatmen()){b.hold=0;b.x+=400};d.log.bag.kail=1;window.debug.poseAt(-16.4,.45+1.61,-118,-Math.PI/2,-.1)}''');tick()
    assert page.locator('#actText').text_content()=='Fish here', page.evaluate('[document.getElementById("actText").textContent,window.debug.body().feet,window.debug.eyes.x,window.debug.walkable(-16.4,-118,.45)]')
    page.keyboard.press('e');tick()
    page.evaluate('window.debug.cast().t=window.debug.cast().bite+.1');tick(.05)
    page.keyboard.down('e');tick(.05)
    assert page.locator('#reel').is_visible()
    page.evaluate('window.debug.reeling().fish.pull=.2');tick(5);page.keyboard.up('e');tick(.1)
    assert len(page.evaluate('Object.keys(window.debug.log.catches)'))==1 and not page.locator('#reel').is_visible()
    # Dive to the first wreck and open its chest.
    page.evaluate('''()=>{const w=window.debug.seabed().wrecks[0];window.debug.poseAt(w.x+.8,.6,w.z,0,-.4)}''');tick(1.2)
    purse=page.evaluate('window.debug.log.pitis')
    page.keyboard.down('Control');tick(7);page.keyboard.up('Control')
    assert page.locator('#actText').text_content()=='Open the chest', page.evaluate('[window.debug.body().feet,window.debug.seabed().wrecks[0].y]')
    page.keyboard.press('e');tick(.1)
    assert page.evaluate('window.debug.log.wrecks')==['jong'] and page.evaluate('window.debug.log.pitis')==purse+30
    tick(8)
    # Eat: fruit heals one.
    page.evaluate('window.debug.fighter().hp=1;window.debug.log.bag.buah=1')
    page.keyboard.press('z')
    assert page.evaluate('window.debug.fighter().hp')==2 and page.evaluate('window.debug.log.bag.buah')==0
    # Swim to a junk in the harbour, climb aboard, and dive off the far side.
    page.evaluate('''()=>{const a=.19,x=20+Math.sin(a)*3.6,z=-13.3+Math.cos(a)*3.6;window.debug.poseAt(x,.6,z,Math.atan2(-(20-x),-(-13.3-z)),-.1)}''');tick(1.5)
    assert page.evaluate('!!window.debug.body().swim') and page.locator('#actText').text_content()=='Climb aboard'
    page.keyboard.press('e');tick(1.2)
    assert abs(page.evaluate('window.debug.body().feet')-.22)<.05 and not page.evaluate('!!window.debug.body().swim')
    page.evaluate('window.debug.aim.y+=Math.PI');page.keyboard.press('Space');tick(1.5)
    assert page.evaluate('!!window.debug.body().swim')
    # Row one of the harbour sampans away from its mooring.
    page.evaluate('''()=>{const d=window.debug,b=d.sampans.find(s=>s.harbour&&Math.abs(s.x-10.08)<.1);window.debug.poseAt(b.x+1.2,.6,b.z+1.6,0,0)}''');tick(1)
    assert page.locator('#actText').text_content()=='Row the sampan'
    page.keyboard.press('e');tick()
    home=page.evaluate('(()=>{const b=window.debug.sampans.find(s=>s.harbour&&Math.abs(s.harbour.x-10.08)<.1);return [b.x,b.z]})()')
    page.keyboard.down('w');tick(2);page.keyboard.up('w')
    moved=page.evaluate('(()=>{const b=window.debug.sampans.find(s=>s.harbour&&Math.abs(s.harbour.x-10.08)<.1);return [b.x,b.z,b.loose]})()')
    assert moved[2] and ((moved[0]-home[0])**2+(moved[1]-home[1])**2)**.5>2, (home,moved)
    # Soldiers: a quiet takedown from behind, then a fight with the one who sees you.
    page.evaluate('window.calm=false;window.debug.clock(10)')
    page.evaluate('''()=>{const d=window.debug,q=d.patrols().guards[2];face(q.x-Math.sin(q.yaw)*1.2,q.z-Math.cos(q.yaw)*1.2,q.x,q.z);d.clock(10)}''');tick()
    assert page.locator('#actText').text_content()=='Takedown'
    page.keyboard.press('e');tick()
    assert page.evaluate('window.debug.patrols().guards[2].down')
    page.evaluate('''()=>{const d=window.debug,q=d.patrols().guards[3];face(q.x+Math.sin(q.yaw)*8,q.z+Math.cos(q.yaw)*8,q.x,q.z);d.clock(10)}''');tick(3)
    assert page.evaluate('window.debug.patrols().guards[3].brain.state')=='alert'
    for i in range(8):
        page.keyboard.press('j');tick(.5)
    assert page.evaluate('window.debug.patrols().guards[3].down')
    page.evaluate('''()=>{const d=window.debug,q=d.patrols().guards[0];face(q.x+12,q.z,q.x+6,q.z);d.aim.x=.2}''');tick()
    page.keyboard.press('x');tick(2)
    assert page.evaluate('window.debug.patrols().guards[0].brain.state')!='patrol'
    page.keyboard.press('Tab')
    assert page.locator('#map').is_visible()
    page.keyboard.press('ArrowRight');page.keyboard.press('ArrowRight')
    assert 'Istana' in page.locator('#destination').text_content()
    page.keyboard.press('Tab')
    assert not page.locator('#map').is_visible()
    assert page.locator('#course').is_visible()
    page.keyboard.press('Tab');page.keyboard.press('Delete');page.keyboard.press('Tab')
    assert not page.locator('#course').is_visible()
    # Pepper in the face of a soldier close by, then a torch thrown on the ground.
    page.evaluate('''()=>{const d=window.debug,q=d.patrols().guards[1];face(q.x+Math.sin(q.yaw)*2,q.z+Math.cos(q.yaw)*2,q.x,q.z)}''')
    page.keyboard.press('q');page.keyboard.press('x');tick(.2)
    assert page.evaluate('window.debug.patrols().guards[1].blind')>0 and page.evaluate('window.debug.log.bag.lada')==1
    page.keyboard.press('q');page.evaluate('window.debug.aim.x=-.3');page.keyboard.press('x');tick(1.5)
    assert len(page.evaluate('window.debug.tools().torches'))==1 and page.evaluate('window.debug.log.bag.obor')==1
    page.evaluate('window.calm=true;window.debug.patrols().reset();window.debug.clock(17.5)')
    # Whistle: the horse you rode last comes to you.
    page.evaluate('(()=>{const d=window.debug,f=d.floor(-120,-20);window.debug.poseAt(-120,f+1.61,-20,0,0)})()')
    page.keyboard.press('q')
    assert page.evaluate('window.debug.tools().tool')=='batu'
    page.keyboard.press('h');tick(.1)
    assert page.evaluate('!!window.debug.tools().called')
    for i in range(30):
        tick(1)
        if not page.evaluate('window.debug.tools().called'):break
    assert page.evaluate('(()=>{const d=window.debug,h=d.tools().mine;return Math.hypot(h.x-d.eyes.x,h.z-d.eyes.z)})()')<6
    # Running wears you out.
    page.keyboard.down('Shift');page.keyboard.down('w');tick(9);page.keyboard.up('w');page.keyboard.up('Shift')
    assert page.evaluate('window.debug.tools().wind.spent')
    # Esc pauses; the settings switch the text to Malay and back.
    page.keyboard.press('Escape')
    assert page.locator('#guide').is_visible()
    page.select_option('#lang','ms')
    assert page.locator('#guide h2').text_content()=='Jelajah Melaka' and page.locator('#help').get_attribute('aria-label')=='Kawalan'
    page.select_option('#lang','en')
    assert page.locator('#guide h2').text_content()=='Explore Melaka'
    page.keyboard.press('Escape')
    assert not page.locator('#guide').is_visible()
    page.evaluate('window.debug.poseAt(0.24,1.61,9.39,-.282,.006)')
    start=pos()
    page.keyboard.down('w')
    page.evaluate('for(let i=0;i<20;i++)window.debug.move(.05)')
    page.keyboard.up('w')
    assert pos()[2]<start[2]-1.8
    page.keyboard.press('f');page.keyboard.down('e')
    page.evaluate('for(let i=0;i<20;i++)window.debug.move(.05)')
    page.keyboard.up('e')
    assert pos()[1]>5
    page.keyboard.press('f')
    assert abs(pos()[1]-1.61)<.001
    page.keyboard.press('2')
    assert pos()[0]>9
    page.keyboard.press('3')
    assert pos()[1]>9
    page.keyboard.press('r')
    assert pos()==start
    page.keyboard.press('u')
    assert page.evaluate("document.body.classList.contains('clean')")
    page.keyboard.press('u')
    page.keyboard.press('m')
    assert page.locator('#mute').evaluate("el=>el.classList.contains('off')")
    page.keyboard.press('m')
    page.keyboard.press('p')
    assert page.locator('#metrics').is_visible()
    assert page.locator('#counter').is_checked()
    for mode in ['High','Balanced','Low','Auto']:
        page.keyboard.press('g')
        assert page.locator('#quality').text_content() == mode
        if mode=='Low':
            assert page.evaluate('window.debug.canvas.width') == 581
            page.evaluate('window.debug.draw()')
    assert page.evaluate('window.debug.canvas.width') == 830
    page.keyboard.press('t')
    page.evaluate('window.debug.draw()')
    page.locator('#help').click()
    assert page.locator('#guide').is_visible()
    page.locator('#counter').click()
    assert not page.locator('#metrics').is_visible()
    page.keyboard.press('Escape')
    assert not page.locator('#guide').is_visible()
    page.keyboard.press('v')
    assert page.locator('#objective').is_visible()
    page.keyboard.press('Tab')
    paused=page.evaluate('window.debug.mission.state.seconds')
    tick(.5)
    assert page.evaluate('window.debug.mission.state.seconds')==paused
    page.keyboard.press('Tab')
    # Sound captions show with sound off and can be switched off.
    page.keyboard.press('m')
    page.evaluate('window.debug.simulate(.05)')
    assert page.locator('#sfx').text_content()=='[Cannon fire offshore]'
    assert page.locator('#call').is_visible()
    page.evaluate("document.getElementById('subtitles').click()")
    page.evaluate('window.debug.simulate(.05)')
    assert page.locator('#sfx').text_content()==''
    assert not page.evaluate("document.getElementById('subtitles').checked")
    page.evaluate("document.getElementById('subtitles').click()")
    page.keyboard.press('m')
    page.keyboard.press('v')
    assert not page.locator('#fly').is_visible()
    page.keyboard.press('3')
    assert pos()==start
    page.keyboard.press('f')
    assert not page.evaluate("document.body.classList.contains('flying')")
    page.locator('#help').click()
    page.evaluate('window.debug.simulate(4)')
    assert page.evaluate('window.debug.mission.state.seconds')==0
    page.keyboard.press('Escape')
    # Turn along the quay. Walk to both objectives using normal movement and collision.
    def walk(key,seconds):
        page.keyboard.down(key)
        page.evaluate('''seconds=>{
          while(seconds>0){
            const dt=Math.min(seconds,1/60)
            window.debug.simulate(dt)
            seconds-=dt
          }
        }''',seconds)
        page.keyboard.up(key)
    walk('ArrowLeft',.49/1.85)
    walk('d',.4)
    walk('w',94/60)
    assert page.locator('#use').is_visible(), pos()
    assert page.locator('#action').text_content()=='Cut with keris'
    page.keyboard.press('e')
    walk('w',260/60)
    walk('d',186/60)
    assert page.locator('#use').is_visible(), pos()
    assert page.locator('#action').text_content()=='Take orders'
    page.keyboard.press('e')
    page.evaluate('window.debug.simulate(.1);window.debug.draw()')
    state=page.evaluate('window.debug.mission.state')
    print('Keyboard route',state,flush=True)
    assert 0<state['boat']<state['orders']<21
    # OPEN-03: a quiet edge cue towards the original berth, only while it is off screen.
    page.evaluate('''()=>{
      window.faceTo=(x,z)=>{
        const e=window.debug.eyes
        window.debug.poseAt(e.x,e.y,e.z,Math.atan2(-(x-e.x),-(z-e.z)),0)
        window.debug.simulate(0)
      }
      window.run=seconds=>{while(seconds>1e-9){const dt=Math.min(seconds,1/30);window.debug.simulate(dt);seconds-=dt}}
    }''')
    cue=page.locator('#lookCue')
    def until(t):
        page.evaluate('t=>window.run(t-window.debug.mission.state.seconds)',t)
    until(13.9)
    page.evaluate('faceTo(-20,-4.7)')
    assert not cue.is_visible(), 'no cue before 14 s'
    until(14.2)
    page.evaluate('faceTo(-20,-4.7)')
    assert cue.is_visible(), 'cue once both tasks are done'
    box=cue.bounding_box()
    assert 0<=box['x'] and box['x']+box['width']<=830 and 0<=box['y'] and box['y']+box['height']<=504, box
    page.evaluate('faceTo(4.38,3.18)')
    assert not cue.is_visible(), 'hidden while facing the berth'
    page.evaluate('faceTo(-20,-4.7)')
    assert cue.is_visible(), 'back when looking away again'
    until(24.05)
    assert not cue.is_visible(), 'cleared at impact'
    # OPEN-04: the freed sampan is well clear of the shot.
    assert page.evaluate('window.debug.sampan.position.x')>9
    page.evaluate('window.run(3)')
    assert page.locator('#result').text_content()=='In her own hand'
    assert page.locator('#count4').text_content()=='Endings found 1/4'
    assert page.locator('#marks').text_content()=='◇ ◇ ◇ ◆'
    assert not page.locator('#call').is_visible()
    page.locator('#again').click()
    assert page.evaluate('window.debug.mission.state')=={'boat':None,'orders':None,'seconds':0}
    assert page.evaluate('window.debug.sampan.position.x')==4.38
    assert not cue.is_visible(), 'replay starts without a cue'
    until(20)
    page.evaluate('faceTo(-20,4)')
    assert not cue.is_visible(), 'no early cue when nothing was done'
    until(21.2)
    page.evaluate('faceTo(-20,4)')
    assert cue.is_visible(), 'cue from LOCK on every path'
    page.evaluate('faceTo(4.38,3.18)')
    assert not cue.is_visible()
    page.evaluate('window.run(6)')
    assert page.locator('#result').text_content()=='No answer'
    assert page.locator('#count4').text_content()=='Endings found 2/4'
    assert page.locator('#tryNext').text_content()=='Cut the rope. Keep your eyes on the sampan.'
    # OPEN-04: a moored sampan is swamped and listing, not gone.
    sunk=page.evaluate('[window.debug.sampan.position.x,window.debug.sampan.position.y,window.debug.sampan.rotation.x]')
    assert sunk[0]==4.38 and -2<sunk[1]<-1.7 and sunk[2]>.3, sunk
    page.locator('#leave').click()
    page.evaluate('window.debug.simulate(.1)')
    assert page.evaluate('window.debug.mission.state') is None
    assert abs(page.evaluate('window.debug.sampan.position.y')+1.34)<.054
    assert not page.locator('#objective').is_visible()
    assert not cue.is_visible()
    assert page.locator('#enter').is_visible()
    assert pos()==start
    # Use the standard browser mapping without claiming a physical controller test.
    pad=page.evaluate('''()=>{
      const {mission,simulate,eyes}=window.debug
      const controller={mapping:'standard',buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]}
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[controller]})
      function press(index){
        controller.buttons[index].pressed=true
        simulate(.03);simulate(.03)
        controller.buttons[index].pressed=false
        simulate(.03)
      }
      press(17)
      const elapsed=mission.state.seconds
      eyes.set(1.4,1.61,6.1)
      simulate(.05)
      const hint=document.getElementById('actionKey').textContent
      press(2)
      const saved=mission.state.boat!==null
      press(1)
      delete navigator.getGamepads
      return {elapsed,hint,saved,calm:mission.state===null}
    }''')
    assert pad['elapsed']>.08 and pad['hint']=='□' and pad['saved'] and pad['calm'],pad
    # The ending card answers the controller: Cross plays again, Circle returns to the market.
    ending=page.evaluate('''()=>{
      const {mission,simulate}=window.debug
      const controller={mapping:'standard',buttons:Array.from({length:18},()=>({pressed:false})),axes:[0,0,0,0]}
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[controller]})
      function press(index){
        controller.buttons[index].pressed=true
        simulate(.03);simulate(.03)
        controller.buttons[index].pressed=false
        simulate(.03)
      }
      press(17)
      while(!mission.done)simulate(1/10)
      const keys=[document.getElementById('againKey').textContent,document.getElementById('leaveKey').textContent]
      press(0)
      const again=mission.state!==null&&!mission.done&&mission.state.seconds<.2&&document.getElementById('ending').hidden
      while(!mission.done)simulate(1/10)
      press(1)
      const calm=mission.state===null
      delete navigator.getGamepads
      return {keys,again,calm}
    }''')
    assert ending=={'keys':['✕','○'],'again':True,'calm':True},ending
    page.keyboard.press('v')
    assert page.locator('#actionKey').text_content()=='E'
    assert page.locator('#againKey').text_content()=='V'
    page.evaluate('while(!window.debug.mission.done)window.debug.simulate(1/10)')
    page.keyboard.press('v')
    assert page.evaluate('window.debug.mission.state.seconds')==0 and page.locator('#ending').is_hidden()
    page.keyboard.press('r')
    # Portrait phone: the cue stays on screen, clear of the objective and the clock.
    phone=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    mp=phone.new_page()
    mp.on('pageerror',lambda e:errors.append(str(e)))
    mp.on('request',lambda e:errors.append(e.url))
    mp.set_content(html.replace('<body>', '<body><script>window.still=true</script>'),timeout=90000)
    mp.wait_for_function('window.ready',timeout=90000)
    mp.locator('#more').tap()
    assert mp.locator('#view').is_visible()
    mp.locator('#more').tap()
    assert not mp.locator('#view').is_visible()
    mp.locator('#enter').tap()
    mp.evaluate('''()=>{
      const {simulate,eyes}=window.debug
      while(window.debug.mission.state.seconds<21.3)simulate(1/30)
      window.debug.poseAt(eyes.x,eyes.y,eyes.z,Math.PI/2,0);simulate(0)
    }''')
    phoneCue=mp.locator('#lookCue')
    assert phoneCue.is_visible()
    box=phoneCue.bounding_box()
    assert 0<=box['x'] and box['x']+box['width']<=390 and 0<=box['y'] and box['y']+box['height']<=844, box
    for other in ['#objective','#clock']:
        o=mp.locator(other).bounding_box()
        assert box['y']>o['y']+o['height'] or box['y']+box['height']<o['y'] or box['x']>o['x']+o['width'] or box['x']+box['width']<o['x'], other
    mp.evaluate('''()=>{const e=window.debug.eyes;window.debug.poseAt(e.x,e.y,e.z,Math.atan2(-(4.38-e.x),-(3.18-e.z)),0);window.debug.simulate(0)}''')
    assert not phoneCue.is_visible()
    # Touch: the ending buttons are large enough and hide keyboard hints.
    mp.evaluate('while(!window.debug.mission.done)window.debug.simulate(1/10)')
    again=mp.locator('#again')
    assert again.bounding_box()['height']>=44
    assert not mp.locator('#againKey').is_visible()
    again.tap()
    assert mp.evaluate('window.debug.mission.state.seconds')==0
    # Touch: the tool buttons switch, throw, whistle and put the lamp out, clear of the jump button.
    mp.locator('#home').tap();mp.evaluate('window.debug.simulate(1/30)')
    assert mp.locator('#tools').is_visible() and mp.locator('#toolUse').text_content()=='Stone 3'
    tb=mp.locator('#tools').bounding_box();lb=mp.locator('#leap').bounding_box()
    assert tb['x']>=0 and tb['x']+tb['width']<=lb['x'], (tb,lb)
    mp.locator('#toolNext').tap()
    assert mp.evaluate('window.debug.tools().tool')=='lada' and mp.locator('#toolUse').text_content()=='Pepper 2'
    mp.locator('#toolUse').tap()
    assert mp.evaluate('window.debug.log.bag.lada')==1
    mp.locator('#lampBtn').tap()
    assert not mp.evaluate('window.debug.tools().lamp') and mp.locator('#lampBtn').get_attribute('aria-pressed')=='false'
    mp.locator('#whistle').tap()
    assert 'horse' in mp.locator('#note').text_content()
    # Touch: the combat buttons work near a soldier, and the map opens from the bar.
    assert mp.locator('#fight').is_visible()
    mp.evaluate('''()=>{const d=window.debug,g=d.patrols().guards[2];window.debug.poseAt(g.x+4,d.floor(g.x+4,g.z)+1.61,g.z-6,-2.5,-.05);d.simulate(1/30)}''')
    assert mp.locator('#fight').is_visible()
    fb=mp.locator('#fight').bounding_box();tb=mp.locator('#tools').bounding_box()
    assert fb['y']>=tb['y']+tb['height'] and fb['x']>=0, (fb,tb)
    mp.locator('#crouchBtn').tap();mp.evaluate('window.debug.simulate(1/30)')
    assert mp.evaluate('window.debug.body().crouch')
    mp.locator('#crouchBtn').tap()
    mp.locator('#strikeBtn').tap()
    assert mp.evaluate('window.debug.fighter().strike')>0
    mp.locator('#mapBtn').tap()
    assert mp.locator('#map').is_visible()
    mp.locator('#mapClose').tap()
    assert not mp.locator('#map').is_visible()
    phone.close()
    print('Inputs tested. Errors and remote requests:',errors,flush=True)
    assert not errors
    browser.close()
