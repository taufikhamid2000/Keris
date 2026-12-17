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
    print('Inputs tested. Errors and remote requests:',errors,flush=True)
    assert not errors
    browser.close()
