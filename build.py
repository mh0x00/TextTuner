from pathlib import Path
import json, zipfile
root=Path(__file__).resolve().parent
out=root/'dist'; out.mkdir(exist_ok=True)
manifest=json.loads((root/'manifest.json').read_text())
files=['content.js','mirror.css','popup.html','popup.css','popup.js','sites.js','LICENSE','PRIVACY.md']
files += [str(p.relative_to(root)) for p in sorted((root/'icons').glob('*.png')) if p.stem!='icon-256']
for browser in ('firefox','chrome'):
    m=dict(manifest)
    if browser=='chrome': m.pop('browser_specific_settings',None)
    with zipfile.ZipFile(out/f'TextTuner-v3.0-{browser}.zip','w',zipfile.ZIP_DEFLATED) as z:
        z.writestr('manifest.json',json.dumps(m,ensure_ascii=False,indent=2)+'\n')
        for f in files: z.write(root/f,f)
