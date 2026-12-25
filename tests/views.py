"""The opening and pier views must match tests/golden/*.png. After a deliberate change to either view, run `python tests/views.py --update` and commit the new images."""
from pathlib import Path
import base64,shutil,sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
golden=root/'tests/golden'
html=(root/'dist/market/index.html').read_text()
VIEWS={'opening':[.24,1.61,9.39,-.282,.006],'pier':[10.31,1.61,-4.19,-.888,-.035]}
update='--update' in sys.argv
COMPARE='''async([a,b])=>{
  const load=async s=>{const i=await createImageBitmap(await (await fetch('data:image/png;base64,'+s)).blob());const c=new OffscreenCanvas(i.width,i.height),x=c.getContext('2d');x.drawImage(i,0,0);return x.getImageData(0,0,i.width,i.height)}
  const [A,B]=await Promise.all([load(a),load(b)])
  if(A.width!==B.width||A.height!==B.height)return 1
  let n=0
  for(let k=0;k<A.data.length;k+=4)if(Math.abs(A.data[k]-B.data[k])>12||Math.abs(A.data[k+1]-B.data[k+1])>12||Math.abs(A.data[k+2]-B.data[k+2])>12)n++
  return n/(A.width*A.height)
}'''
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':960,'height':600})
    page.set_content(html.replace('<body>','<body><script>window.still=true</script>'),timeout=90000)
    page.wait_for_function('window.ready',timeout=90000)
    page.evaluate("document.body.classList.add('clean')")
    page.wait_for_timeout(1500)
    failures=[]
    for name,view in VIEWS.items():
        page.evaluate('v=>window.view(...v)',view)
        shot=page.locator('canvas').first.screenshot()
        path=golden/f'{name}.png'
        if update or not path.exists():
            path.write_bytes(shot)
            print('Wrote',path.relative_to(root))
            continue
        share=page.evaluate(COMPARE,[base64.b64encode(path.read_bytes()).decode(),base64.b64encode(shot).decode()])
        if share>.002:
            (golden/f'{name}.actual.png').write_bytes(shot)
            failures.append(f'{name}: {share:.2%} of pixels differ from tests/golden/{name}.png (see {name}.actual.png)')
    browser.close()
    assert not failures,'\n'.join(failures)+'\nIf the change is deliberate, run python tests/views.py --update and commit the images.'
    print('Views match:',', '.join(VIEWS))
