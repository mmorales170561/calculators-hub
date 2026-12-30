#!/usr/bin/env python3
"""Deploy calculators-hub via Vercel connector: upload_file (sha1 refs) + create_deployment.
Build command runs seo-build.js, generating 366 SEO pages at deploy time."""
import base64, hashlib, json, os, subprocess, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
TEAM = "team_51mS5D2cYCZT3IuzV0astcKc"
FILES = ["index.html","device.css","device.js","app.js","calcs-extra.js","calc-core.js",
         "i18n.js","style.css","vercel.json","seo-build.js","README.md","test.js"]
def call(name, args):
    p = subprocess.run(["/opt/hatch/bin/vercel","call-tool","--name",name,
                        "--arguments-json", json.dumps(args)],
                       capture_output=True, text=True, timeout=300)
    if p.returncode != 0:
        print(name,"CLI failed:",p.stdout[:1500],p.stderr[:1500]); sys.exit(1)
    d = json.loads(p.stdout); text = d["content"][0]["text"]
    if d.get("isError"):
        print(name,"error:",text[:2000]); sys.exit(1)
    return text
refs=[]
for rel in FILES:
    data=open(os.path.join(ROOT,rel),"rb").read(); sha=hashlib.sha1(data).hexdigest()
    out=call("upload_file",{"teamId":TEAM,"contentLength":len(data),"xVercelDigest":sha,
                            "requestBody":base64.b64encode(data).decode()})
    print("uploaded",rel,len(data)); refs.append({"file":rel,"sha":sha,"size":len(data)})
out=call("create_deployment",{"teamId":TEAM,"forceNew":"1","requestBody":{
    "name":"calculators-hub","project":"calculators-hub","target":"production","files":refs,
    "projectSettings":{"framework":None,"buildCommand":"node seo-build.js","outputDirectory":".","installCommand":""}}})
print(out[:4000])
