from pathlib import Path
import re, base64
root=Path(__file__).resolve().parents[1]
s=(root/'index.html').read_text().replace('<link rel="stylesheet" href="ui.css">','<style>'+(root/'ui.css').read_text()+'</style>')
s=re.sub(r'<script src="(.*?)"></script>',lambda m:'<script>\n'+(root/m[1].split("?")[0]).read_text()+'\n</script>',s)
for f in root.iterdir():
 if f.suffix in ['.webp','.jpg']:
  s=re.sub(r'(?<!/)'+re.escape(f.name),'data:image/'+('webp' if f.suffix=='.webp' else 'jpeg')+';base64,'+base64.b64encode(f.read_bytes()).decode(),s)
(root.parent/'Dombirabad-V2.html').write_text(s)
