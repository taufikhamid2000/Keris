"""Run npm run test:touch to exercise the actual phone layout without WebGL."""
from pathlib import Path
import shutil

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
jetty = root / 'jetty'


def check(page):
    page.route('**/*', lambda route: route.abort())
    page.route('http://keris.test/', lambda route: route.fulfill(path=jetty / 'index.html'))
    page.route('**/hero/pose.json*', lambda route: route.fulfill(path=jetty / 'assets/v1/hero/pose.json'))
    page.goto('http://keris.test/')
    page.evaluate("window.FILES = [['hero/pose.json', 0, 'test']]")
    page.add_script_tag(path=root / 'qa/bench.js')
    page.evaluate("async () => { window.bench = await fixture.atBench('day') }")
    jump, sprint = page.locator('#up'), page.locator('#dash')
    assert jump.is_visible() and sprint.is_visible()
    page.get_by_role('button', name='Sit', exact=True).tap()
    page.evaluate('bench.tick()')
    assert page.evaluate('bench.player.mode?.name') == 'sit'
    assert jump.is_hidden() and sprint.is_hidden()
    assert page.get_by_role('button', name='Watch the sun go down').is_visible()
    page.get_by_role('button', name='Get up', exact=True).tap()
    page.evaluate('bench.tick()')
    assert page.evaluate('bench.player.mode') is None
    assert jump.is_visible() and sprint.is_visible()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':390, 'height':844}, has_touch=True, is_mobile=True, locale='en-US')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    check(page)
    assert not errors, errors
    browser.close()
    print('Jetty touch controls passed on foot, seated and back on foot.')
