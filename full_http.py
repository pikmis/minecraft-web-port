"""Versioned loopback transport for the browser's full-vanilla generation preview."""
from __future__ import annotations

from collections import OrderedDict
import gzip
import json
from pathlib import Path
import re
from threading import Lock
from tempfile import TemporaryDirectory
from functools import lru_cache

from full_runtime import Worker, compile_worker

MAX_BODY = 4096
MAX_CHUNKS = 9
MAX_COORD = 1_875_000
ORIGIN = "http://127.0.0.1:"
OVERWORLD = "minecraft:overworld"
DIMENSIONS = (OVERWORLD, "minecraft:the_nether", "minecraft:the_end")

def validate(data):
    fields = {"seed","structures","bonusChest","positions"}
    if not isinstance(data,dict) or data.keys() not in (fields,fields|{"dimension"}):
        raise ValueError("Unexpected chunk request fields")
    dimension=data.get("dimension",OVERWORLD)
    if dimension not in DIMENSIONS or (dimension!=OVERWORLD and not data["positions"]):
        raise ValueError("Invalid dimension or spawn request")
    seed = data["seed"]
    if not isinstance(seed,str) or not re.fullmatch(r"-?(?:0|[1-9][0-9]{0,18})",seed):
        raise ValueError("Seed must be an integer string")
    seed = int(seed)
    if not -(2**63) <= seed < 2**63:
        raise ValueError("Seed is out of signed 64-bit range")
    if type(data["structures"]) is not bool or type(data["bonusChest"]) is not bool:
        raise ValueError("Structure flags must be booleans")
    positions = data["positions"]
    if not isinstance(positions,list) or len(positions) > MAX_CHUNKS:
        raise ValueError("Too many chunks")
    out = []
    for pos in positions:
        if not isinstance(pos,list) or len(pos)!=2 or any(
            type(n) is not int or abs(n)>MAX_COORD for n in pos
        ):
            raise ValueError("Invalid chunk coordinates")
        out.append(tuple(pos))
    if len(set(out)) != len(out):
        raise ValueError("Duplicate chunk coordinates")
    return seed, data["structures"], data["bonusChest"], out

def validate_chest(data):
    fields={"seed","structures","bonusChest","position"}
    if not isinstance(data,dict) or data.keys()!=fields:
        raise ValueError("Unexpected chest fields")
    seed, structures, bonus, _ = validate({
        "seed":data["seed"],"structures":data["structures"],"bonusChest":data["bonusChest"],"positions":[]
    })
    point=data["position"]
    if not isinstance(point,list) or len(point)!=3 or any(type(n) is not int for n in point):
        raise ValueError("Malformed native chest position")
    x,y,z=point
    if abs(x)>29999984 or abs(z)>29999984 or not -64<=y<320:
        raise ValueError("Native chest position out of bounds")
    return seed,structures,bonus,tuple(point)

class ChestUnavailable(Exception):
    def __init__(self,status):
        self.status=status

class FullGeneration:
    """One lazy isolated Java worker per dedicated local HTTP instance."""
    def __init__(self, *, project=None, server_jar=None, java_home=None):
        self.working = None
        self.worker = None
        self.options = {"server_jar":server_jar,"java_home":java_home}
        self.project = project
        self.lock = Lock()
        self.gate = Lock()
        self.chest_grants = OrderedDict()  # positions previously served by this worker
        self.compile_source = Path(__file__).resolve().with_name("WorldFull.java")

    def ready(self):
        if self.worker is None:
            self.working = TemporaryDirectory(prefix="mc264-full-local-")
            try:
                cmd, opts = compile_worker(self.project,self.compile_source,self.working.name, **self.options)
                self.worker = Worker(cmd,opts)
            except Exception:
                self.working.cleanup()
                self.working = None
                raise

    def stop(self):
        with self.lock:
            self._stop()

    def _stop(self):
        if self.worker:
            try: self.worker.close()
            finally: self.worker = None
        if self.working:
            self.working.cleanup()
            self.working = None
        self.chunk.cache_clear()
        self.spawn.cache_clear()
        self.chest_grants.clear()

    @lru_cache(maxsize=64)
    def chunk(self, code, xx, zz, dimension=OVERWORLD):
        command=f"{code} {xx} {zz}"
        if dimension==OVERWORLD:
            result=self.worker.call(command)
        else:
            reply=self.worker.call(f"{command} {dimension}")
            if reply.get("dimension")!=dimension:
                raise RuntimeError("Misaligned worker dimension")
            result=reply["chunk"]
        if result.get("version")!=2 or result.get("position")!=[xx,zz]:
            raise RuntimeError("Misaligned worker reply")
        return result

    @lru_cache(maxsize=32)
    def spawn(self, code):
        result = self.worker.call(code)
        if not isinstance(result,list) or len(result)!=3 or any(type(n) is not int for n in result):
            raise RuntimeError("Malformed worker spawn reply")
        return result

    def request(self, data):
        seed, structures, bonus, positions = validate(data)
        key = f"{seed} {int(structures)} {int(bonus)}"
        with self.lock:
            self.ready()
            try:
                if positions:
                    dimension=data.get("dimension",OVERWORLD)
                    chunks=[self.chunk(key,x,z,dimension) for x,z in positions]
                    # The loot endpoint is Overworld-only. A remote column must
                    # never grant access to the same position in the Overworld.
                    if dimension!=OVERWORLD:
                        return {"format":2,"dimension":dimension,"chunks":chunks}
                    for chunk in chunks:
                        for chest in chunk.get("blockEntities",[]):
                            receipt=(key,*chest["position"])
                            self.chest_grants[receipt]=chest
                            self.chest_grants.move_to_end(receipt)
                    while len(self.chest_grants)>4096:
                        self.chest_grants.popitem(last=False)
                    return {"format":2,"chunks":chunks}
                return {"format":2,"spawn":self.spawn(key)}
            except Exception:
                self._stop()
                raise

    def request_chest(self,data):
        seed, structures, bonus, point = validate_chest(data)
        key=f"{seed} {int(structures)} {int(bonus)}"
        with self.lock:
            receipt=(key,*point)
            seen=self.chest_grants.get(receipt)
            if seen is None:
                raise ChestUnavailable(404)
            self.ready()
            try:
                reply=self.worker.call(f"{key} chest {point[0]} {point[1]} {point[2]}")
            except Exception:
                self._stop()
                raise
            if reply.get("error"):
                raise ChestUnavailable(422)
            if reply.get("format")!=2 or reply.get("descriptor")!=seen or len(reply.get("slots",[]))!=27:
                raise ChestUnavailable(409)
            return reply

    def locate_eye(self,data):
        seed, structures, bonus, point = validate_chest(data)
        if not structures:
            return {"format":2,"target":None}
        with self.lock:
            self.ready()
            try:
                result=self.worker.call(f"{seed} 1 {int(bonus)} eye {point[0]} {point[1]} {point[2]}")
                if not isinstance(result,list) or len(result) not in (0,3) or any(type(v) is not int for v in result):
                    raise RuntimeError("Invalid structure position")
                return {"format":2,"target":result or None}
            except Exception:
                self._stop()
                raise

    def handle(self, request, chest=False, eye=False):
        origin = ORIGIN + str(request.server.server_port)
        if request.headers.get("Origin") != origin or request.headers.get("Host") != origin.removeprefix("http://"):
            return request.send_error(403)
        if request.headers.get("Transfer-Encoding") is not None or len(request.headers.get_all("Content-Length",[])) != 1:
            return request.send_error(400)
        if request.headers.get_content_type() != "application/json":
            return request.send_error(415)
        if not self.gate.acquire(blocking=False):
            return request.send_error(429)
        try:
            try:
                length=int(request.headers.get("Content-Length","0"))
                if not 0 < length < MAX_BODY: raise ValueError("Request too large")
                request.connection.settimeout(8)
                data=json.loads(request.rfile.read(length))
                (validate_chest if chest or eye else validate)(data)
            except (ValueError,TypeError,TimeoutError):
                return request.send_error(400)
            try:
                reply=(self.locate_eye if eye else self.request_chest if chest else self.request)(data)
                body=gzip.compress(json.dumps(reply,separators=(",",":")).encode("utf-8"),compresslevel=1)
            except ChestUnavailable as unavailable:
                return request.send_error(unavailable.status,"Native chest unavailable")
            except Exception:
                import traceback
                traceback.print_exc()
                return request.send_error(503,"Local generator unavailable")
            request.send_response(200)
            request.send_header("Content-Type","application/json")
            request.send_header("Content-Encoding","gzip")
            request.send_header("Cache-Control","no-store")
            request.send_header("Content-Length",str(len(body)))
            request.end_headers()
            try:
                request.wfile.write(body)
            except (BrokenPipeError,ConnectionResetError):
                pass
        finally:
            self.gate.release()
