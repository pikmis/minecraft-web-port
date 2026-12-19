"""Compile and control a checksum-verified local WorldFull Java worker."""
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import queue
import subprocess
import threading
import sys
import time
from zipfile import ZipFile

MOJANG_264_SHA1 = "61082a6d523bb729ae1e775a0c3c74bdee576c27"
MOJANG_CLIENT_264_SHA1 = "4c2bf9e253762186ec9d85a4583ace96caa2a82e"

def digest(path, kind):
    with open(path, "rb") as stream:
        digest = hashlib.new(kind)
        for block in iter(lambda: stream.read(1024*1024), b""):
            digest.update(block)
        return digest.hexdigest()

def unpack_mojang_server(jar, target):
    if digest(jar, "sha1") != MOJANG_264_SHA1:
        raise ValueError("This is not the official Minecraft 26.4 bundled server JAR.")
    cp = []
    with ZipFile(jar) as bundle:
        for folder in ("versions", "libraries"):
            for line in bundle.read(f"META-INF/{folder}.list").decode("utf-8").splitlines():
                sha256, artifact_id, member = line.split("\t")
                if folder == "versions" and artifact_id != "26.4":
                    raise ValueError(f"Unexpected Minecraft version {artifact_id!r}")
                path = PurePosixPath(member)
                if path.is_absolute() or ".." in path.parts or path.suffix != ".jar":
                    raise ValueError(f"Invalid bundled artifact {member!r}")
                data = bundle.read(f"META-INF/{folder}/{path.as_posix()}")
                if hashlib.sha256(data).hexdigest() != sha256:
                    raise ValueError(f"Bad checksum for {member!r}")
                output = target.joinpath(folder, *path.parts)
                output.parent.mkdir(parents=True, exist_ok=True)
                output.write_bytes(data)
                cp.append(output)
    with ZipFile(cp[0]) as game:
        version = json.loads(game.read("version.json"))
        if version["id"] != "26.4" or version["world_version"] != 5136:
            raise ValueError(f"Unexpected Minecraft metadata {version!r}")
    print("verified official Mojang 26.4, world version 5136,", len(cp)-1,
          "bundled libs, SHA-1", MOJANG_264_SHA1, flush=True)
    return cp

def executable(runtime, name):
    return runtime / (name + (".exe" if os.name == "nt" else ""))

def compile_worker(project, source, tmp, *, server_jar=None, java_home=None):
    if server_jar is not None:
        cp = unpack_mojang_server(server_jar, Path(tmp)/"bundle")
        runtime = java_home / "bin"
    else:
        prism = Path(os.environ["APPDATA"]) / "PrismLauncher"
        runtime = java_home / "bin" if java_home else prism / "java/java-runtime-epsilon/bin"
        cache = project / "work/cache/artifacts"
        out = project / "outputs/port"
        client = prism / "libraries/com/mojang/minecraft/26.4/minecraft-26.4-client.jar"
        if not client.is_file():
            client = cache / "minecraft_26.4_client.jar"
        if not client.is_file():
            raise FileNotFoundError("The installed 26.4 client JAR or existing local project cache is required.")
        if digest(client, "sha1") != MOJANG_CLIENT_264_SHA1:
            raise ValueError("The installed artifact is not Mojang's original Minecraft Java Edition 26.4 client JAR.")
        cp = [client]
        for name in json.loads((out / "libraries.json").read_text(encoding="utf-8")):
            path = prism / "libraries" / name
            if not path.is_file():
                path = cache / name
            if path.is_file():
                cp.append(path)
    cp = os.pathsep.join(map(str, cp))
    opts = {"cwd": tmp, "creationflags": getattr(subprocess, "CREATE_NO_WINDOW", 0)}
    subprocess.run([executable(runtime,"javac"), "-proc:none", "-cp", cp, "-d", tmp, source], **opts, check=True, timeout=90)
    return [executable(runtime,"java"), "-Xmx1536m", "-XX:ActiveProcessorCount=4",
            "-cp", str(tmp) + os.pathsep + cp, "WorldFull"], opts

class Worker:
    def __init__(self, command, options):
        self._resp = queue.Queue()
        self.references = {}
        self._process = subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
            text=True, encoding="utf-8", errors="replace", bufsize=1, **options)
        self._thread = threading.Thread(target=self._read, daemon=True)
        self._thread.start()

    def _read(self):
        for line in self._process.stdout:
            if line.startswith("@"):
                self._resp.put(line[1:])
            elif line.strip():
                print(line.rstrip(), file=sys.stderr, flush=True)
        self._resp.put(None)

    def call(self, cmd, timeout=180):
        t = time.monotonic()
        self._process.stdin.write(cmd + "\n")
        self._process.stdin.flush()
        try:
            response = self._resp.get(timeout=timeout)
        except queue.Empty as err:
            raise TimeoutError(f"Timed out requesting {cmd!r}") from err
        if response is None:
            raise RuntimeError(f"Java worker died requesting {cmd!r}: {self._process.poll()}")
        msg = json.loads(response)
        if msg is None:
            raise RuntimeError(f"Java worker rejected {cmd!r}; inspect its diagnostic output.")
        print(f"{cmd}: {time.monotonic()-t:.2f}s", flush=True)
        return msg

    def close(self):
        try:
            self._process.stdin.close()
        except BrokenPipeError:
            pass
        try:
            self._process.wait(timeout=45)
        except subprocess.TimeoutExpired:
            self._process.terminate()
            try:
                self._process.wait(timeout=10)
            except subprocess.TimeoutExpired:
                self._process.kill()
                self._process.wait(timeout=10)
        finally:
            self._thread.join(timeout=3)
            if not self._thread.is_alive():
                self._process.stdout.close()
