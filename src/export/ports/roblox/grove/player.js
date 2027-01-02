import {meshSource} from './runtime.js'
import {scatterSource} from './scatter.js'

export function takeSource(spec,chunks){
  const vector=(v,scale=3)=>'Vector3.new('+v.map(x=>x*scale).join(', ')+')'
  const d=spec.drift
  const scatter=d?`{items = ${d.items}, frames = ${d.frames}, step = ${d.step}, height = ${d.elevation*3}, dimensions = ${vector(d.dimensions)}}`:'nil'
  const layers=spec.layers.map(l=>[l.vertices,l.triangles,l.map,vector(l.center),l.step*3,l.uv,JSON.stringify(l.name),l.skinned].join(', '))
  const maps=spec.textures.map(m=>'{'+[m.width,m.height,m.side,m.stamps,m.tiles].join(', ')+'}')
  return `--!native
-- Eteru VFX · SunneV · SPDX-License-Identifier Apache-2.0
local anchor = script.Parent
local run = game:GetService("RunService")
local encoding = game:GetService("EncodingService")
local N, LENGTH, BYTES, CHUNKS = ${spec.frames}, ${spec.duration}, ${spec.bytes}, ${chunks}
local TRACKS, STEP, OFFSET = ${spec.tracks}, ${spec.motionStep*3}, ${spec.motionOffset}
local layers = {{${layers.join('},\n    {')}}}
local maps = {${maps.join(', ')}}
local AIR = ${scatter}
local state, connection, loading, destroyed, generation = nil, nil, false, false, 0
local take = {duration = LENGTH, frames = N}
${meshSource}
${scatterSource}
local function prepare(self)
    local data = buffer.create(BYTES)
    local at = 0
    for i = 1, CHUNKS do
        assert(not destroyed, "Destroyed")
        local child = script:WaitForChild("Data" .. i, 15)
        assert(child, "Missing plant block " .. i)
        local chunk = encoding:Base64Decode(buffer.fromstring(child.Value))
        buffer.copy(data, at, chunk)
        at += buffer.len(chunk)
    end
    assert(at == BYTES, "Truncated plant")
    at = 0
    for k = 1, TRACKS do self.rig[k] = {} end
    for _, m in ipairs(maps) do at = texture(self, data, at, m) end
    for _, def in ipairs(layers) do
        assert(not destroyed, "Destroyed")
        at = build(self, data, at, def)
    end
    local length = 6*TRACKS*(N+1)
    assert(at == OFFSET and at + length <= BYTES, "Invalid plant motion")
    self.motion = buffer.create(length)
    buffer.copy(self.motion, 0, data, at, length)
    if AIR then
        assert(not destroyed, "Destroyed")
        scatter(self, data, at+length)
    end
end

function take.ready()
    return state ~= nil
end

function take.load()
    while loading and not destroyed do task.wait() end
    if destroyed then return false end
    if state then return true end
    loading = true
    local nextState = {parts = {}, maps = {}, rig = {}}
    local ok, err = pcall(prepare, nextState)
    loading = false
    if destroyed or not ok then
        release(nextState)
        if not destroyed then warn("Eteru Grove could not load. Check Mesh and Image APIs and client memory. ", err) end
        return false
    end
    state = nextState
    return true
end

local function show(seconds)
    local self = state
    local scale = math.clamp(tonumber(anchor:GetAttribute("Scale")) or 1, .01, 100)
    local base = anchor.CFrame * CFrame.new(0, -.1, 0)
    local pos = math.clamp(seconds/LENGTH, 0, 1)*N
    if AIR then airPose(self, pos/N*AIR.frames) end
    local i = math.min(N-1, math.floor(pos))
    local stride = 6*TRACKS
    for k, joints in ipairs(self.rig) do
        local at = i*stride + 6*(k-1)
        local a, b = vector(self.motion, at), vector(self.motion, at+stride)
        local transform = CFrame.new(a:Lerp(b, pos-i) * (STEP * scale))
        for _, bone in ipairs(joints) do bone.Transform = transform end
    end
    for _, row in ipairs(self.parts) do
        local part = row.part
        if scale ~= self.scale then part.Size = row.size * scale end
        if scale ~= self.scale or base ~= self.base then part.CFrame = base * CFrame.new(row.center * scale) end
        if part.Parent ~= anchor then part.Parent = anchor end
    end
    self.scale, self.base = scale, base
end

local function cancel()
    generation += 1
    if connection then connection:Disconnect() connection = nil end
end

local function hide()
    if state then
        for _, row in ipairs(state.parts) do row.part.Parent = nil end
    end
end

function take.stop()
    cancel()
    hide()
end

function take.seek(seconds)
    cancel()
    local key = generation
    if not take.load() or key ~= generation then return false end
    show(seconds)
    return true
end

function take.play()
    cancel()
    local key = generation
    if not take.load() or key ~= generation then return false end
    show(0)
    local elapsed = 0
    connection = run.Heartbeat:Connect(function(dt)
        if key ~= generation then return end
        elapsed += dt * math.clamp(tonumber(anchor:GetAttribute("Speed")) or 1, 0, 8)
        if elapsed >= LENGTH then
            local waitTime = math.max(0, tonumber(anchor:GetAttribute("Pause")) or 0)
            if not anchor:GetAttribute("Loop") then take.stop() return end
            if elapsed < LENGTH + waitTime then hide() return end
            elapsed %= LENGTH + waitTime
        end
        show(elapsed)
    end)
    return true
end

function take.destroy()
    if destroyed then return end
    destroyed = true
    take.stop()
    if state then release(state) state = nil end
end

anchor.Destroying:Connect(take.destroy)
return take
`
}
