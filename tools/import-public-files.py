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
            data = download(rec['url'])
        assert data.startswith(b'%PDF') and b'%%EOF' in data[-2048:], 'Invalid PDF'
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

assert document({"file":"dsge-workshop.pdf","url":"https://www.dropbox.com/scl/fi/05oijclr8ywela18rw9af/DSGE-Workshop.pdf?rlkey=ntttxx3fd6ixjnenosnw0dtk8&dl=1","size":502713,"hash":"1e07aee191e59246f8d3a4201cb36c479e214c86412933263c6625fbcb6bab0c"})
