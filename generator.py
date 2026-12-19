"""On-demand local Minecraft 26.4 terrain generator. Never opens a multiplayer server."""
import atexit, json, os, re, subprocess, threading, tempfile, shutil
from pathlib import Path
from functools import lru_cache

base=Path(__file__).resolve().parent
cache=base.parent.parent/"work/cache/artifacts"
prism=Path(os.environ["APPDATA"])/"PrismLauncher"
proc=None
lock=threading.Lock()
tmp=None

def stop():
    global proc
    if proc is not None and proc.poll() is None:
        proc.terminate()
        proc.wait(timeout=10)
    if tmp:tmp.cleanup()


def start():
    global proc,tmp
    if proc and proc.poll() is None:return
    tmp=tempfile.TemporaryDirectory(prefix="mc26-worldgen-")
    atexit.register(stop)
    java=prism/"java/java-runtime-epsilon/bin"
    client=prism/"libraries/com/mojang/minecraft/26.4/minecraft-26.4-client.jar"
    if not client.exists():client=cache/"minecraft_26.4_client.jar"
    libraries=json.loads((base/"libraries.json").read_text())
    jars=[client]
    for name in libraries:
        path=prism/"libraries"/name
        if not path.exists():path=cache/name
        if path.exists():jars.append(path)
    cp=os.pathsep.join(map(str,jars))
    options=dict(cwd=tmp.name,creationflags=subprocess.CREATE_NO_WINDOW)
    subprocess.run([java/"javac.exe","-proc:none","-cp",cp,"-d",tmp.name,base/"WorldGen.java"],check=True,**options)
    proc=subprocess.Popen([java/"java.exe","-Xmx640m","-XX:ActiveProcessorCount=3","-cp","."+os.pathsep+cp,"WorldGen"],stdin=subprocess.PIPE,stdout=subprocess.PIPE,**options)

@lru_cache(maxsize=256)
def generate(key):
    with lock:
        start()
        proc.stdin.write((key+"\n").encode())
        proc.stdin.flush()
        for line in proc.stdout:
            if line.startswith(b'@'):
                value=json.loads(line[1:])
                if value is not None:return value
                break
        raise RuntimeError("26.4 world generation failed")

