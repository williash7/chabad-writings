"""Lay out the ordinary reviewed source files, without deployment or repository writes."""
from pathlib import Path
import json,shutil
p=Path(__file__).resolve().parent
layout=json.loads((p/'layout.json').read_text())
for src,rel in layout.items():
 dst=p/'work'/rel;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(p/src,dst)
print('Created work/app, work/reports and work/scripts. No deployment.')
