"""Import the author's publicly shared documents for this static site.
Run from the root of the design branch with Python 3. No accounts or API keys.
"""
import base64, hashlib, html, io, json, pathlib, re, struct, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor

def download(url):
    req = urllib.request.Request(url, headers={"User-Agent":"Mozilla/5.0 (compatible; Pidkuyko-publications/1.0)"})
    with urllib.request.urlopen(req, timeout=40) as response:
        return response.read(25000000)

def document(rec):
    out = pathlib.Path('papers',rec['file'])
    try:
        if out.exists():
            data = out.read_bytes()
        else:
            try:
                data = download(rec['url'])
            except Exception:
                if '/webbde/' not in rec['url']: raise
                data = download(rec['url'].replace('/webbde/','/webbe/'))
        assert data.startswith(b'%PDF') and b'%%EOF' in data[-2048:], 'Invalid PDF'
        if 'size' in rec:
            assert len(data) == rec['size'], 'Unexpected size'
        if rec.get('hash'):
            chunks = (data[i:i+4194304] for i in range(0,len(data),4194304))
            digest = hashlib.sha256(b''.join(hashlib.sha256(c).digest() for c in chunks)).hexdigest()
            assert digest == rec['hash'], 'Content hash does not match the published document'
        out.parent.mkdir(exist_ok=True)
        if not out.exists():
            out.write_bytes(data)
        print('Verified',out,len(data))
        return True
    except Exception as exc:
        print('Check',out,str(exc)[:90])
        return False

def portrait():
    out = pathlib.Path('portrait.jpg')
    if out.exists():
        return True
    try:
        page = download('https://sites.google.com/site/myroslavpidkuyko/home').decode()
        for src in re.findall(r'<img\b[^>]*?\bsrc="([^"]+)"',page):
            link = urllib.parse.urljoin('https://sites.google.com/',html.unescape(src))
            if not link.startswith('https://sites.google.com/sitesv-images-rt/'):
                continue
            data = download(link)
            if not data.startswith(b'\xff\xd8'):
                continue
            # The portrait on the author's Google Site is 1075 by 1365.
            if any(bytes([255,j,0,17,8])+struct.pack('>HH',1365,1075) in data for j in (192,193,194)):
                out.write_bytes(data)
                print('Copied portrait',len(data))
                return True
    except Exception as exc:
        print('Check portrait:',str(exc)[:90])
    return False

if __name__ == '__main__':
    items=json.loads(pathlib.Path('tools/public-files.json').read_text())
    with ThreadPoolExecutor(4) as pool:
        results=list(pool.map(document,items))
    print(sum(results),'of',len(results),'PDFs verified')
    print('Portrait available:',portrait())
