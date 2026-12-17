"""Run after npm run build. Requires Playwright for Python and Chromium."""
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
html=(root/'dist/index.html').read_text()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':830,'height':504})
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda e:errors.append(e.text[:400]) if e.type=='error' else None)
    page.on('request',lambda e:errors.append(e.url))
    page.set_content(html.replace('<body>', '<body><script>window.still=true</script>'),timeout=90000)
    page.wait_for_function('window.ready',timeout=90000)
    result=page.evaluate('''()=>{
      const {walkable,eyes,move}=window.debug
      const visited=new Set(),points=[[1,47]]
      function index(x,z){return (x+105)*315+z+150}
      for(let i=0;i<points.length;i++){
       const [x,z]=points[i]
       for (const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){
        let key=index(a,b)
        if(!visited.has(key)&&walkable(a/5,b/5)){
         visited.add(key);points.push([a,b])
        }
       }
      }
      const route=[]
      for(const [x,z] of [[0,9],[1,-10],[0,-21],[12,-4],[15,18],[16,-20],[-14,3],[-7,18],[-7,-13]]){
        route.push([x,z,visited.has(index(5*x,5*z))])
      }
      for(let i=0;i<50;i++)move(.05)
      return {route,area:visited.size*.04,water:walkable(4,5),shop:walkable(-6,0)}
    }''')
    print(result,flush=True)
    assert not(result['water'] or result['shop'])
    assert all(item[2] for item in result['route'])
    pos=lambda:page.evaluate('window.debug.eyes.toArray()')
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
    page.keyboard.press('h')
    assert page.evaluate("document.body.classList.contains('clean')")
    page.keyboard.press('h')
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
    page.evaluate('window.debug.simulate(18)')
    assert page.locator('#result').text_content()=='In her own hand'
    assert not page.locator('#call').is_visible()
    page.locator('#again').click()
    assert page.evaluate('window.debug.mission.state')=={'boat':None,'orders':None,'seconds':0}
    assert page.evaluate('window.debug.sampan.position.x')==4.38
    page.evaluate('window.debug.simulate(27)')
    assert page.locator('#result').text_content()=='No answer'
    assert page.evaluate('window.debug.sampan.position.y')<-3
    page.locator('#leave').click()
    page.evaluate('window.debug.simulate(.1)')
    assert page.evaluate('window.debug.mission.state') is None
    assert abs(page.evaluate('window.debug.sampan.position.y')+1.34)<.054
    assert not page.locator('#objective').is_visible()
    assert page.locator('#enter').is_visible()
    assert pos()==start
    # Use the standard browser mapping without claiming a physical controller test.
    pad=page.evaluate('''()=>{
      const {mission,simulate,eyes}=window.debug
      const controller={mapping:'standard',buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0,0,0]}
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[controller]})
      function press(index){
        controller.buttons[index].pressed=true
        simulate(.03);simulate(.03)
        controller.buttons[index].pressed=false
        simulate(.03)
      }
      press(2)
      const elapsed=mission.state.seconds
      eyes.set(1.4,1.61,6.1)
      simulate(.05)
      const hint=document.getElementById('actionKey').textContent
      press(0)
      const saved=mission.state.boat!==null
      press(1)
      delete navigator.getGamepads
      return {elapsed,hint,saved,calm:mission.state===null}
    }''')
    assert pad['elapsed']>.08 and pad['hint']=='A' and pad['saved'] and pad['calm'],pad
    page.keyboard.press('v')
    assert page.locator('#actionKey').text_content()=='E'
    page.keyboard.press('r')
    print('Inputs tested. Errors and remote requests:',errors,flush=True)
    assert not errors
    browser.close()
