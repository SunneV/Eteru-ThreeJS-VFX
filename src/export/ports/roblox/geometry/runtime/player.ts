import {sampleSource} from './sample.js'
import {meshSource} from './mesh.js'

// Loading is explicit. No network request, asset creation, decoding or
// indexing is allowed to advance the animation clock.
export function takeSource(spec,chunks){
  const {box,frames,duration,indexBytes,frameSize,layers,bytes}=spec
  // Only JSON strings, booleans and numeric scalars can reach generated Luau.
  const table=layers.map(a=>[a.vertices,a.triangles,JSON.stringify(a.name.replace(/[\x00-\x1f]/g,' ')),a.glow,a.solid,a.groups??0,a.fade===true].join(', '))
  return `--!native
-- Eteru VFX · SunneV · SPDX-License-Identifier Apache-2.0
local anchor = script.Parent
local run = game:GetService("RunService")
local encoding = game:GetService("EncodingService")
local N, LENGTH, STRIDE, PREFIX = ${frames}, ${duration}, ${frameSize}, ${indexBytes}
local BYTES, CHUNKS = ${bytes}, ${chunks}
local CENTER, EXTENT = Vector3.new(${box.center.join(', ')}), ${box.span}
local UNIT = ${spec.studsPerMeter}
local layers = {{${table.join('},\n    {')}}}
local take = {duration = LENGTH, frames = N, studsPerMeter = UNIT}
local state, connection, loading, destroyed, generation = nil, nil, false, false, 0
${meshSource}
${sampleSource}
local function prepare(self)
    local stream = buffer.create(BYTES)
    local at = 0
    for i = 1, CHUNKS do
        assert(not destroyed, "Destroyed")
        local child = script:WaitForChild("Data" .. i, 15)
        assert(child, "Missing animation block " .. i)
        local chunk = encoding:Base64Decode(buffer.fromstring(child.Value))
        buffer.copy(stream, at, chunk)
        at += buffer.len(chunk)
    end
    assert(at == BYTES, "Truncated animation")
    self.stream = stream
    build(self)
    sample(self,0)
end

function take.ready()
    return state ~= nil
end

function take.load()
    while loading and not destroyed do task.wait() end
    if destroyed then return false end
    if state then return true end
    loading = true
    local nextState = {parts = {}}
    local ok, err = pcall(prepare, nextState)
    loading = false
    if destroyed or not ok then
        release(nextState)
        if not destroyed then warn("Eteru 3D could not load. Check Mesh & Image APIs and client memory. ", err) end
        return false
    end
    state = nextState
    return true
end

local function show(seconds, wrap)
    local self = state
    local requested = math.clamp(tonumber(anchor:GetAttribute("Scale")) or 1, .01, 100)
    local scale = math.min(UNIT * requested, 2048 / EXTENT)
    local frame = anchor.CFrame * CFrame.new(CENTER * scale - Vector3.yAxis * .1)
    local steps = wrap and N or N-1
    local cursor = math.clamp(seconds/LENGTH, 0, 1)*steps
    local nearest = math.min(N-1, math.floor(cursor + .5))
    sample(self, nearest, cursor - nearest)
    for _,row in ipairs(self.parts) do
        local size = row.size * (EXTENT * scale)
        local part = row.part
        if part.Size ~= size then part.Size = size end
        if part.CFrame ~= frame then part.CFrame = frame end
        local parent = row.visible and anchor or nil
        if part.Parent ~= parent then part.Parent = parent end
    end
end

local function hide()
    if state then
        for _, row in ipairs(state.parts) do row.part.Parent = nil end
    end
end

local function cancel()
    generation += 1
    if connection then connection:Disconnect() connection = nil end
end

function take.stop()
    cancel()
    hide()
end

function take.seek(seconds)
    cancel()
    local key = generation
    if not take.load() or key ~= generation then return false end
    show(seconds, ${!!spec.loop})
    return true
end

function take.play()
    cancel()
    local key = generation
    if not take.load() or key ~= generation then return false end
    show(0, ${!!spec.loop})
    -- Exclude time consumed by preparation in the current engine tick.
    local elapsed, started = 0, false
    connection = run.Heartbeat:Connect(function(dt)
        if key ~= generation then return end
        if N == 1 then show(0, false) return end
        if not started then started = true return end
        local speed = math.clamp(tonumber(anchor:GetAttribute("Speed")) or 1, 0, 8)
        elapsed += dt * speed
        if elapsed >= LENGTH then
            local waitTime = math.max(0, tonumber(anchor:GetAttribute("Pause")) or 0)
            if not anchor:GetAttribute("Loop") then take.stop() return end
            if elapsed < LENGTH + waitTime then hide() return end
            elapsed %= LENGTH + waitTime
        end
        show(elapsed, ${!!spec.loop})
    end)
    return true
end

function take.unload()
    take.stop()
    if state then release(state) state = nil end
end

function take.destroy()
    if destroyed then return end
    destroyed = true
    take.unload()
end

anchor.Destroying:Connect(take.destroy)
return take
`
}

export const autoplay=`-- RunContext Client. Use AutoPlay = false to drive Take from your game.
local anchor = script.Parent
if anchor:GetAttribute("AutoPlay") ~= false then
    local take = require(anchor:WaitForChild("Take"))
    take.play()
end
`
